import express from "express";
import ReportController from "../controllers/ReportController";

const reportRouter = express.Router();

// Start Report routes
reportRouter.post("/start/:reportId", ReportController.createStartReport);
reportRouter.get("/start/:reportId", ReportController.getStartReport);
reportRouter.put("/start/:reportId", ReportController.updateStartReport);
reportRouter.delete("/start/:reportId", ReportController.deleteStartReport);

// End Report routes
reportRouter.post("/end/:reportId", ReportController.createEndReport);
reportRouter.get("/end/:reportId", ReportController.getEndReport);
reportRouter.put("/end/:reportId", ReportController.updateEndReport);
reportRouter.delete("/end/:reportId", ReportController.deleteEndReport);

// Add campaign-based routes for fetching reports by campaign ID
reportRouter.get("/start/campaign/:campaignId", async (req, res) => {
  try {
    const { campaignId } = req.params;
    const report = await ReportController.getStartReport(
      { params: { reportId: campaignId } } as any,
      res
    );
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

reportRouter.get("/end/campaign/:campaignId", async (req, res) => {
  try {
    const { campaignId } = req.params;
    const report = await ReportController.getEndReport(
      { params: { reportId: campaignId } } as any,
      res
    );
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// General routes
reportRouter.get("/:reportId", ReportController.getCampaignReports);
reportRouter.get("/:reportId/statistics", ReportController.getReportStatistics);

// Export routes
export default reportRouter;
