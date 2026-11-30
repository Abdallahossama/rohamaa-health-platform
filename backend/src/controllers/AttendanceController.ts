import { Request, Response } from "express";
import AttendanceService from "../services/AttendanceService";
import MedicalCampaignService from "../services/MedicalCampaignService";
import {
  generateDayToken,
  verifyDayToken,
} from "../utils/attendanceToken";

class AttendanceController {
  async checkIn(req: Request, res: Response) {
    try {
      const attendance = await AttendanceService.checkIn(req.body);
      res.status(201).json(attendance);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  async checkOut(req: Request, res: Response) {
    try {
      const attendance = await AttendanceService.checkOut(req.params.id);
      res.json(attendance);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  async getAttendanceByCampaign(req: Request, res: Response) {
    try {
      const { campaignId } = req.params;
      const { type } = req.query;
      const attendance = await AttendanceService.getAttendanceByCampaign(
        campaignId,
        type as "rohamaa" | "health"
      );
      res.json(attendance);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async getVolunteerAttendance(req: Request, res: Response) {
    try {
      const { volunteerId } = req.params;
      const attendance = await AttendanceService.getVolunteerAttendance(volunteerId);
      res.json(attendance);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async updateAttendanceStatus(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { status } = req.body;
      const attendance = await AttendanceService.updateAttendanceStatus(id, status);
      res.json(attendance);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  // GET /campaign/:campaignId/day/:dayNumber — single day attendance list
  async getAttendanceByDay(req: Request, res: Response) {
    try {
      const { campaignId, dayNumber } = req.params;
      const day = parseInt(dayNumber, 10);
      if (isNaN(day) || day < 1) {
        res.status(400).json({ error: "Invalid day number" });
        return;
      }
      const attendance = await AttendanceService.getAttendanceByDay(campaignId, day);
      res.json(attendance);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  // GET /campaign/:campaignId/by-day — all days grouped with counts
  async getAttendanceGroupedByDay(req: Request, res: Response) {
    try {
      const { campaignId } = req.params;
      const grouped = await AttendanceService.getAttendanceGroupedByDay(campaignId);
      res.json(grouped);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  // GET /campaign/:campaignId/person?email= — all days one person attended
  async getPersonAttendanceHistory(req: Request, res: Response) {
    try {
      const { campaignId } = req.params;
      const { email } = req.query;
      if (!email || typeof email !== "string") {
        res.status(400).json({ error: "email query parameter is required" });
        return;
      }
      const history = await AttendanceService.getPersonAttendanceHistory(campaignId, email);
      res.json(history);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  // GET /campaign/:campaignId/token?day=N — generate a daily token (admin/viewer only)
  async getDayToken(req: Request, res: Response) {
    try {
      const { campaignId } = req.params;
      const { day } = req.query;

      const dayNumber = parseInt(String(day), 10);
      if (isNaN(dayNumber) || dayNumber < 1) {
        res.status(400).json({ message: "Valid day query parameter is required" });
        return;
      }

      const campaign = await MedicalCampaignService.getCampaignById(campaignId);
      if (!campaign) {
        res.status(404).json({ message: "Campaign not found" });
        return;
      }

      // Derive session date: campaign start date + (dayNumber - 1) days
      // The date field may be stored as "YYYY-MM-DD" or "YYYY-MM-DD - YYYY-MM-DD" (range)
      const rawDate = String(campaign.date).split(" - ")[0].trim();
      const startDate = new Date(rawDate);
      if (isNaN(startDate.getTime())) {
        res.status(400).json({ message: "Campaign has an invalid date format" });
        return;
      }
      const sessionDate = new Date(startDate);
      sessionDate.setDate(sessionDate.getDate() + (dayNumber - 1));

      const { token, expiresAt } = generateDayToken(campaignId, dayNumber, sessionDate);

      res.json({ token, expiresAt, sessionDate });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }

  // Public check-in (no authentication required)
  async publicCheckIn(req: Request, res: Response) {
    try {
      const { campaignId, name, email, dayNumber, sessionDate, signature, token } = req.body;

      if (!campaignId || !name || !email || !dayNumber || !sessionDate) {
        res.status(400).json({ message: "Missing required fields" });
        return;
      }

      const day = parseInt(String(dayNumber), 10);
      if (isNaN(day) || day < 1) {
        res.status(400).json({ message: "Invalid day number" });
        return;
      }

      // Verify the daily token
      if (!token || !verifyDayToken(token, campaignId, day)) {
        res.status(403).json({ message: "رمز الوصول غير صالح أو منتهي الصلاحية" });
        return;
      }

      const attendance = await AttendanceService.publicCheckIn({
        campaignId,
        name,
        email,
        dayNumber: day,
        sessionDate: new Date(sessionDate),
        signature: signature || undefined,
      });

      res.status(201).json(attendance);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  }

  // Public check-out (no authentication required)
  async publicCheckOut(req: Request, res: Response) {
    try {
      const { campaignId, name, email, dayNumber, signature, token } = req.body;

      if (!campaignId || !name || !email || !dayNumber) {
        res.status(400).json({ message: "Missing required fields" });
        return;
      }

      const day = parseInt(String(dayNumber), 10);
      if (isNaN(day) || day < 1) {
        res.status(400).json({ message: "Invalid day number" });
        return;
      }

      // Verify the daily token
      if (!token || !verifyDayToken(token, campaignId, day)) {
        res.status(403).json({ message: "رمز الوصول غير صالح أو منتهي الصلاحية" });
        return;
      }

      const attendance = await AttendanceService.publicCheckOut({
        campaignId,
        name,
        email,
        dayNumber: day,
        signature: signature || undefined,
      });

      res.json(attendance);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  }
}

export default new AttendanceController();
