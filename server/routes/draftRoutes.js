import { Router } from "express";
import {
  getAvailableTeams,
  getDraftState,
  makeUserPick,
  startDraft
} from "../controllers/draftController.js";

const router = Router();

router.get("/teams", getAvailableTeams);
router.get("/state", getDraftState);
router.post("/start-draft", startDraft);
router.post("/pick", makeUserPick);

export default router;
