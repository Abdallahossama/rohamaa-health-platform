"use client";

import * as React from "react";
import { Suspense } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SiteHeader } from "@/components/site-header";
import {
  IconArrowLeft,
  IconUsers,
  IconCalendar,
  IconBuilding,
  IconVaccine,
  IconUser,
  IconPhone,
  IconShoppingCart,
} from "@tabler/icons-react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { editDeliveredStatus, getCampaignNotes } from "@/api/patientCampaign";
import { ChartNoAxesColumn, CircleCheckBig, CircleX } from "lucide-react";

interface NotesData {
  campaignNotes: {
    _id: string; // Add unique record ID
    patientId: string;
    patientName: string;
    phoneNumber: string;
    campaignNotes: string;
    deliveredStatus: boolean;
    visitDate?: string; // Add visit date to show which day
  }[];
  numberOfPatients: number;
  executionLocation: string;
  date: string;
  campaignName: string;
  campaignRepetitionCount?: number; // Add repetition count
}

export default function RecommendationsDetails() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <RecommendationsContent />
    </Suspense>
  );
}

function RecommendationsContent() {
  const router = useRouter();
  const { campaignId } = useParams();

  const [notesData, setNotesData] = React.useState<NotesData>({
    campaignNotes: [],
    numberOfPatients: 0,
    executionLocation: "",
    date: "",
    campaignName: "",
    campaignRepetitionCount: 1,
  });
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = React.useState<string | null>(
    null
  ); // Track which record is being updated

  // Helper function to format date
  const formatDate = (dateString?: string) => {
    if (!dateString) return "غير محدد";
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString("ar-EG", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    } catch {
      return "غير محدد";
    }
  };

  React.useEffect(() => {
    const fetchCampaignNotes = async (campaignId: string) => {
      try {
        setLoading(true);
        setError(null);

        // Fetch campaign notes
        const notesResponse = await getCampaignNotes(campaignId);
        const data = notesResponse.data || notesResponse;

        // Check if data has the new structure with notes and medicalCampaign
        if (data.notes && data.medicalCampaign) {
          // New structure with separate notes and campaign data
          const transformedNotes = data.notes
            .filter(
              (item: any) =>
                item.campaignNotes && item.campaignNotes.trim() !== ""
            )
            .map((item: any) => ({
              _id: item._id, // Add unique record ID
              patientId: item.patientId._id,
              patientName: item.patientId.fullName,
              phoneNumber: item.patientId.phoneNumber,
              campaignNotes: item.campaignNotes,
              deliveredStatus: Boolean(item.deliveredStatus), // Ensure boolean conversion
              visitDate: item.visitDate, // Add visit date
            }));

          setNotesData({
            campaignNotes: transformedNotes,
            numberOfPatients: transformedNotes.length,
            executionLocation:
              data.medicalCampaign.executionLocation || "غير محدد",
            date: data.medicalCampaign.date || "غير محدد",
            campaignName: data.medicalCampaign.campaignName || "حملة طبية",
            campaignRepetitionCount:
              data.medicalCampaign.campaignRepetitionCount || 1,
          });
        } else if (data.campaignName && data.executionLocation && data.date) {
          // Old structure with campaign information directly in data
          setNotesData({
            campaignNotes: data.campaignNotes || [],
            numberOfPatients:
              data.numberOfPatients || data.campaignNotes?.length || 0,
            executionLocation: data.executionLocation,
            date: data.date,
            campaignName: data.campaignName,
            campaignRepetitionCount: data.campaignRepetitionCount || 1,
          });
        } else if (Array.isArray(data)) {
          // Legacy array format - fallback
          const transformedNotes = data
            .filter(
              (item) => item.campaignNotes && item.campaignNotes.trim() !== ""
            )
            .map((item) => ({
              patientId: item.patientId._id,
              patientName: item.patientId.fullName,
              phoneNumber: item.patientId.phoneNumber,
              campaignNotes: item.campaignNotes,
              deliveredStatus: item.deliveredStatus || false,
            }));

          setNotesData({
            campaignNotes: transformedNotes,
            numberOfPatients: transformedNotes.length,
            executionLocation: "غير محدد",
            date: "غير محدد",
            campaignName: "حملة طبية",
            campaignRepetitionCount: 1,
          });
        } else {
          // Final fallback for unexpected structure
          setNotesData({
            campaignNotes: data.patientCampaignsNotesData || [],
            numberOfPatients: data.numberOfPatients || 0,
            executionLocation: data.executionLocation || "غير محدد",
            date: data.date || "غير محدد",
            campaignName: data.campaignName || "حملة طبية",
            campaignRepetitionCount: data.campaignRepetitionCount || 1,
          });
        }
      } catch (error) {
        console.error("Error fetching campaign notes:", error);
        setError("فشل في تحميل ملاحظات الحملة");
      } finally {
        setLoading(false);
      }
    };

    if (campaignId) {
      fetchCampaignNotes(campaignId as string);
    }
  }, [campaignId]);

  const handelDeliveredStatus = async (recordId: string) => {
    try {
      setUpdatingStatus(recordId); // Set loading state for this record

      // Find current status to toggle it
      const currentNote = notesData.campaignNotes.find(
        (note) => note._id === recordId
      );
      const newStatus = !currentNote?.deliveredStatus;

      // Use new API endpoint that accepts record ID directly
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_API}/patient-campaign/record/${recordId}/delivered-status`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
          body: JSON.stringify({ deliveredStatus: newStatus }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to update delivered status");
      }

      const result = await response.json();

      // Update local state immediately
      setNotesData((prev) => ({
        ...prev,
        campaignNotes: prev.campaignNotes.map((note) =>
          note._id === recordId
            ? { ...note, deliveredStatus: newStatus }
            : note
        ),
      }));

      // Show success message
    } catch (error) {
      console.error("Error updating delivered status:", error);
      setError("فشل في تحديث حالة التسليم");

      // Optionally revert the state change on error
      setTimeout(() => setError(null), 3000);
    } finally {
      setUpdatingStatus(null); // Clear loading state
    }
  };

  if (loading) {
    return (
      <>
        <SiteHeader title="توصيات الحملة" />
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
            ... جاري تحميل البيانات
          </div>
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <SiteHeader title="توصيات الحملة" />
        <div className="mx-auto w-full px-4 sm:w-[95%] mt-5">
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
          <div className="text-red-600 text-center">{error}</div>
          <div className="flex justify-center mt-4">
            <Button onClick={() => window.location.reload()}>
              إعادة المحاولة
            </Button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <SiteHeader title="توصيات الحملة" />
      <div className="mx-auto w-full px-4 sm:w-[95%] mt-5">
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

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        <div className="rounded-md border flex justify-start flex-col overflow-x-auto">
          <div className="border-b-1">
            <div className="flex flex-col sm:flex-row justify-center py-4 px-2 items-center gap-4 sm:gap-6 text-right border-b-1">
              <div className="flex flex-row-reverse items-center gap-2">
                <span className="text-[15px] font-semibold text-muted-foreground">
                  : الموقع
                </span>
                <span className="flex items-center gap-1 text-[14px]">
                  <IconBuilding size={16} />
                  {notesData.executionLocation}
                </span>
              </div>

              <div className="flex flex-row-reverse items-center gap-2">
                <span className="text-[15px] font-semibold text-muted-foreground">
                  : التاريخ
                </span>
                <span className="flex items-center gap-1 text-[14px]">
                  <IconCalendar size={16} />
                  {notesData.date}
                </span>
              </div>

              <div className="flex flex-row-reverse items-center gap-2">
                <span className="text-[15px] font-semibold text-muted-foreground">
                  : اسم الحملة
                </span>
                <span className="flex items-center gap-1 text-[14px]">
                  <IconVaccine size={16} />
                  <div className="flex justify-center items-center gap-2">
                    <span className="text-xs text-primary-foreground font-bold bg-primary px-2 rounded-full">
                      {notesData.campaignRepetitionCount}
                    </span>
                    <span>{notesData.campaignName}</span>
                  </div>
                </span>
              </div>
            </div>

            <div className="flex my-5 items-center text-[20px] font-bold justify-center gap-2">
              <IconUsers size={24} />
              <span>إجمالي عدد المرضى {notesData.numberOfPatients}</span>
            </div>
          </div>

          <Table dir="rtl">
            <TableHeader>
              <TableRow>
                <TableHead className="text-right whitespace-nowrap">
                  <div className="flex items-center justify-center gap-2">
                    <IconUser size={18} />
                    اسم المريض
                  </div>
                </TableHead>
                <TableHead className="text-right whitespace-nowrap">
                  <div className="flex items-center justify-center gap-2">
                    <IconPhone size={18} />
                    رقم الجوال
                  </div>
                </TableHead>
                <TableHead className="text-right whitespace-nowrap">
                  <div className="flex items-center justify-center gap-2">
                    <IconCalendar size={18} />
                    تاريخ الزيارة
                  </div>
                </TableHead>
                <TableHead className="text-right whitespace-nowrap">
                  <div className="flex items-center justify-center gap-2">
                    <IconShoppingCart size={18} />
                    المستلزمات الطبية الموصى بها
                  </div>
                </TableHead>
                <TableHead className="text-right whitespace-nowrap">
                  <div className="flex items-center justify-center gap-1">
                    <ChartNoAxesColumn /> حالة الأستلام{" "}
                  </div>
                </TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {notesData.campaignNotes && notesData.campaignNotes.length > 0 ? (
                notesData.campaignNotes.map((note, index) => (
                  <TableRow key={note._id || index}>
                    <TableCell className="text-center font-medium">
                      {note.patientName}
                    </TableCell>
                    <TableCell className="text-center text-primary hover:underline">
                      {note.phoneNumber}
                    </TableCell>
                    <TableCell className="text-center font-medium text-gray-600">
                      {formatDate(note.visitDate)}
                    </TableCell>
                    <TableCell className="text-center text-wrap break-words max-w-[200px] sm:max-w-md">
                      {note.campaignNotes}
                    </TableCell>
                    <TableCell className="text-center align-center flex justify-center text-wrap max-w-md">
                      <button
                        onClick={() => handelDeliveredStatus(note._id)}
                        disabled={updatingStatus === note._id}
                        className={`hover:cursor-pointer transition-opacity ${
                          updatingStatus === note._id ? "opacity-50" : ""
                        }`}
                        title={
                          note.deliveredStatus ? "تم التسليم" : "لم يتم التسليم"
                        }
                      >
                        {updatingStatus === note._id ? (
                          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900"></div>
                        ) : note.deliveredStatus ? (
                          <CircleCheckBig color="green" />
                        ) : (
                          <CircleX color="red" />
                        )}
                      </button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="text-center">
                    لا توجد ملاحظات متاحة لهذه الحملة
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </>
  );
}
