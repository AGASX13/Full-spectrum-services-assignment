import { CheckCircle2, Clock3, Loader2, Shield } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { fetchDraftState, fetchTeams, startDraft, submitPick } from "./api.js";

function buildDraftBoard(state, teams) {
  if (!state || teams.length === 0) {
    return [];
  }

  const teamsById = new Map(teams.map((team) => [team.id, team]));
  const totalPicks = state.draftOrder.length * 4;

  return Array.from({ length: totalPicks }, (_, index) => {
    const pick = index + 1;
    const round = Math.ceil(pick / state.draftOrder.length);
    const teamId = state.draftOrder[index % state.draftOrder.length];
    const team = teamsById.get(teamId);

    return {
      pick,
      round,
      teamName: team?.name || `Team ${teamId}`,
      player: state.teams[teamId]?.picks[round - 1] || null
    };
  });
}

function App() {
  const [teams, setTeams] = useState([]);
  const [selectedTeamId, setSelectedTeamId] = useState("");
  const [draftState, setDraftState] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadInitialData() {
      try {
        const teamData = await fetchTeams();
        setTeams(teamData);
        setSelectedTeamId(String(teamData[0]?.id || ""));

        try {
          const existingState = await fetchDraftState();
          setDraftState(existingState);
          setSelectedTeamId(String(existingState.userTeamId));
        } catch {
          setDraftState(null);
        }
      } catch (loadError) {
        setError(loadError.response?.data?.message || "Unable to load teams");
      }
    }

    loadInitialData();
  }, []);

  const selectedTeam = useMemo(
    () => teams.find((team) => team.id === Number(selectedTeamId)) || null,
    [selectedTeamId, teams]
  );

  const draftBoard = useMemo(
    () => buildDraftBoard(draftState, teams),
    [draftState, teams]
  );

  const userPicks =
    selectedTeam && draftState ? draftState.teams[selectedTeam.id]?.picks || [] : [];
  const availablePlayers = draftState?.availablePlayers || [];
  const currentTeam = draftState?.currentTeam || selectedTeam;
  const isUserTurn = Boolean(draftState?.isUserTurn);
  const statusLoading = isLoading && draftState && !draftState.isUserTurn;

  async function handleStartDraft() {
    if (!selectedTeamId) {
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const nextState = await startDraft(Number(selectedTeamId));
      setDraftState(nextState);
    } catch (startError) {
      setError(startError.response?.data?.message || "Unable to start draft");
    } finally {
      setIsLoading(false);
    }
  }

  async function handlePick(playerId) {
    setIsLoading(true);
    setError("");

    try {
      const nextState = await submitPick(playerId);
      setDraftState(nextState);
    } catch (pickError) {
      setError(pickError.response?.data?.message || "Unable to make pick");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-chalk">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-4 py-5 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-4 border-b border-ink/10 pb-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-field">
              NFL Mock Draft Simulator
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-normal text-ink sm:text-4xl">
              Four-round draft room
            </h1>
          </div>

          <TeamSelector
            teams={teams}
            selectedTeamId={selectedTeamId}
            isLoading={isLoading}
            onSelectTeam={setSelectedTeamId}
            onStartDraft={handleStartDraft}
          />
        </header>

        {error ? (
          <div className="rounded border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
            {error}
          </div>
        ) : null}

        <CurrentTurn
          currentTeam={currentTeam}
          currentRound={draftState?.currentRound || 1}
          currentPick={draftState?.currentPick || 1}
          isDraftStarted={Boolean(draftState)}
          isDraftComplete={Boolean(draftState?.isDraftComplete)}
          isUserTurn={isUserTurn}
          isLoading={statusLoading}
        />

        <section className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
          <DraftBoard picks={draftBoard} />

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-1">
            <TeamInfoPanel team={selectedTeam} picks={userPicks} />
            <AvailablePlayers
              players={availablePlayers}
              disabled={
                !draftState || !isUserTurn || isLoading || draftState?.isDraftComplete
              }
              isLoading={isLoading}
              onPick={handlePick}
            />
          </div>
        </section>
      </div>
    </main>
  );
}

function TeamSelector({
  teams,
  selectedTeamId,
  isLoading,
  onSelectTeam,
  onStartDraft
}) {
  return (
    <div className="flex w-full flex-col gap-2 sm:max-w-sm">
      <label htmlFor="team" className="text-sm font-semibold text-ink">
        Select your team
      </label>
      <div className="flex gap-2">
        <select
          id="team"
          value={selectedTeamId}
          disabled={isLoading || teams.length === 0}
          className="h-11 min-w-0 flex-1 rounded border border-ink/20 bg-white px-3 text-sm text-ink shadow-sm outline-none focus:border-field focus:ring-2 focus:ring-field/20"
          onChange={(event) => onSelectTeam(event.target.value)}
        >
          {teams.map((team) => (
            <option key={team.id} value={team.id}>
              {team.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={isLoading || teams.length === 0}
          onClick={onStartDraft}
          className="inline-flex h-11 items-center gap-2 rounded bg-field px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-field/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoading ? (
            <Loader2 size={18} className="animate-spin" aria-hidden="true" />
          ) : (
            <Shield size={18} aria-hidden="true" />
          )}
          Start
        </button>
      </div>
    </div>
  );
}

function CurrentTurn({
  currentTeam,
  currentRound,
  currentPick,
  isDraftStarted,
  isDraftComplete,
  isUserTurn,
  isLoading
}) {
  const label = !isDraftStarted
    ? "Choose a team"
    : isDraftComplete
      ? "Draft complete"
      : isLoading
        ? "AI is thinking..."
        : isUserTurn
          ? "Your pick"
          : "AI pick";

  return (
    <section className="flex flex-col gap-3 rounded border border-ink/10 bg-white p-4 shadow-sm md:flex-row md:items-center md:justify-between">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded bg-gold/15 text-gold">
          {isLoading ? (
            <Loader2 className="animate-spin" size={22} aria-hidden="true" />
          ) : (
            <Clock3 size={22} aria-hidden="true" />
          )}
        </div>
        <div>
          <p className="text-sm font-semibold text-ink/60">Current turn</p>
          <h2 className="text-xl font-bold text-ink">
            {currentTeam?.name || "No team selected"}
          </h2>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="rounded bg-ink px-3 py-1.5 font-semibold text-white">
          Round {currentRound}
        </span>
        <span className="rounded bg-ink/10 px-3 py-1.5 font-semibold text-ink">
          Pick {currentPick}
        </span>
        <span
          className={`rounded px-3 py-1.5 font-semibold ${
            isDraftComplete
              ? "bg-ink text-white"
              : isUserTurn
                ? "bg-field text-white"
                : "bg-gold/15 text-ink"
          }`}
        >
          {label}
        </span>
      </div>
    </section>
  );
}

function DraftBoard({ picks }) {
  return (
    <section className="rounded border border-ink/10 bg-white shadow-sm">
      <div className="border-b border-ink/10 px-4 py-3">
        <h2 className="text-lg font-bold text-ink">Draft Board</h2>
      </div>
      <div className="grid max-h-[620px] gap-2 overflow-y-auto p-4">
        {picks.length === 0 ? (
          <p className="rounded border border-dashed border-ink/20 px-3 py-8 text-center text-sm font-semibold text-ink/45">
            Start a draft to populate the board
          </p>
        ) : (
          picks.map((pick) => (
          <div
            key={pick.pick}
            className="grid grid-cols-[72px_1fr] gap-3 rounded border border-ink/10 bg-chalk/50 p-3 sm:grid-cols-[72px_1fr_1fr]"
          >
            <div>
              <p className="text-xs font-semibold uppercase text-ink/50">
                Pick
              </p>
              <p className="text-lg font-bold text-ink">{pick.pick}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-ink/50">
                Team
              </p>
              <p className="font-semibold text-ink">{pick.teamName}</p>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <p className="text-xs font-semibold uppercase text-ink/50">
                Selection
              </p>
              {pick.player ? (
                <p className="font-semibold text-ink">
                  {pick.player.name}{" "}
                  <span className="text-ink/55">{pick.player.position}</span>
                </p>
              ) : (
                <p className="text-sm font-semibold text-ink/45">On the clock</p>
              )}
            </div>
          </div>
          ))
        )}
      </div>
    </section>
  );
}

function AvailablePlayers({ players, disabled, isLoading, onPick }) {
  return (
    <section className="rounded border border-ink/10 bg-white shadow-sm">
      <div className="border-b border-ink/10 px-4 py-3">
        <h2 className="text-lg font-bold text-ink">Available Players</h2>
      </div>
      <div className="max-h-[420px] overflow-y-auto p-3">
        {players.length === 0 ? (
          <p className="rounded border border-dashed border-ink/20 px-3 py-8 text-center text-sm font-semibold text-ink/45">
            Available players will appear after the draft starts
          </p>
        ) : (
          players.map((player) => (
          <button
            key={player.id}
            type="button"
            disabled={disabled}
            onClick={() => onPick(player.id)}
            className="mb-2 grid w-full grid-cols-[48px_1fr_auto] items-center gap-3 rounded border border-ink/10 bg-white p-3 text-left transition hover:border-field/40 hover:bg-field/5 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:border-ink/10 disabled:hover:bg-white"
          >
            <span className="text-lg font-bold text-field">#{player.rank}</span>
            <span>
              <span className="block font-semibold text-ink">{player.name}</span>
              <span className="text-sm font-semibold text-ink/55">
                {player.position}
              </span>
            </span>
            {isLoading ? (
              <Loader2 size={18} className="animate-spin text-field" aria-hidden="true" />
            ) : (
              <CheckCircle2 size={18} className="text-field" aria-hidden="true" />
            )}
          </button>
          ))
        )}
      </div>
    </section>
  );
}

function TeamInfoPanel({ team, picks }) {
  return (
    <section className="rounded border border-ink/10 bg-white shadow-sm">
      <div className="border-b border-ink/10 px-4 py-3">
        <h2 className="text-lg font-bold text-ink">Team Info</h2>
      </div>
      <div className="space-y-4 p-4">
        <div>
          <p className="text-sm font-semibold text-ink/55">Your team</p>
          <p className="text-xl font-bold text-ink">
            {team?.name || "Select a team"}
          </p>
        </div>

        <div>
          <p className="mb-2 text-sm font-semibold text-ink/55">Needs</p>
          <div className="flex flex-wrap gap-2">
            {(team?.needs || []).map((need) => (
              <span
                key={need}
                className="rounded bg-field/10 px-3 py-1 text-sm font-bold text-field"
              >
                {need}
              </span>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-sm font-semibold text-ink/55">Your picks</p>
          <div className="space-y-2">
            {picks.length === 0 ? (
              <p className="rounded border border-dashed border-ink/20 px-3 py-4 text-sm font-semibold text-ink/45">
                No picks yet
              </p>
            ) : (
              picks.map((player) => (
                <div
                  key={player.id}
                  className="rounded border border-ink/10 bg-chalk/60 px-3 py-2"
                >
                  <p className="font-semibold text-ink">{player.name}</p>
                  <p className="text-sm font-semibold text-ink/55">
                    {player.position} | Rank {player.rank}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default App;
