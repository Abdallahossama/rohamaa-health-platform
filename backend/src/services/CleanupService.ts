import MedicalCampaignService from "./MedicalCampaignService";
import cron from "node-cron";

class CleanupService {
  private isJobRunning = false;

  // Run daily at 2 AM to clean up expired items
  startCleanupJob() {
    // Cron: "0 2 * * *" = Every day at 2:00 AM
    cron.schedule("0 2 * * *", async () => {
      if (this.isJobRunning) {
        return;
      }

      this.isJobRunning = true;

      try {
        await MedicalCampaignService.cleanupExpiredCampaigns();
      } catch (error) {
        console.error(`[${new Date().toISOString()}] Error during cleanup:`, error);
      } finally {
        this.isJobRunning = false;
      }
    });
  }

  // Manual cleanup trigger (for testing or admin action)
  async runCleanupNow() {
    if (this.isJobRunning) {
      throw new Error("Cleanup job is already running");
    }

    this.isJobRunning = true;

    try {
      const result = await MedicalCampaignService.cleanupExpiredCampaigns();
      return result;
    } catch (error) {
      console.error(`[${new Date().toISOString()}] Error during manual cleanup:`, error);
      throw error;
    } finally {
      this.isJobRunning = false;
    }
  }
}

export default new CleanupService();
