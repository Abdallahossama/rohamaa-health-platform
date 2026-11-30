import { Request, Response } from "express";
import ReportService from "../services/ReportService";

// Extend Request to include user
interface AuthenticatedRequest extends Request {
  user?: {
    _id: string;
    role: string;
  };
}

class ReportController {
  async createStartReport(req: AuthenticatedRequest, res: Response) {
    try {
      const { reportId } = req.params;
      if (!req.user) {
        res.status(401).json({
          success: false,
          message: "غير مصرح",
        });
        return;
      }

      await ReportService.validateStartReport(reportId);

      const report = await ReportService.createStartReport({
        ...req.body,
        reportId,
        submittedBy: req.user._id, // From auth middleware
      });

      res.status(201).json({
        success: true,
        data: report,
        message: "تم إنشاء تقرير البداية بنجاح",
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || "فشل في إنشاء تقرير البداية",
      });
    }
  }

  async getStartReport(req: Request, res: Response) {
    try {
      const { reportId } = req.params;

      if (!reportId) {
        res.status(400).json({
          success: false,
          message: "Report ID is required",
        });
        return;
      }

      const report = await ReportService.getStartReport(reportId);

      if (!report) {
        // Return a successful response with empty data instead of 404
        res.json({
          success: true,
          data: null,
          message: "Report not found or not yet created",
        });
        return;
      }

      res.json({
        success: true,
        data: report,
      });
    } catch (error: any) {
      console.error("Error in getStartReport:", error);
      res.status(500).json({
        success: false,
        message: error.message || "فشل في استرجاع تقرير البداية",
      });
    }
  }

  async updateStartReport(req: Request, res: Response) {
    try {
      const { reportId } = req.params;
      const report = await ReportService.updateStartReport(reportId, req.body);

      if (!report) {
        res.status(404).json({
          success: false,
          message: "لم يتم العثور على تقرير البداية",
        });
        return;
      }

      res.json({
        success: true,
        data: report,
        message: "تم تحديث تقرير البداية بنجاح",
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || "فشل في تحديث تقرير البداية",
      });
    }
  }

  async createEndReport(req: AuthenticatedRequest, res: Response) {
    try {
      const { reportId } = req.params;
      if (!req.user) {
        res.status(401).json({
          success: false,
          message: "غير مصرح",
        });
        return;
      }

      await ReportService.validateEndReport(reportId);

      const report = await ReportService.createEndReport({
        ...req.body,
        reportId,
      });

      res.status(201).json({
        success: true,
        data: report,
        message: "تم إنشاء تقرير النهاية بنجاح",
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || "فشل في إنشاء تقرير النهاية",
      });
    }
  }

  async getEndReport(req: Request, res: Response) {
    try {
      const { reportId } = req.params;

      if (!reportId) {
        res.status(400).json({
          success: false,
          message: "Report ID is required",
        });
        return;
      }

      const report = await ReportService.getEndReport(reportId);

      if (!report) {
        // Return a successful response with empty data instead of 404
        // This allows the frontend to handle empty reports gracefully
        res.json({
          success: true,
          data: null,
          message: "Report not found or not yet created",
        });
        return;
      }

      res.json({
        success: true,
        data: report,
      });
    } catch (error: any) {
      console.error("Error in getEndReport:", error);
      res.status(500).json({
        success: false,
        message: error.message || "فشل في استرجاع تقرير النهاية",
      });
    }
  }

  async updateEndReport(req: Request, res: Response) {
    try {
      const { reportId } = req.params;
      const report = await ReportService.updateEndReport(reportId, req.body);

      if (!report) {
        res.status(404).json({
          success: false,
          message: "لم يتم العثور على تقرير النهاية",
        });
        return;
      }

      res.json({
        success: true,
        data: report,
        message: "تم تحديث تقرير النهاية بنجاح",
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || "فشل في تحديث تقرير النهاية",
      });
    }
  }

  async getCampaignReports(req: Request, res: Response) {
    try {
      const { reportId } = req.params;
      const reports = await ReportService.getCampaignReports(reportId);

      res.json({
        success: true,
        data: reports,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || "فشل في استرجاع التقارير",
      });
    }
  }

  async getReportStatistics(req: Request, res: Response) {
    try {
      const { reportId } = req.params;
      const statistics = await ReportService.getReportStatistics(reportId);

      res.json({
        success: true,
        data: statistics,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || "فشل في استرجاع الإحصائيات",
      });
    }
  }

  async deleteStartReport(req: Request, res: Response) {
    try {
      const { reportId } = req.params;
      const deleted = await ReportService.deleteStartReport(reportId);
      if (!deleted) {
        res
          .status(404)
          .json({ success: false, message: "لم يتم العثور على تقرير البداية" });
        return;
      }
      res.json({ success: true, message: "تم حذف تقرير البداية بنجاح" });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message || "فشل في حذف تقرير البداية",
      });
    }
  }

  async deleteEndReport(req: Request, res: Response) {
    try {
      const { reportId } = req.params;
      const deleted = await ReportService.deleteEndReport(reportId);
      if (!deleted) {
        res
          .status(404)
          .json({ success: false, message: "لم يتم العثور على تقرير النهاية" });
        return;
      }
      res.json({ success: true, message: "تم حذف تقرير النهاية بنجاح" });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message || "فشل في حذف تقرير النهاية",
      });
    }
  }
}

export default new ReportController();
