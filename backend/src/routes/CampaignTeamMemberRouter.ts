import { Router } from "express";
import CampaignTeamMemberController from "../controllers/CampaignTeamMemberController";

const campaignTeamMemberRouter = Router();

campaignTeamMemberRouter.post("/", CampaignTeamMemberController.create);
campaignTeamMemberRouter.get(
  "/role/:role",
  CampaignTeamMemberController.getByRole
);
campaignTeamMemberRouter.get("/:id", CampaignTeamMemberController.getById);
campaignTeamMemberRouter.put("/:id", CampaignTeamMemberController.update);
campaignTeamMemberRouter.delete("/:id", CampaignTeamMemberController.delete);

// Fetch multiple team members by IDs (controller handles logic)
campaignTeamMemberRouter.post(
  "/by-ids",
  CampaignTeamMemberController.getByIds
);


export default campaignTeamMemberRouter;
