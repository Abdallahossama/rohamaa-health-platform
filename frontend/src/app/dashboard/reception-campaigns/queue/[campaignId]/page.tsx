"use client";

import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  IconArrowLeft,
  IconPlayerTrackNext,
  IconVolume,
} from "@tabler/icons-react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetFooter,
} from "@/components/ui/sheet";
import { DialogTitle } from "@/components/ui/dialog";
import { getSocket, disconnectSocket } from "@/lib/socket";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  getQueueEntry,
  skipPatient,
  getSkippedPatients,
  returnSkippedPatient,
  getOnHoldPatients,
} from "@/api/queueEntry";

interface QueueItem {
  entryId: string;
  patientId: string;
  patientName: string;
  waitingNumber: number;
  status:
    | "waiting"
    | "called"
    | "in-progress"
    | "on-hold"
    | "done"
    | "skipped";
  audioUrl?: string;
  doctorId?: string;
}

export default function QueuePage() {
  const router = useRouter();
  const { campaignId } = useParams();
  const searchParams = useSearchParams();
  const campaignName = searchParams.get("campaignname");
  const campaignRepetitionCount = searchParams.get("campaignRepetitionCount");
  const [queueItems, setQueueItems] = React.useState<QueueItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  // Initialize current patient with the first person in queue
  const [currentPatient, setCurrentPatient] = React.useState<QueueItem | null>(
    null
  );

  // Skipped patients list
  const [skippedItems, setSkippedItems] = React.useState<QueueItem[]>([]);
  const [showSkipped, setShowSkipped] = React.useState(false);

  // On-hold patients list
  const [onHoldItems, setOnHoldItems] = React.useState<QueueItem[]>([]);
  const [showOnHold, setShowOnHold] = React.useState(false);

  // Persistent audio instance
  const audioRef = React.useRef<HTMLAudioElement | null>(null);
  const [audioEnabled, setAudioEnabled] = React.useState(false);
  const [showAudioSheet, setShowAudioSheet] = React.useState(true);
  const audioEnabledRef = React.useRef(audioEnabled);

  // Add a ref to track the currently playing announcement
  const announcementAudioRef = React.useRef<HTMLAudioElement | null>(null);
  const [isAnnouncementPlaying, setIsAnnouncementPlaying] =
    React.useState(false);

  // Robust announcement queue and playing state
  const announcementManager = React.useRef({
    queue: [] as QueueItem[],
    playing: false,
  });

  // Function to process the next announcement in the queue
  const processAnnouncementQueue = React.useCallback(() => {
    if (announcementManager.current.playing) return;
    const nextPatient = announcementManager.current.queue.shift();
    if (nextPatient) {
      playAnnouncement(nextPatient);
    }
  }, []);

  function playAnnouncement(patient: QueueItem) {
    if (!patient.audioUrl) return;
    announcementManager.current.playing = true;
    const audio = new Audio(patient.audioUrl);
    announcementAudioRef.current = audio;
    audio.addEventListener("ended", () => {
      announcementManager.current.playing = false;
      announcementAudioRef.current = null;
      setTimeout(() => processAnnouncementQueue(), 300);
    });
    audio.addEventListener("error", () => {
      announcementManager.current.playing = false;
      announcementAudioRef.current = null;
      setTimeout(() => processAnnouncementQueue(), 300);
    });
    audio.play().catch(() => {
      announcementManager.current.playing = false;
      announcementAudioRef.current = null;
      setTimeout(() => processAnnouncementQueue(), 300);
    });
  }

  const enableAudio = () => {
    setAudioEnabled(true);
    setShowAudioSheet(false);
    // Unlock audio by playing and pausing
    if (audioRef.current) {
      audioRef.current.volume = 0;
      audioRef.current
        .play()
        .then(() => {
          audioRef.current?.pause();
          audioRef.current!.currentTime = 0;
        })
        .catch(() => {});
    }
  };

  const skipAudio = () => {
    setAudioEnabled(false);
    setShowAudioSheet(false);
  };

  const playNotificationSound = React.useCallback(() => {
    if (!audioEnabledRef.current) return;

    const audio = new Audio("/AnnouncementSoundEffect.mp3");
    audio.play().catch((err) => console.error("Audio play error:", err));
  }, []);

  const getQueueEntries = React.useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getQueueEntry(String(campaignId));
      setQueueItems(data);

      if (data.length > 0) {
        setCurrentPatient(data[0]);
      } else {
        setCurrentPatient(null);
      }
    } catch (error: any) {
      console.error("Error fetching queue entries:", error);

      // Handle authentication errors
      if (
        error?.status === 401 ||
        error?.message?.includes("401") ||
        error?.message?.includes("Unauthorized")
      ) {
        setError("انتهت صلاحية جلسة العمل. سيتم إعادة توجيهك لتسجيل الدخول");
        toast.error("انتهت صلاحية جلسة العمل");

        // Redirect to login after a short delay
        setTimeout(() => {
          router.push("/login");
        }, 2000);
      } else {
        setError("فشل في تحميل قائمة الانتظار");
      }
    } finally {
      setLoading(false);
    }
  }, [campaignId, router]);

  const getSkippedEntries = React.useCallback(async () => {
    try {
      const data = await getSkippedPatients(String(campaignId));
      setSkippedItems(
        data.map((entry: any) => ({
          entryId: entry._id,
          patientId: entry.patientId,
          patientName: entry.patientName,
          waitingNumber: entry.waitingNumber,
          status: entry.status,
          audioUrl: entry.audioUrl,
        }))
      );
    } catch (error) {
      console.error("Error fetching skipped entries:", error);
    }
  }, [campaignId]);

  const getOnHoldEntries = React.useCallback(async () => {
    try {
      const data = await getOnHoldPatients(String(campaignId));
      setOnHoldItems(
        data.map((entry: any) => ({
          entryId: entry._id,
          patientId: entry.patientId,
          patientName: entry.patientName,
          waitingNumber: entry.waitingNumber,
          status: entry.status,
          audioUrl: entry.audioUrl,
        }))
      );
    } catch (error) {
      console.error("Error fetching on-hold entries:", error);
    }
  }, [campaignId]);

  // Setup socket connection, join campaign room, and event listeners
  React.useEffect(() => {
    getQueueEntries();
    getSkippedEntries();
    getOnHoldEntries();

    const socket = getSocket();
    const campaignIdValue = String(campaignId);

    // Join the campaign-specific room
    socket.emit("join-campaign", campaignIdValue);

    // Define event handlers with stable references
    const handleQueueEmpty = (entry: any) => {
      if (entry.campaignId === campaignIdValue) {
        // Check if this is a genuine new patient or an empty notification
        if (entry.patientId && entry.patientName) {
          // This is a new patient being added to an empty queue
          setQueueItems((prev) => {
            // Check if this entry already exists in the queue
            const exists = prev.some(
              (item) => item.patientId === entry.patientId
            );
            if (exists) return prev;

            const newItem = {
              entryId: entry._id,
              patientId: entry.patientId,
              patientName: entry.patientName,
              waitingNumber: entry.waitingNumber,
              status: entry.status,
              audioUrl: entry.audioUrl,
            };

            const updatedQueue = [...prev, newItem];
            // Update current patient if none is set
            if (!currentPatient) {
              setCurrentPatient(newItem);
            }
            return updatedQueue;
          });
        } else {
          // This is a notification that the queue is empty
          setQueueItems([]);
          setCurrentPatient(null);
        }
      }
    };

    const handleQueueNew = (entry: any) => {
      if (entry.campaignId === campaignIdValue) {
        setQueueItems((prev) => {
          // Check if this entry already exists in the queue
          const exists = prev.some(
            (item) => item.patientId === entry.patientId
          );
          if (exists) return prev;

          return [
            ...prev,
            {
              entryId: entry.entryId,
              patientId: entry.patientId,
              patientName: entry.patientName,
              waitingNumber: entry.waitingNumber,
              status: entry.status,
              audioUrl: entry.audioUrl,
            },
          ];
        });
      }
    };

    const handleRemoveDone = (entry: any) => {
      if (entry.campaignId === campaignIdValue) {
        setQueueItems((prev) => {
          const filtered = prev.filter(
            (item) => item.patientId !== entry.patientId
          );

          // Update current patient if the removed patient was the current one
          if (currentPatient && currentPatient.patientId === entry.patientId) {
            setCurrentPatient(filtered.length > 0 ? filtered[0] : null);
          }

          return filtered;
        });
      }
    };

    const handleStatusChange = (data: any) => {
      // Update main queue list
      setQueueItems((prev) =>
        prev.map((item) => {
          if (item.patientId === data.patientId) {
            if (item.patientId === data.patientId && data.status === "called") {
              // Queue the announcement
              if (
                !announcementManager.current.queue.find(
                  (p) => p.patientId === item.patientId
                )
              ) {
                announcementManager.current.queue.push(item);
                processAnnouncementQueue();
              }
            }

            return { ...item, status: data.status };
          }
          return item;
        })
      );

      // Maintain on-hold list
      setOnHoldItems((prev) => {
        if (data.status === "on-hold") {
          const base = data.patientData || {};
          const updated: QueueItem = {
            entryId: base._id || data.entryId || "",
            patientId: base.patientId || data.patientId,
            patientName: base.patientName || data.patientName || "",
            waitingNumber: base.waitingNumber || data.waitingNumber || 0,
            status: "on-hold",
            audioUrl: base.audioUrl || data.audioUrl,
            doctorId: base.doctorId,
          };

          const exists = prev.find(
            (item) => item.patientId === updated.patientId
          );
          if (exists) {
            return prev.map((item) =>
              item.patientId === updated.patientId ? updated : item
            );
          }
          return [...prev, updated];
        }

        // If status moved away from on-hold, remove from list
        return prev.filter((item) => item.patientId !== data.patientId);
      });
    };

    const handleNoShow = (entry: any) => {
      if (entry.campaignId === campaignIdValue) {
        playNotificationSound();
        toast.warning("برجاء التحقق من حضور المريض التالي في القائمة الانتظار");
      }
    };

    const handlePatientSkipped = (entry: any) => {
      if (entry.campaignId === campaignIdValue) {
        setSkippedItems((prev) => {
          const exists = prev.some(
            (item) => item.patientId === entry.patientId
          );
          if (exists) return prev;

          return [
            ...prev,
            {
              entryId: entry.patientData?._id ?? entry._id,
              patientId: entry.patientId,
              patientName: entry.patientName,
              waitingNumber: entry.waitingNumber,
              status: "skipped",
              audioUrl: entry.patientData?.audioUrl,
            },
          ];
        });
      }
    };

    // Register event listeners
    socket.on("queue:empty", handleQueueEmpty);
    socket.on("queue:new", handleQueueNew);
    socket.on("remove:done", handleRemoveDone);
    socket.on("patient:status-change", handleStatusChange);
    socket.on("patient:no-show", handleNoShow);
    socket.on("patient:skipped", handlePatientSkipped);

    // Clean up on unmount
    return () => {
      socket.emit("leave-campaign", campaignIdValue);

      socket.off("queue:empty", handleQueueEmpty);
      socket.off("queue:new", handleQueueNew);
      socket.off("remove:done", handleRemoveDone);
      socket.off("patient:status-change", handleStatusChange);
      socket.off("patient:no-show", handleNoShow);
      socket.off("patient:skipped", handlePatientSkipped);
    };
  }, [
    campaignId,
    getQueueEntries,
    getSkippedEntries,
    getOnHoldEntries,
    playNotificationSound,
  ]); // intentionally omit currentPatient to avoid re-subscribing

  // Update audioEnabledRef when audioEnabled changes
  React.useEffect(() => {
    audioEnabledRef.current = audioEnabled;
  }, [audioEnabled]);

  // Update currentPatient when queueItems changes
  React.useEffect(() => {
    if (queueItems.length > 0 && !currentPatient) {
      setCurrentPatient(queueItems[0]);
    } else if (queueItems.length === 0) {
      setCurrentPatient(null);
    }
  }, [queueItems, currentPatient]);

  const handleSkip = async (patientId: string) => {
    try {
      const response = await skipPatient(String(campaignId), patientId);

      setQueueItems((prev) => {
        const filtered = prev.filter((item) => item.patientId !== patientId);

        // Update current patient if necessary
        if (currentPatient && currentPatient.patientId === patientId) {
          if (filtered.length > 0) {
            setCurrentPatient(filtered[0]);
          } else {
            setCurrentPatient(null);
          }
        }

        return filtered;
      });

      toast.success("تم تخطي المريض بنجاح");
    } catch (error: any) {
      console.error("Error removing patient:", error);

      // Handle authentication errors
      if (
        error?.status === 401 ||
        error?.message?.includes("401") ||
        error?.message?.includes("Unauthorized")
      ) {
        toast.error("انتهت صلاحية جلسة العمل");
        setTimeout(() => {
          router.push("/login");
        }, 1500);
      } else {
        // Display a more helpful error message
        if (error instanceof Error) {
          toast.error(`حدث خطأ أثناء تخطي المريض: ${error.message}`);
        } else {
          toast.error("حدث خطأ أثناء تخطي المريض");
        }
      }
    }
  };

  const handleReturnToQueue = async (patientId: string) => {
    try {
      const response = await returnSkippedPatient(
        String(campaignId),
        patientId
      );

      setSkippedItems((prev) =>
        prev.filter((item) => item.patientId !== patientId)
      );

      toast.success("تم إعادة المريض إلى قائمة الانتظار");
    } catch (error: any) {
      console.error("Error returning skipped patient:", error);

      if (
        error?.status === 401 ||
        error?.message?.includes("401") ||
        error?.message?.includes("Unauthorized")
      ) {
        toast.error("انتهت صلاحية جلسة العمل");
        setTimeout(() => {
          router.push("/login");
        }, 1500);
      } else {
        if (error instanceof Error) {
          toast.error(`حدث خطأ أثناء إعادة المريض: ${error.message}`);
        } else {
          toast.error("حدث خطأ أثناء إعادة المريض");
        }
      }
    }
  };

  const handleAnnounce = (patient: QueueItem) => {
    // Only queue if not already in queue or playing
    if (
      announcementManager.current.playing &&
      (announcementManager.current.queue.find(
        (p) => p.patientId === patient.patientId
      ) ||
        (announcementAudioRef.current &&
          announcementAudioRef.current.src === patient.audioUrl))
    ) {
      return;
    }
    if (
      !announcementManager.current.playing &&
      (!announcementAudioRef.current ||
        announcementAudioRef.current.src !== patient.audioUrl)
    ) {
      // Play immediately if nothing is playing
      playAnnouncement(patient);
    } else {
      // Otherwise, queue it if not already queued
      if (
        !announcementManager.current.queue.find(
          (p) => p.patientId === patient.patientId
        )
      ) {
        announcementManager.current.queue.push(patient);
      }
    }
  };

  if (loading) {
    return (
      <>
        <SiteHeader title="قائمة الانتظار" />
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
            ... جاري التحميل
          </div>
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <SiteHeader title="قائمة الانتظار" />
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
              حدث خطأ أثناء جلب البيانات
            </div>
            <Button
              variant="outline"
              className="mt-2 border-red-400 font-bold text-red-700 hover:bg-red-100 dark:hover:bg-red-800"
              onClick={() => window.location.reload()}
            >
              إعادة المحاولة
            </Button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      {/* Sheet for enabling audio notifications */}
      <SiteHeader title="قائمة الانتظار" />
      <div className="mx-auto w-[95%] mt-5">
        <Sheet open={showAudioSheet}>
          <SheetHeader>
            <DialogTitle></DialogTitle>
          </SheetHeader>
          <SheetContent
            side="top"
            className="max-w-md mx-auto mt-5 rounded-2xl"
          >
            {/* ... */}
            <SheetFooter className="flex justify-center gap-4">
              <Button
                onClick={() => {
                  enableAudio();
                  setShowAudioSheet(false);
                }}
                className="font-bold bg-yellow-100 text-yellow-900"
              >
                تفعيل التنبيهات الصوتية
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  skipAudio();
                  setShowAudioSheet(false);
                }}
              >
                تخطي
              </Button>
            </SheetFooter>
          </SheetContent>
        </Sheet>
        <div className="p-6 rounded-lg shadow-sm border">
          {/* Current Patient Display */}
          {currentPatient && (
            <div className="p-4 rounded-lg mb-6 relative">
              <h3 className="text-xl font-bold text-right mb-2">
                المريض الحالي
              </h3>
              {/* Audio On/Off Button - top left */}
              <div className="absolute left-4 top-4">
                <Button
                  variant={audioEnabled ? "default" : "outline"}
                  size="sm"
                  className="font-bold"
                  onClick={() => setAudioEnabled(!audioEnabled)}
                >
                  {audioEnabled ? "إيقاف الصوت" : "تشغيل الصوت"}
                </Button>
              </div>
              <div className="flex justify-start items-center mt-5">
          
                <span className=" px-3 py-1 items-center rounded-full font-semibold text-1xl ">
                  رقم : {currentPatient.waitingNumber}
                </span>
                <div className="flex  items-center gap-2">
                  <span className="items-center font-semibold">
                    {currentPatient.patientName}
                  </span>
                </div>
                <Button
                  onClick={() => handleAnnounce(currentPatient)}
                  variant="ghost"
                  size="sm"
                  className={`hover:bg-blue-100 font-bold items-center flex ${
                    isAnnouncementPlaying ? "opacity-50 cursor-not-allowed" : ""
                  }`}
                  disabled={isAnnouncementPlaying}
                >
                  <IconVolume className="h-4 w-4" />
                  {isAnnouncementPlaying && (
                    <span className="mr-1">...جاري المناداة</span>
                  )}
                </Button>
              </div>
            </div>
          )}

          <div>
            <div>
              <h2 className="text-2xl font-bold text-right  mb-2 flex justify-center items-center gap-4">
                <span className="text-md text-primary-foreground font-bold bg-primary px-3 rounded-full ">
                  {campaignRepetitionCount}
                </span>
                <span>{campaignName}</span>
              </h2>
              <p className="text-muted-foreground text-right mb-6">
                عدد المنتظرين:{" "}
                {
                  queueItems.filter(
                    (i) => i.status === "waiting" || i.status === "called"
                  ).length
                }
              </p>
            </div>
            <div className="flex justify-between items-center mb-4">
              <Button
                variant="outline"
                onClick={() => router.back()}
                className="flex items-center gap-2"
              >
                <IconArrowLeft size={18} />
                الرجوع
              </Button>
            </div>
          </div>

          <div className="rounded-md border">
            <Table dir="rtl">
              <TableHeader>
                <TableRow>
                  <TableHead className="text-center">رقم الانتظار</TableHead>
                  <TableHead className="text-center">اسم المريض</TableHead>
                  <TableHead className="text-center">الحالة</TableHead>
                  <TableHead className="text-center">الإجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {queueItems.filter(
                  (patient) =>
                    patient.status === "waiting" ||
                    patient.status === "called" ||
                    patient.status === "in-progress"
                ).length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center">
                      لا يوجد مرضى في قائمة الانتظار
                    </TableCell>
                  </TableRow>
                ) : (
                  <>
                    {queueItems
                      .filter(
                        (patient) =>
                          patient.status === "waiting" ||
                          patient.status === "called" ||
                          patient.status === "in-progress"
                      )
                      .map((patient) => (
                        <TableRow key={patient.patientId}>
                          <TableCell className="text-center">
                            {patient.waitingNumber}
                          </TableCell>
                          <TableCell className="text-center">
                            {patient.patientName}
                          </TableCell>
                          <TableCell className="text-center">
                            <span
                              className={`px-2 py-1 rounded-full text-xs font-semibold
                            ${
                              patient.status === "waiting"
                                ? "text-green-700 bg-green-100"
                                : patient.status === "called"
                                ? "text-blue-700 bg-blue-100"
                                : patient.status === "in-progress"
                                ? "text-yellow-700 bg-yellow-100"
                                : "text-gray-700 bg-gray-100"
                            }
                          `}
                            >
                              {patient.status === "waiting"
                                ? "في الانتظار"
                                : patient.status === "called"
                                ? "تم الاستدعاء"
                                : patient.status === "in-progress"
                                ? "قيد التنفيذ"
                                : "منتهية"}
                            </span>
                          </TableCell>
                          <TableCell className="text-center">
                            <div className="flex items-center justify-center gap-2">
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button variant="outline">
                                    {" "}
                                    تخطي{" "}
                                    <IconPlayerTrackNext className="h-4 w-4 ml-2" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>
                                      هل أنت متأكد من تخطي هذا المريض من قائمة
                                      الانتظار؟
                                    </AlertDialogTitle>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>إلغاء</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() =>
                                        handleSkip(patient.patientId)
                                      }
                                    >
                                      تخطي
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleAnnounce(patient)}
                                disabled={isAnnouncementPlaying}
                                className={
                                  isAnnouncementPlaying
                                    ? "opacity-50 cursor-not-allowed"
                                    : ""
                                }
                              >
                                <IconVolume className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                  </>
                )}
              </TableBody>
            </Table>
          </div>

          {/* On-hold patients section */}
          <div className="mt-8">
            <div className="flex justify-between items-center mb-2">
              <h3 className="text-lg font-bold text-right">المرضى المعلقين</h3>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowOnHold(!showOnHold)}
                className="flex items-center gap-2"
              >
                {showOnHold ? "إخفاء" : "عرض"}
                <span className="rounded-full bg-muted px-2 text-xs">
                  {onHoldItems.length}
                </span>
              </Button>
            </div>

            {showOnHold && (
              <div className="rounded-md border mt-2">
                <Table dir="rtl">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-center">
                        رقم الانتظار
                      </TableHead>
                      <TableHead className="text-center">
                        اسم المريض
                      </TableHead>
                      <TableHead className="text-center">الحالة</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {onHoldItems.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={3} className="text-center">
                          لا يوجد مرضى معلقين حالياً
                        </TableCell>
                      </TableRow>
                    ) : (
                      onHoldItems.map((patient) => (
                        <TableRow key={patient.patientId}>
                          <TableCell className="text-center">
                            {patient.waitingNumber}
                          </TableCell>
                          <TableCell className="text-center">
                            {patient.patientName}
                          </TableCell>
                          <TableCell className="text-center">
                            <span className="px-2 py-1 rounded-full text-xs font-semibold text-yellow-700 bg-yellow-100">
                              معلق
                            </span>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>

          {/* Skipped patients section */}
          <div className="mt-8">
            <div className="flex justify-between items-center mb-2">
              <h3 className="text-lg font-bold text-right">
                المرضى الذين تم تخطيهم
              </h3>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowSkipped(!showSkipped)}
                className="flex items-center gap-2"
              >
                {showSkipped ? "إخفاء" : "عرض"}
                <span className="rounded-full bg-muted px-2 text-xs">
                  {skippedItems.length}
                </span>
              </Button>
            </div>

            {showSkipped && (
              <div className="rounded-md border mt-2">
                <Table dir="rtl">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-center">
                        رقم الانتظار
                      </TableHead>
                      <TableHead className="text-center">
                        اسم المريض
                      </TableHead>
                      <TableHead className="text-center">الحالة</TableHead>
                      <TableHead className="text-center">الإجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {skippedItems.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center">
                          لا يوجد مرضى متخطيين حاليا
                        </TableCell>
                      </TableRow>
                    ) : (
                      skippedItems.map((patient) => (
                        <TableRow key={patient.patientId}>
                          <TableCell className="text-center">
                            {patient.waitingNumber}
                          </TableCell>
                          <TableCell className="text-center">
                            {patient.patientName}
                          </TableCell>
                          <TableCell className="text-center">
                            <span className="px-2 py-1 rounded-full text-xs font-semibold text-gray-700 bg-gray-100">
                              تم التخطي
                            </span>
                          </TableCell>
                          <TableCell className="text-center">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                handleReturnToQueue(patient.patientId)
                              }
                              className="font-semibold"
                            >
                              إعادة إلى قائمة الانتظار
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
