import { Router } from "express";
import MedicalCampaignController from "../controllers/MedicalCampaignController";
import requireRole from "../middleware/requireRole";
// import validateMedicalCampaign from "../middleware/validateMedicalCampaign";

const medicalCampaignRouter = Router();

// This router is mounted behind requireRole(...STAFF_ROLES) in router.ts, so all
// staff can READ campaigns. Mutating campaigns (create/update/delete) and the
// recycle bin are further restricted to admins only.

medicalCampaignRouter.post("/", requireRole("admin"), MedicalCampaignController.createCampaign);
medicalCampaignRouter.get(
  "/active-campaigns",
  MedicalCampaignController.getstatusCampaign("قيد التنفيذ")
);
medicalCampaignRouter.get(
  "/active-with-counts",
  MedicalCampaignController.getActiveCampaignsWithCounts.bind(MedicalCampaignController)
);
medicalCampaignRouter.get(
  "/finished-campaigns",
  MedicalCampaignController.getstatusCampaign("تمت")
);

// Recycle bin routes (admin-only) - must be before /:id routes to avoid conflicts
medicalCampaignRouter.get("/recycle-bin", requireRole("admin"), MedicalCampaignController.getRecycleBin);
medicalCampaignRouter.post("/:id/restore", requireRole("admin"), MedicalCampaignController.restoreCampaign);

medicalCampaignRouter.get("/", MedicalCampaignController.getAllCampaigns);
medicalCampaignRouter.get("/:id", MedicalCampaignController.getCampaignById);
medicalCampaignRouter.patch("/:id", requireRole("admin"), MedicalCampaignController.updateCampaign);
medicalCampaignRouter.delete("/:id", requireRole("admin"), MedicalCampaignController.deleteCampaign); // Soft delete

export default medicalCampaignRouter;
