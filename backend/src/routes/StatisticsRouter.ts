import express from "express";
import {
  getOverallStatistics,
  getCampaignInsights,
  getHealthAnalytics,
} from "../controllers/StatisticsController";

const statisticsRouter = express.Router();

// Get overall dashboard statistics
statisticsRouter.get("/overall", getOverallStatistics);

// Get campaign insights and performance metrics
statisticsRouter.get("/campaign-insights", getCampaignInsights);

// Get health analytics and condition distributions
statisticsRouter.get("/health-analytics", getHealthAnalytics);

export default statisticsRouter;
