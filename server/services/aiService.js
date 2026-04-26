const DEFAULT_TIMEOUT_MS = 12000;

function sortByRank(playerA, playerB) {
  return playerA.rank - playerB.rank;
}

function getFallbackPick(availablePlayers) {
  return [...availablePlayers].sort(sortByRank)[0] || null;
}

function extractJsonObject(content) {
  const start = content.indexOf("{");
  const end = content.lastIndexOf("}");

  if (start === -1 || end === -1 || end <= start) {
    throw new Error("AI response did not contain JSON");
  }

  return JSON.parse(content.slice(start, end + 1));
}

function buildPrompt(team, availablePlayers, round) {
  const playerList = availablePlayers
    .slice()
    .sort(sortByRank)
    .map(
      (player) =>
        `- id: ${player.id}, name: ${player.name}, position: ${player.position}, rank: ${player.rank}`
    )
    .join("\n");

  return [
    "You are making one pick in an NFL mock draft simulator.",
    `Round: ${round}`,
    `Team: ${team.name}`,
    `Team needs: ${team.needs.join(", ")}`,
    "Rules:",
    "1. Prefer available players whose position matches a team need.",
    "2. Among good fits, prefer the lowest rank number.",
    "3. If no need matches, pick the lowest rank number overall.",
    "4. Return ONLY valid JSON in this exact shape: {\"playerId\": number}",
    "",
    "Available players:",
    playerList
  ].join("\n");
}

function validatePlayerId(playerId, availablePlayers) {
  return availablePlayers.some((player) => player.id === Number(playerId));
}

export async function getAIPick(team, availablePlayers, round) {
  const fallbackPick = getFallbackPick(availablePlayers);

  if (!fallbackPick) {
    throw new Error("No available players for AI pick");
  }

  const apiKey = process.env.LLM_API_KEY;
  const baseUrl = process.env.LLM_BASE_URL || "https://openrouter.ai/api/v1";
  const model = process.env.LLM_MODEL || "openai/gpt-4o-mini";

  if (!apiKey) {
    return fallbackPick.id;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "system",
            content:
              "You are an NFL draft assistant. Return only the requested JSON object."
          },
          {
            role: "user",
            content: buildPrompt(team, availablePlayers, round)
          }
        ],
        temperature: 0.2
      }),
      signal: controller.signal
    });

    if (!response.ok) {
      throw new Error(`LLM request failed with status ${response.status}`);
    }

    const payload = await response.json();
    const content = payload.choices?.[0]?.message?.content || "";
    const parsed = extractJsonObject(content);
    const playerId = Number(parsed.playerId);

    if (!validatePlayerId(playerId, availablePlayers)) {
      throw new Error("AI selected an unavailable player");
    }

    return playerId;
  } catch (error) {
    console.warn(`AI pick failed, using fallback: ${error.message}`);
    return fallbackPick.id;
  } finally {
    clearTimeout(timeoutId);
  }
}
