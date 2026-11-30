import { Request, Response } from "express";
import CampaignTeamMember from "../models/CampaignTeamMemberModel";

class CampaignTeamMemberController {
  async create(req: Request, res: Response) {
    try {
      // Map English role to Arabic
      const roleMap: Record<string, string> = {
        initiative_leader: "مسؤولين المبادرة",
        team_leader: "قائد الفريق",
        supervisor: "المشرفين",
      };
      const { name, role} = req.body;
      const roleAr = roleMap[role];
      if (!roleAr) {
        res.status(400).json({ error: "Invalid roleEn value" });
        return;
      }
      const member = await CampaignTeamMember.create({ name, roleEn:role, roleAr });
      res.status(201).json(member);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  async getById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const member = await CampaignTeamMember.findById(id);
      if (!member) res.status(404).json({ message: "Not found" });
      res.json(member);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async getByRole(req: Request, res: Response) {
    try {
      const { role } = req.params;
      // Search by roleEn
      const members = await CampaignTeamMember.find({ roleEn: role }).sort({
        createdAt: -1,
      });
      // Always return 200 and an array (even if empty)
      res.json(members);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async update(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const member = await CampaignTeamMember.findByIdAndUpdate(id, req.body, {
        new: true,
      });
      if (!member) {
        res.status(404).json({ message: "Not found" });
        return;
      }
      res.json(member);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  async delete(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const member = await CampaignTeamMember.findByIdAndDelete(id);
      if (!member) {
        res.status(404).json({ message: "Not found" });
        return;
      }
      res.json({ message: "Deleted successfully" });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async getByIds(req: Request, res: Response) {
    try {
      const { ids } = req.body;
      if (!Array.isArray(ids) || ids.length === 0) {
        res.status(400).json({ error: "ids array is required" });
        return;
      }
      const members = await CampaignTeamMember.find({ _id: { $in: ids } });
      res.json(members);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
}

export default new CampaignTeamMemberController();
