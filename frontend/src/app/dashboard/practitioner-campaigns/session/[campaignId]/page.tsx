"use client";

import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useParams, useSearchParams } from "next/navigation";
import * as React from "react";
import { useTranslation } from "react-i18next";

import {
  IconPlayerPlay,
  IconBellRinging,
  IconId,
  IconRefresh,
} from "@tabler/icons-react";
import {
  getCurrentPatient,
  updatePatientStatus,
  markNoShow,
  callNextPatient,
  releasePatient,
  getWaitingPatients,
  getHeldPatients,
} from "@/api/queueEntry";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { getSocket } from "@/lib/socket";

interface Patient {
  entryId: string;
  id: string;
  name: string;
  waitingNumber: number;
  status: "waiting" | "called" | "in-progress" | "on-hold" | "done";
  doctorId?: string;
}

export default function DoctorSessionPage() {
  const { t, i18n } = useTranslation();
  const { campaignId } = useParams();

  // Direction support for RTL/LTR
  const isArabic = i18n.language === "ar";
  const textAlign = isArabic ? "text-right" : "text-left";
  const flexStart = isArabic ? "justify-start" : "justify-start";
  const marginClass = isArabic ? "ml-2" : "mr-2";
  const iconMargin = isArabic ? "ml-1" : "mr-1";
  const [currentPatient, setCurrentPatient] = React.useState<Patient | null>(
    null
  );
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [callingPatient, setCallingPatient] = React.useState(false);
  const [waitingPatients, setWaitingPatients] = React.useState<Patient[]>([]);
  const [firstWaitingPatient, setFirstWaitingPatient] =
    React.useState<Patient | null>(null);
  const [heldPatient, setHeldPatient] = React.useState<Patient | null>(null);
  const router = useRouter();
  const searchParams = useSearchParams();
  const campaignName = searchParams.get("campaignname");
  // Generate a unique doctor ID if not already in localStorage
  const [doctorId] = React.useState(() => {
    if (typeof window !== "undefined") {
      const storedId = localStorage.getItem("doctorId");
      if (storedId) return storedId;
      const newId = `doctor-${Date.now()}-${Math.random()
        .toString(36)
        .substr(2, 9)}`;
      localStorage.setItem("doctorId", newId);
      return newId;
    }
    return `doctor-${Date.now()}`;
  });

  const fetchCurrentPatient = React.useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getCurrentPatient(campaignId as string);

      if (!data) {
        setCurrentPatient(null);
        return;
      }

      setCurrentPatient({
        entryId: data._id,
        id: data.patientId,
        name: data.patientName,
        waitingNumber: data.waitingNumber,
        status: data.status,
        doctorId: data.doctorId,
      });
    } catch (error) {
      console.error("Error fetching current patient:", error);
      setError(t("practitioner.session.error_loading_patient"));
    } finally {
      setLoading(false);
    }
  }, [campaignId, t]);

  // Fetch waiting patients to know if anyone is available to call
  const fetchWaitingPatients = React.useCallback(async () => {
    try {
      const data = await getWaitingPatients(campaignId as string);
      setWaitingPatients(
        data.map((patient: any) => ({
          entryId: patient._id,
          id: patient.patientId,
          name: patient.patientName,
          waitingNumber: patient.waitingNumber,
          status: patient.status,
        }))
      );

      // Set the first waiting patient if any
      if (data.length > 0) {
        setFirstWaitingPatient({
          entryId: data[0]._id,
          id: data[0].patientId,
          name: data[0].patientName,
          waitingNumber: data[0].waitingNumber,
          status: data[0].status,
        });
      } else {
        setFirstWaitingPatient(null);
      }
    } catch (error) {
      console.error("Error fetching waiting patients:", error);
    }
  }, [campaignId]); // Only depend on campaignId

  const fetchHeldPatient = React.useCallback(async () => {
    try {
      const data = await getHeldPatients(campaignId as string, doctorId);
      if (data && data.length > 0) {
        const p = data[0];
        setHeldPatient({
          entryId: p._id,
          id: p.patientId,
          name: p.patientName,
          waitingNumber: p.waitingNumber,
          status: p.status,
          doctorId: p.doctorId,
        });
      } else {
        setHeldPatient(null);
      }
    } catch (error) {
      console.error("Error fetching held patient:", error);
    }
  }, [campaignId, doctorId]);

  React.useEffect(() => {
    // Initial load
    fetchWaitingPatients();
    fetchHeldPatient();
    // Don't call fetchCurrentPatient initially to avoid the loop
    setLoading(false);

    const socket = getSocket();
    const campaignIdValue = campaignId as string;

    // Join the campaign room
    socket.emit("join-campaign", campaignIdValue);

    // Listen for patient being called by another doctor
    socket.on("patient:called", (data) => {
      // If another doctor called a patient, update our state
      if (data.campaignId === campaignIdValue) {
        // If it was called by this doctor, nothing to do
        if (data.doctorId === doctorId) {
          return;
        }

        // If the called patient was our first waiting patient
        if (firstWaitingPatient && firstWaitingPatient.id === data.patientId) {
          // Update to the next patient in line
          if (data.nextPatient) {
            setFirstWaitingPatient({
              entryId: data.nextPatient._id,
              id: data.nextPatient.patientId,
              name: data.nextPatient.patientName,
              waitingNumber: data.nextPatient.waitingNumber,
              status: data.nextPatient.status,
            });
          } else {
            // No more patients in queue
            setFirstWaitingPatient(null);
          }
        }

        // If it was our current patient, clear it
        if (currentPatient && currentPatient.id === data.patientId) {
          setCurrentPatient(null);
          toast.info(t("practitioner.session.patient_called_by_other"));
        }

        // Always fetch latest waiting patients
        fetchWaitingPatients();
      }
    });

    // Listen for new patients added to the queue
    socket.on("queue:new", () => {
      fetchWaitingPatients();
    });

    // Listen for patient being released back to queue
    socket.on("patient:released", (data) => {
      if (data.campaignId === campaignIdValue) {
        toast.info(t("practitioner.session.patient_returned_to_queue"));
        fetchWaitingPatients();
      }
    });

    // Listen for patient being skipped
    socket.on("patient:skipped", (data) => {
      if (data.campaignId === campaignIdValue) {
        // If the skipped patient was our current patient, clear it
        if (currentPatient && currentPatient.id === data.patientId) {
          setCallingPatient(false);
          setCurrentPatient(null);
          fetchCurrentPatient();
          toast.info(t("practitioner.session.patient_skipped"));
        }
        // If the skipped patient was our first waiting patient, update to next
        if (firstWaitingPatient && firstWaitingPatient.id === data.patientId) {
          setCallingPatient(false);
          setCurrentPatient(null);
          fetchWaitingPatients(); // This will update the first waiting patient
        }
        // Always refresh waiting patients list
        fetchWaitingPatients();
      }
    });

    // Listen for remove:done event (when patient is removed from queue)
    socket.on("remove:done", (data) => {
      if (data.campaignId === campaignIdValue) {
        // If the removed patient was our current patient, clear it
        if (currentPatient && currentPatient.id === data.patientId) {
          setCurrentPatient(null);
          toast.info(t("practitioner.session.patient_removed"));
        }

        // Always refresh waiting patients list
        fetchWaitingPatients();
      }
    });

    // Listen for queue being empty
    socket.on("queue:empty", (data) => {
      if (data.campaignId === campaignIdValue) {
        setFirstWaitingPatient(null);
        setWaitingPatients([]);
      }
    });

    // Listen for next patient update
    socket.on("queue:next-patient", (data) => {
      if (data.campaignId === campaignIdValue && data.patient) {
        setFirstWaitingPatient({
          entryId: data.patient._id,
          id: data.patient.patientId,
          name: data.patient.patientName,
          waitingNumber: data.patient.waitingNumber,
          status: data.patient.status,
        });
      }
    });

    // Listen for generic status changes (including on-hold)
    socket.on("patient:status-change", (data) => {
      if (data.campaignId !== campaignIdValue) return;

      // Track held patient for this doctor
      if (
        data.status === "on-hold" &&
        data.patientData?.doctorId === doctorId
      ) {
        setHeldPatient({
          entryId: data.patientData._id,
          id: data.patientData.patientId,
          name: data.patientData.patientName,
          waitingNumber: data.patientData.waitingNumber,
          status: data.status,
          doctorId: data.patientData.doctorId,
        });

        // If this was our current patient, clear it so we can call another
        setCurrentPatient((prev) =>
          prev && prev.id === data.patientId ? null : prev
        );
      } else {
        // If held patient changed status away from on-hold, clear it
        setHeldPatient((prev) =>
          prev && prev.id === data.patientId && data.status !== "on-hold"
            ? null
            : prev
        );
      }
    });
    socket.on("patient:auto-skip", (data) => {
      if (data.campaignId === campaignIdValue && data.doctorId !== doctorId) {
        // If the patient was our current patient, clear it
        if (currentPatient && currentPatient.id === data.patientId) {
          setCurrentPatient(null);
          toast.info(
            t("practitioner.session.patient_called_by", {
              name: data.patientName,
            })
          );
        }

        // If the patient was our first waiting patient, update to next
        if (firstWaitingPatient && firstWaitingPatient.id === data.patientId) {
          fetchWaitingPatients(); // This will update the first waiting patient
        }

        // Always refresh waiting patients list
        fetchWaitingPatients();
      }
    });

    // Clean up on unmount
    return () => {
      // Leave the campaign room
      socket.emit("leave-campaign", campaignIdValue);

      // Remove all event listeners
      socket.off("patient:called");
      socket.off("patient:released");
      socket.off("patient:skipped");
      socket.off("queue:empty");
      socket.off("queue:next-patient");
      socket.off("patient:auto-skip");
      socket.off("queue:new");
      socket.off("remove:done");
      socket.off("patient:status-change");
    };
  }, [campaignId, doctorId, fetchWaitingPatients, fetchHeldPatient]); // depend only on stable callbacks and identifiers

  const handleCallNext = async () => {
    try {
      setCallingPatient(true);
      const response = await callNextPatient(campaignId as string, doctorId);
      if (response.success && response.data) {
        // Set this patient as current patient for this doctor
        setCurrentPatient({
          entryId: response.data._id,
          id: response.data.patientId,
          name: response.data.patientName,
          waitingNumber: response.data.waitingNumber,
          status: response.data.status,
          doctorId: response.data.doctorId,
        });

        // Remove from waiting patients
        setFirstWaitingPatient(null);

        // Fetch updated waiting list
        fetchWaitingPatients();

        toast.success(t("practitioner.session.next_patient_called"));
      }
    } catch (error: any) {
      console.error("Error calling next patient:", error);
      toast.error(error.message || t("practitioner.session.failed_call_next"));
    } finally {
      setCallingPatient(false);
    }
  };

  const handleReleasePatient = async () => {
    if (!currentPatient) return;
    try {
      await releasePatient(currentPatient.entryId);
      setCurrentPatient(null);
    } catch (error) {
      console.error("Error releasing patient:", error);
      toast.error(t("practitioner.session.failed_release"));
    }
  };

  const handleStartSession = async () => {
    if (!currentPatient) return;
    try {
      await updatePatientStatus(currentPatient.entryId, "in-progress");

      router.push(
        `/dashboard/practitioner-campaigns/session/patient-data/?patientId=${currentPatient.id}&campaignId=${campaignId}`
      );
    } catch (error) {
      console.error("Error starting session:", error);
      toast.error(t("practitioner.session.session_start_error"));
    }
  };

  const handleResumeHeldPatient = async () => {
    if (!heldPatient) return;
    try {
      await updatePatientStatus(heldPatient.entryId, "in-progress");

      setCurrentPatient({
        ...heldPatient,
        status: "in-progress",
      });
      setHeldPatient(null);

      router.push(
        `/dashboard/practitioner-campaigns/session/patient-data/?patientId=${heldPatient.id}&campaignId=${campaignId}`
      );
    } catch (error) {
      console.error("Error resuming held patient:", error);
      toast.error(t("practitioner.session.session_start_error"));
    }
  };

  const handlePatientNoShow = async () => {
    if (!currentPatient || !campaignId) return;
    try {
      await markNoShow(campaignId as string);
      toast.success(t("practitioner.session.no_show_success"));
    } catch (error) {
      console.error("Error marking patient as no-show:", error);
      toast.error(t("practitioner.session.no_show_error"));
    }
  };

  if (loading) {
    return (
      <>
        <SiteHeader title={t("practitioner.session.title")} />
        <div className="flex flex-col items-center justify-center min-h-[60vh]">
          <div className="ecg-loader-container">
            <div className="ecg-loader">
              <svg viewBox="0 0 120 30" width="240" height="60">
                <polyline
                  className="ecg-polyline"
                  fill="none"
                  strokeWidth="3"
                  points="0,15 10,15 15,25 25,5 35,25 45,15 55,15 65,15 75,25 85,5 95,25 105,15 120,15"
                />
              </svg>
            </div>
          </div>
          <div className="mt-4 text-lg font-semibold tracking-wide">
            {t("common.loading")}...
          </div>
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <SiteHeader title={t("practitioner.session.title")} />
        <div className="flex flex-col items-center justify-center min-h-[60vh]">
          <div className="flex flex-col items-center gap-4 rounded-xl">
            <svg width="60" height="60" viewBox="0 0 60 60" fill="none">
              <circle
                cx="30"
                cy="30"
                r="28"
                stroke="#ef4444"
                strokeWidth="4"
                fill="#fff"
              />
              <path
                d="M20 20 L40 40 M40 20 L20 40"
                stroke="#ef4444"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>
            <div className="text-xl font-bold text-red-700 dark:text-red-300 text-center">
              {t("practitioner.error_fetching_data")}
            </div>
            <Button
              variant="outline"
              className="mt-2 border-red-400 font-bold text-red-700 hover:bg-red-100 dark:hover:bg-red-800"
              onClick={() => window.location.reload()}
            >
              {t("common.retry")}
            </Button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <SiteHeader title={t("practitioner.session.title")} />
      <div className="mx-auto w-[95%] mt-5 pb-5">
        <div className="grid gap-6">
          {/* Current Patient Card */}
          <Card className="p-6">
            {currentPatient ? (
              <div className="space-y-4">
                <div className="flex justify-start items-right gap-2 flex-col">
                  <p className={`text-2xl font-bold ${textAlign}`}>
                    {" "}
                    {t("practitioner.session.current_patient")}
                  </p>
                  <div className="flex justify-start items-center">
                    <span
                      className={`text-muted-foreground ${marginClass} flex items-center gap-2`}
                    >
                      {t("practitioner.session.patient_name")} :
                      <IconId size={18} />
                    </span>
                    <span>{currentPatient.name}</span>
                  </div>
                  <div className="flex justify-start items-center">
                    <span className={`text-muted-foreground ${marginClass}`}>
                      {t("practitioner.session.status")}
                    </span>

                    <span className="px-2 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
                      {currentPatient.status === "called"
                        ? t("practitioner.session.status_called")
                        : currentPatient.status === "waiting"
                        ? t("practitioner.session.status_waiting")
                        : currentPatient.status === "in-progress"
                        ? t("practitioner.session.status_in_progress")
                        : currentPatient.status === "on-hold"
                        ? t("practitioner.session.status_on_hold")
                        : t("practitioner.session.status_done")}
                    </span>
                  </div>
                </div>

                <div className="flex gap-4 justify-start flex-wrap">
                  <Button
                    onClick={handleStartSession}
                    className="w-full sm:w-auto font-semibold"
                  >
                    <IconPlayerPlay size={18} className={iconMargin} />
                    {t("practitioner.session.start_session")}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handlePatientNoShow}
                    className="w-full sm:w-auto font-semibold"
                  >
                    <IconBellRinging size={18} className={iconMargin} />
                    {t("practitioner.session.alert")}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleReleasePatient}
                    className="w-full sm:w-auto font-semibold text-yellow-600 hover:text-yellow-700 border-yellow-500"
                  >
                    <IconRefresh size={18} className={iconMargin} />
                    {t("practitioner.session.return_to_queue")}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-center pb-6">
                <p className={`font-bold text-2xl my-5 ${textAlign}`}>
                  {campaignName}
                </p>
                {firstWaitingPatient ? (
                  <>
                    <p className="text-center mb-4">
                      <span className="text-muted-foreground">
                        {t("practitioner.session.next_patient")}{" "}
                      </span>
                      <span className="font-semibold">
                        {firstWaitingPatient.name}
                      </span>
                    </p>
                    <Button
                      onClick={handleCallNext}
                      disabled={callingPatient}
                      className="mx-auto"
                    >
                      {callingPatient
                        ? t("practitioner.session.calling_next")
                        : t("practitioner.session.call_next_patient")}
                    </Button>
                  </>
                ) : (
                  <p className="text-center text-muted-foreground mb-4">
                    {t("practitioner.session.no_patients")}
                  </p>
                )}
              </div>
            )}
          </Card>

          {/* Held patient card (if any) */}
          {heldPatient && (
            <Card className="p-6 border-dashed">
              <div className="space-y-4">
                <div className="flex justify-start items-right gap-2 flex-col">
                  <p className={`text-2xl font-bold ${textAlign}`}>
                    {t("practitioner.session.held_patient")}
                  </p>
                  <div className="flex justify-start items-center">
                    <span
                      className={`text-muted-foreground ${marginClass} flex items-center gap-2`}
                    >
                      {t("practitioner.session.patient_name")} :
                      <IconId size={18} />
                    </span>
                    <span>{heldPatient.name}</span>
                  </div>
                  <div className="flex justify-start items-center">
                    <span className={`text-muted-foreground ${marginClass}`}>
                      {t("practitioner.session.status")}
                    </span>

                    <span className="px-2 py-1 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-800">
                      {t("practitioner.session.status_on_hold")}
                    </span>
                  </div>
                </div>

                <div className="flex gap-4 justify-start flex-wrap">
                  <Button
                    onClick={handleResumeHeldPatient}
                    className="w-full sm:w-auto font-semibold"
                  >
                    <IconPlayerPlay size={18} className={iconMargin} />
                    {t("practitioner.session.resume_session")}
                  </Button>
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
