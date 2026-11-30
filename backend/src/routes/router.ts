import express from "express";
import authenticateToken from "../middleware/authMiddleware";
import requireRole, { STAFF_ROLES } from "../middleware/requireRole";
import authRouter from "./AuthRouter";
import userRouter from "./UserRouter";
import medicalCampaignRouter from "./MedicalCampaignRouter";
import supporterRoutes from "./SupporterRouter";
import campaignTeamMemberRouter from "./CampaignTeamMemberRouter";
import reportRouter from "./ReportRouter";
import patientRouter from "./PatientRouter";
import queueRouter from "./QueueRouter";
import PatientCampaignRouter from "./PatientCampaignRouter";
import EndReportImageRouter from "./EndReportImageRouter";
import AttendanceRouter from "./AttendanceRouter";
import MedicalCampaignController from "../controllers/MedicalCampaignController";
import statisticsRouter from "./StatisticsRouter";

const router = express.Router();

// Public routes (no authentication needed)
router.use("/auth", authRouter);
router.use("/patient", patientRouter);

// Public campaign status route for attendance pages
router.get("/medical-campaigns/public/:id", MedicalCampaignController.getPublicCampaignStatus);

// Public attendance routes (has its own auth structure for admin routes)
router.use("/attendance", AttendanceRouter);

// Protected routes (require authentication for everything below)
router.use(authenticateToken);

// Role-based authorization is enforced here (server-side). The Next.js
// middleware only guards page navigation; these guards protect the API itself.
// User management is admin-only (prevents privilege escalation). Fine-grained
// read/write role splits live inside the individual routers where needed.
router.use("/users", userRouter);
router.use("/patient-campaign", requireRole(...STAFF_ROLES), PatientCampaignRouter);
router.use("/medical-campaigns", requireRole(...STAFF_ROLES), medicalCampaignRouter);
router.use("/supporters", requireRole(...STAFF_ROLES), supporterRoutes);
router.use("/teamMember", requireRole(...STAFF_ROLES), campaignTeamMemberRouter);
router.use("/reports", requireRole("admin", "doctor"), reportRouter);
router.use("/queueEntry", requireRole(...STAFF_ROLES), queueRouter);
router.use("/end-report-images", requireRole("admin", "doctor"), EndReportImageRouter);
router.use("/statistics", requireRole("admin"), statisticsRouter);

// 404 handler should be last
router.use("*", (req, res) => {
  res.status(404).json({ message: `Route ${req.originalUrl} not found` });
});

export default router;
