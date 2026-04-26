import {
  getCurrentTeam,
  getTeams,
  initializeDraft,
  isDraftComplete,
  makePick
} from "../services/draftEngine.js";
import { getAIPick } from "../services/aiService.js";

let draftState = null;

function isUserTurn(state) {
  const currentTeam = getCurrentTeam(state);
  return currentTeam?.id === state.userTeamId;
}

async function runAIPicksUntilUserTurn(state) {
  let nextState = state;

  while (!isDraftComplete(nextState) && !isUserTurn(nextState)) {
    const currentTeam = getCurrentTeam(nextState);
    const playerId = await getAIPick(
      currentTeam,
      nextState.availablePlayers,
      nextState.currentRound
    );

    nextState = makePick(nextState, playerId);
  }

  return nextState;
}

function sendDraftState(res, state) {
  res.status(200).json({
    ...state,
    currentTeam: getCurrentTeam(state),
    isDraftComplete: isDraftComplete(state),
    isUserTurn: !isDraftComplete(state) && isUserTurn(state)
  });
}

export function getAvailableTeams(_req, res) {
  res.status(200).json(getTeams());
}

export async function startDraft(req, res) {
  try {
    const { userTeamId } = req.body;
    const initialState = initializeDraft(userTeamId);

    draftState = await runAIPicksUntilUserTurn(initialState);

    sendDraftState(res, draftState);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
}

export async function makeUserPick(req, res) {
  try {
    if (!draftState) {
      return res.status(400).json({ message: "Draft has not started" });
    }

    if (isDraftComplete(draftState)) {
      return sendDraftState(res, draftState);
    }

    if (!isUserTurn(draftState)) {
      return res.status(409).json({ message: "It is not the user's turn" });
    }

    const { playerId } = req.body;
    const nextState = makePick(draftState, playerId);

    draftState = await runAIPicksUntilUserTurn(nextState);

    return sendDraftState(res, draftState);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
}

export function getDraftState(_req, res) {
  if (!draftState) {
    return res.status(404).json({ message: "Draft has not started" });
  }

  return sendDraftState(res, draftState);
}
