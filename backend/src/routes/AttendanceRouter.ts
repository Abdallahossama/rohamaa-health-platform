import { Router } from "express";
import AttendanceController from "../controllers/AttendanceController";
import authenticateToken from "../middleware/authMiddleware";
import requireRole from "../middleware/requireRole";

const router = Router();

// Public routes (no authentication required)
router.post("/public/check-in", AttendanceController.publicCheckIn);
router.post("/public/check-out", AttendanceController.publicCheckOut);

// Protected routes — authentication required for all routes below
router.use(authenticateToken);

// Read-only routes: accessible by admin AND attendance_viewer
const canView = requireRole("admin", "attendance_viewer");
router.get("/campaign/:campaignId/token", canView, AttendanceController.getDayToken);
router.get("/campaign/:campaignId/by-day", canView, AttendanceController.getAttendanceGroupedByDay);
router.get("/campaign/:campaignId/day/:dayNumber", canView, AttendanceController.getAttendanceByDay);
router.get("/campaign/:campaignId/person", canView, AttendanceController.getPersonAttendanceHistory);
router.get("/campaign/:campaignId", canView, AttendanceController.getAttendanceByCampaign);
router.get("/volunteer/:volunteerId", canView, AttendanceController.getVolunteerAttendance);

// Admin-only write routes
router.use(requireRole("admin"));
router.post("/check-in", AttendanceController.checkIn);
router.post("/check-out/:id", AttendanceController.checkOut);
router.patch("/status/:id", AttendanceController.updateAttendanceStatus);

export default router;
