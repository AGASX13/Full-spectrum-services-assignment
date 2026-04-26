import players from "../data/players.json" with { type: "json" };
import teams from "../data/teams.json" with { type: "json" };

const TOTAL_ROUNDS = 4;
const draftOrder = teams.map((team) => team.id);

function sortByRank(playerA, playerB) {
  return playerA.rank - playerB.rank;
}

function buildTeamPickState() {
  return teams.reduce((acc, team) => {
    acc[team.id] = { picks: [] };
    return acc;
  }, {});
}

function getPickIndex(state) {
  return state.currentPick - 1;
}

export function initializeDraft(userTeamId) {
  const selectedTeam = teams.find((team) => team.id === Number(userTeamId));

  if (!selectedTeam) {
    throw new Error("Invalid userTeamId");
  }

  return {
    currentPick: 1,
    currentRound: 1,
    teams: buildTeamPickState(),
    availablePlayers: [...players].sort(sortByRank),
    draftOrder: [...draftOrder],
    userTeamId: selectedTeam.id
  };
}

export function getCurrentTeam(state) {
  if (isDraftComplete(state)) {
    return null;
  }

  const teamIndex = getPickIndex(state) % state.draftOrder.length;
  const teamId = state.draftOrder[teamIndex];

  return teams.find((team) => team.id === teamId) || null;
}

export function makePick(state, playerId) {
  if (isDraftComplete(state)) {
    throw new Error("Draft is already complete");
  }

  const currentTeam = getCurrentTeam(state);
  const pickedPlayer = state.availablePlayers.find(
    (player) => player.id === Number(playerId)
  );

  if (!pickedPlayer) {
    throw new Error("Invalid playerId or player already drafted");
  }

  const nextTeams = {
    ...state.teams,
    [currentTeam.id]: {
      picks: [...state.teams[currentTeam.id].picks, pickedPlayer]
    }
  };

  return advanceTurn({
    ...state,
    teams: nextTeams,
    availablePlayers: state.availablePlayers
      .filter((player) => player.id !== pickedPlayer.id)
      .sort(sortByRank)
  });
}

export function simulateAIPick(state) {
  if (isDraftComplete(state)) {
    return state;
  }

  const currentTeam = getCurrentTeam(state);
  const needMatch = state.availablePlayers.find((player) =>
    currentTeam.needs.includes(player.position)
  );
  const highestRanked = state.availablePlayers[0];
  const selectedPlayer = needMatch || highestRanked;

  return makePick(state, selectedPlayer.id);
}

export function advanceTurn(state) {
  const nextPick = state.currentPick + 1;
  const nextRound =
    nextPick > draftOrder.length * TOTAL_ROUNDS
      ? TOTAL_ROUNDS
      : Math.ceil(nextPick / draftOrder.length);

  return {
    ...state,
    currentPick: nextPick,
    currentRound: nextRound
  };
}

export function isDraftComplete(state) {
  return state.currentPick > state.draftOrder.length * TOTAL_ROUNDS;
}

export function getTeams() {
  return [...teams];
}

export function getPlayers() {
  return [...players].sort(sortByRank);
}
