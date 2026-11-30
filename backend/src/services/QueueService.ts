// services/QueueService.ts
import { io } from "..";
import QueueEntry from "../models/QueueEntryModel";
import AudioService from "./AudioService";

class QueueService {
  async addToQueue(campaignId: any, patientId: any, patientName: string) {
    try {
      // Find current waiting/in-progress entries BEFORE adding
      const existingQueue = await QueueEntry.find({
        campaignId,
        status: { $in: ["waiting", "in-progress"] },
      });

      const lastEntry: any = await QueueEntry.findOne({ campaignId }).sort({
        waitingNumber: -1,
      });
      const nextNumber = lastEntry ? lastEntry.waitingNumber + 1 : 1;
      const audioUrl = await AudioService.getAudioForWaitingNumber(nextNumber);

      // Create the new queue entry
      const newEntry = await QueueEntry.create({
        campaignId,
        patientId,
        patientName,
        waitingNumber: nextNumber,
        audioUrl,
        status: "waiting",
      });

      // If the queue was empty, this new patient is now the "current" one
      if (existingQueue.length === 0) {
        io.to(campaignId.toString()).emit("queue:next-patient", {
          campaignId,
          patient: newEntry,
        });
      }

      // Prepare the common event data
      const eventData = {
        _id: newEntry._id,
        entryId: newEntry._id, // Include both formats for compatibility
        campaignId,
        patientId,
        patientName,
        waitingNumber: nextNumber,
        status: "waiting",
        audioUrl,
      };

      // Always emit queue:new when a new patient is added (scoped to campaign room)
      io.to(campaignId.toString()).emit("queue:new", eventData);

      // Always emit session:queue-update for consistency (scoped to campaign room)
      io.to(campaignId.toString()).emit("session:queue-update", {
        campaignId,
        patientId,
        waitingNumber: nextNumber,
      });

      // Test broadcast to sockets in this campaign (for debugging)
      io.to(campaignId.toString()).emit("test:broadcast", {
        message: "Test broadcast works",
        campaignId,
      });

      return { ...newEntry.toObject(), audioUrl };
    } catch (error) {
      console.error("Error in addToQueue:", error);
      throw new Error("Failed to add to queue");
    }
  }

  async getQueue(campaignId: string) {
    try {
      return await QueueEntry.find({
        campaignId,
        status: { $in: ["waiting", "in-progress"] },
      }).sort({ waitingNumber: 1 });
    } catch (error) {
      console.error("Error in getQueue:", error);
      throw new Error("Failed to get queue");
    }
  }

  async updateStatus(entryId: string, status: string) {
    try {
      // Get current entry first to log the change
      const currentEntry = await QueueEntry.findById(entryId);
      if (!currentEntry) {
        console.error("[updateStatus] Entry not found");
        throw new Error("Entry not found");
      }

      const updatedEntry = await QueueEntry.findByIdAndUpdate(
        entryId,
        { status },
        { new: true }
      );

      if (!updatedEntry) {
        console.error("[updateStatus] Failed to update entry");
        throw new Error("Failed to update entry");
      }

      io.to(updatedEntry.campaignId.toString()).emit("patient:status-change", {
        patientId: updatedEntry.patientId,
        status,
        patientData: updatedEntry,
        campaignId: updatedEntry.campaignId,
      });

      return updatedEntry;
    } catch (error: any) {
      console.error("[updateStatus] Error:", error.message);
      throw new Error(`Failed to update status: ${error.message}`);
    }
  }

  async removeFromQueue(campaignId: string, patientId: string) {
    try {
      const entry = await QueueEntry.findOneAndDelete({
        campaignId,
        patientId,
      });

      if (!entry) {
        throw new Error("Entry not found");
      }

      // Emit remove:done event with removed patient info (scoped to campaign room)
      io.to(campaignId.toString()).emit("remove:done", {
        campaignId,
        patientId,
        patientName: entry.patientName,
        waitingNumber: entry.waitingNumber,
      });

      // Get remaining queue entries
      const queueEntries = await QueueEntry.find({
        campaignId,
        status: { $in: ["waiting", "in-progress"] },
      }).sort({ waitingNumber: 1 });

      // If there are no more entries, emit queue:empty (scoped to campaign room)
      if (queueEntries.length === 0) {
        io.to(campaignId.toString()).emit("queue:empty", {
          campaignId,
          _id: null,
          patientId: null,
          patientName: null,
          waitingNumber: null,
          status: "waiting",
        });
      } else {
        // Emit an event with the current first patient in queue (scoped to campaign room)
        const currentPatient = queueEntries[0];
        io.to(campaignId.toString()).emit("queue:next-patient", {
          campaignId,
          patient: currentPatient,
        });
      }

      // Emit an event to notify the session page (scoped to campaign room)
      io.to(campaignId.toString()).emit("session:queue-update", {
        campaignId,
        patientId,
        waitingNumber: null,
      });

      return true;
    } catch (error) {
      console.error("Error in removeFromQueue:", error);
      throw new Error("Failed to remove from queue");
    }
  }

  async getCurrentPatient(campaignId: string) {
    try {
      // Get the first patient with 'waiting' status
      const patient = await QueueEntry.findOne({
        campaignId,
        status: "waiting",
      }).sort({ waitingNumber: 1 });

      return patient;
    } catch (error) {
      console.error("Error getting current patient:", error);
      throw new Error("Failed to get current patient");
    }
  }

  async callPatient(campaignId: string, doctorId: string) {
    try {
      // Find the first waiting patient
      const patient = await QueueEntry.findOne({
        campaignId,
        status: "waiting",
      }).sort({ waitingNumber: 1 });

      if (!patient) {
        return null; // No waiting patients
      }

      // Update patient status to "called" and assign to doctor
      const updatedPatient = await QueueEntry.findByIdAndUpdate(
        patient._id,
        {
          status: "called",
          doctorId: doctorId,
          calledAt: new Date(),
        },
        { new: true }
      );

      if (!updatedPatient) {
        throw new Error("Failed to update patient status");
      }

      // Get the next waiting patient (if any) for other doctors
      const nextWaitingPatient = await QueueEntry.findOne({
        campaignId,
        status: "waiting",
      }).sort({ waitingNumber: 1 });

      // Emit WebSocket events (scoped to campaign room)
      io.to(campaignId.toString()).emit("patient:called", {
        patientId: patient.patientId,
        doctorId: doctorId,
        status: "called",
        patientData: updatedPatient,
        campaignId,
        nextPatient: nextWaitingPatient || null, // Include next waiting patient
      });

      // Also emit status change event for compatibility (scoped to campaign room)
      io.to(campaignId.toString()).emit("patient:status-change", {
        patientId: patient.patientId,
        status: "called",
        patientData: updatedPatient,
        campaignId,
      });

      // Emit skip event to other doctors who might have this patient displayed (scoped to campaign room)
      io.to(campaignId.toString()).emit("patient:auto-skip", {
        patientId: patient.patientId,
        doctorId: doctorId,
        patientName: patient.patientName,
        campaignId,
        reason: "assigned-to-another-doctor",
      });

      return updatedPatient;
    } catch (error) {
      console.error("Error calling patient:", error);
      throw new Error("Failed to call patient");
    }
  }

  async releasePatient(entryId: string) {
    try {
      // Find the patient
      const patient = await QueueEntry.findById(entryId);

      if (!patient) {
        throw new Error("Patient not found");
      }

      // Only release if status is "called" (not if already in-progress)
      if (patient.status !== "called") {
        throw new Error("Patient is not in 'called' status");
      }

      // Reset to waiting status and clear doctor assignment
      const updatedPatient = await QueueEntry.findByIdAndUpdate(
        entryId,
        {
          status: "waiting",
          doctorId: null,
          calledAt: null,
        },
        { new: true }
      );

      // Emit WebSocket event (scoped to campaign room)
      io.to(patient.campaignId.toString()).emit("patient:released", {
        patientId: patient.patientId,
        status: "waiting",
        patientData: updatedPatient,
        campaignId: patient.campaignId,
      });

      // Also emit status change event for compatibility (scoped to campaign room)
      io.to(patient.campaignId.toString()).emit("patient:status-change", {
        patientId: patient.patientId,
        status: "waiting",
        patientData: updatedPatient,
        campaignId: patient.campaignId,
      });

      return updatedPatient;
    } catch (error) {
      console.error("Error releasing patient:", error);
      throw new Error("Failed to release patient");
    }
  }

  async markNoShow(campaignId: string) {
    try {
      // Emit notification for no-show patient (scoped to campaign room)
      io.to(campaignId.toString()).emit("patient:no-show", { campaignId });
      return true;
    } catch (error) {
      console.error("Error marking no-show:", error);
      throw new Error("Failed to mark as no-show");
    }
  }

  async completeSession(
    campaignId: string,
    patientId: string,
    sessionData: any
  ) {
    try {
      const currentEntry = await QueueEntry.findOne({
        campaignId,
        patientId,
        status: { $in: ["waiting", "called", "in-progress"] },
      });

      if (!currentEntry) {
        const anyEntry = await QueueEntry.findOne({
          campaignId,
          patientId,
        }).sort({ createdAt: -1 });
        if (anyEntry) {
          console.error(
            `[completeSession] Entry exists but has status: ${anyEntry.status}`
          );
          throw new Error(
            `Cannot complete session. Patient status is: ${anyEntry.status}`
          );
        } else {
          console.error("[completeSession] No entry found in queue");
          throw new Error("Entry not found in queue");
        }
      }

      // Update the entry to "done" status
      const entry = await QueueEntry.findByIdAndUpdate(
        currentEntry._id,
        {
          status: "done",
          sessionData,
          completedAt: new Date(),
        },
        { new: true }
      );

      if (!entry) {
        console.error("[completeSession] Failed to update entry status");
        throw new Error("Failed to update entry status");
      }

      // Emit session completed event
      io.emit("session:completed", {
        campaignId,
        patientId,
        patientName: entry.patientName,
        waitingNumber: entry.waitingNumber,
      });

      // Also emit status change for compatibility
      io.emit("patient:status-change", {
        patientId: entry.patientId,
        status: "done",
        patientData: entry,
        campaignId: entry.campaignId,
      });

      // Get next patient in queue
      const nextPatient = await this.getCurrentPatient(campaignId);
      if (nextPatient) {
        io.to(campaignId.toString()).emit("queue:next-patient", {
          campaignId,
          patient: nextPatient,
        });
      } else {
        io.to(campaignId.toString()).emit("queue:empty", {
          campaignId,
          _id: null,
          patientId: null,
          patientName: null,
          waitingNumber: null,
          status: "waiting",
        });
      }

      return entry;
    } catch (error: any) {
      console.error("[completeSession] Error:", error.message);
      throw new Error(`Failed to complete session: ${error.message}`);
    }
  }

  async getWaitingPatients(campaignId: string) {
    try {
      // Get all patients with 'waiting' status only
      const patients = await QueueEntry.find({
        campaignId,
        status: "waiting",
      }).sort({ waitingNumber: 1 });

      return patients;
    } catch (error) {
      console.error("Error getting waiting patients:", error);
      throw new Error("Failed to get waiting patients");
    }
  }

  async getOnHoldPatients(campaignId: string) {
    try {
      return await QueueEntry.find({
        campaignId,
        status: "on-hold",
      }).sort({ waitingNumber: 1 });
    } catch (error) {
      console.error("Error getting on-hold patients:", error);
      throw new Error("Failed to get on-hold patients");
    }
  }

  async getHeldPatients(campaignId: string, doctorId: string) {
    try {
      return await QueueEntry.find({
        campaignId,
        doctorId,
        status: "on-hold",
      }).sort({ calledAt: -1 });
    } catch (error) {
      console.error("Error getting held patients:", error);
      throw new Error("Failed to get held patients");
    }
  }

  async skipPatient(campaignId: string, patientId: string) {
    try {
      const skippedEntry = await QueueEntry.findOneAndUpdate(
        { campaignId, patientId },
        { status: "skipped" },
        { new: true }
      );

      if (!skippedEntry) {
        throw new Error("Entry not found to skip");
      }

      // Emit skip event to all doctors connected to this campaign (scoped to campaign room)
      io.to(campaignId.toString()).emit("patient:skipped", {
        campaignId,
        patientId: skippedEntry.patientId,
        patientName: skippedEntry.patientName,
        waitingNumber: skippedEntry.waitingNumber,
        status: "skipped",
        patientData: skippedEntry,
      });

      // Also emit remove:done event to notify queue page (scoped to campaign room)
      io.to(campaignId.toString()).emit("remove:done", {
        campaignId,
        patientId: skippedEntry.patientId,
        patientName: skippedEntry.patientName,
        waitingNumber: skippedEntry.waitingNumber,
      });

      // Also emit the generic status change for compatibility (scoped to campaign room)
      io.to(campaignId.toString()).emit("patient:status-change", {
        patientId: skippedEntry.patientId,
        status: "skipped",
        patientData: skippedEntry,
        campaignId,
      });

      // Get next patient in queue
      const nextPatient = await this.getCurrentPatient(campaignId);
      if (nextPatient) {
        io.to(campaignId.toString()).emit("queue:next-patient", {
          campaignId,
          patient: nextPatient,
        });
      } else {
        io.to(campaignId.toString()).emit("queue:empty", {
          campaignId,
          _id: null,
          patientId: null,
          patientName: null,
          waitingNumber: null,
          status: "waiting",
        });
      }

      return skippedEntry;
    } catch (error) {
      console.error("Error skipping patient:", error);
      throw new Error("Failed to skip patient");
    }
  }

  async holdPatient(campaignId: string, patientId: string) {
    try {
      const entry = await QueueEntry.findOneAndUpdate(
        {
          campaignId,
          patientId,
          status: { $in: ["waiting", "called", "in-progress"] },
        },
        { status: "on-hold" },
        { new: true }
      );

      if (!entry) {
        throw new Error("Entry not found to hold");
      }

      // Broadcast status change so UIs can update
      io.to(campaignId.toString()).emit("patient:status-change", {
        patientId: entry.patientId,
        status: "on-hold",
        patientData: entry,
        campaignId,
      });

      return entry;
    } catch (error) {
      console.error("Error putting patient on hold:", error);
      throw new Error("Failed to put patient on hold");
    }
  }

  async getSkippedPatients(campaignId: string) {
    try {
      return await QueueEntry.find({
        campaignId,
        status: "skipped",
      }).sort({ waitingNumber: 1 });
    } catch (error) {
      console.error("Error getting skipped patients:", error);
      throw new Error("Failed to get skipped patients");
    }
  }

  async returnSkippedPatient(campaignId: string, patientId: string) {
    try {
      const entry = await QueueEntry.findOneAndUpdate(
        { campaignId, patientId, status: "skipped" },
        { status: "waiting" },
        { new: true }
      );

      if (!entry) {
        throw new Error("Skipped entry not found");
      }

      const eventData = {
        _id: entry._id,
        entryId: entry._id,
        campaignId,
        patientId: entry.patientId,
        patientName: entry.patientName,
        waitingNumber: entry.waitingNumber,
        status: "waiting",
        audioUrl: entry.audioUrl,
      };

      // Re-add to queue for all UIs
      io.to(campaignId.toString()).emit("queue:new", eventData);

      // Also broadcast status change
      io.to(campaignId.toString()).emit("patient:status-change", {
        patientId: entry.patientId,
        status: "waiting",
        patientData: entry,
        campaignId,
      });

      return entry;
    } catch (error) {
      console.error("Error returning skipped patient:", error);
      throw new Error("Failed to return skipped patient");
    }
  }
}

export default new QueueService();
