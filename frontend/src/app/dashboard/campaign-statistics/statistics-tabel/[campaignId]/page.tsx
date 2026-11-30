"use client";

import * as React from "react";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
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
  IconStethoscope,
  IconArrowLeft,
  IconUsers,
  IconCalendar,
  IconBuilding,
  IconVaccine,
} from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { getCampaignAnalytics } from "@/api/patientCampaign";

export default function AttendanceDetails() {
  return (
    <React.Suspense fallback={<div>Loading...</div>}>
      <StatisticsTabel />
    </React.Suspense>
  );
}
const diseaseTypeArabicMap: Record<string, string> = {
  pressure: "ضغط الدم",
  diabetes: "السكري",
  obesity: "السمنة",
  anemia: "الأنيميا",
  asthma: "الربو",
  other: "أخرى",
  none: "لا يوجد",
};

function StatisticsTabel() {
  const router = useRouter();
  const { campaignId } = useParams();

  const [data, setData] = useState<null | {
    campaignName: string;
    campaignRepetitionCount?: number; // Add repetition count
    date: string;
    executionLocation: string;
    totalPatients: number;
    diseaseStatistics: {
      id: string;
      diseaseType: string;
      totalCases: number;
      pressureAnalysis?: {
        total: number;
        good: number;
        medium: number;
        bad: number;
      };
    }[];
  }>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!campaignId) return;
    const fetchCampaignAnalytics = async (campaignId: string) => {
      try {
        setLoading(true);
        setError(null);
        const res = await getCampaignAnalytics(campaignId);
        setData(res);
        if (res.length === 0) {
          setLoading(false);
          setData(null);
          return;
        }
        
      } catch (error) {
        console.error("Error fetching campaign analytics:", error);
        setError("فشل في تحميل إحصائيات الحملة");
      } finally {
        setLoading(false);
      }
    };
    fetchCampaignAnalytics(campaignId as string);
  }, [campaignId]);

  if (loading) {
    return (
      <>
        <SiteHeader title={"إحصائيات الحملة الصحية"} />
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
        <SiteHeader title={"إحصائيات الحملة الصحية"} />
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

  if (!data) {
    return (
      <>
        <SiteHeader title={"إحصائيات الحملة الصحية"} />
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
          <div className="text-center mt-10 h-[60vh] font-bold flex flex-col items-center justify-center">
            لا توجد بيانات متاحة في الوقت الحالي
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <SiteHeader title={"إحصائيات الحملة الصحية"} />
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
        <div className="rounded-md border flex justify-start flex-col overflow-x-auto">
          <div className="border-b-1">
            <div className="flex flex-col sm:flex-row justify-center py-4 px-2 items-center gap-4 sm:gap-6 text-right border-b-1">
              <div className="flex flex-row-reverse items-center gap-2">
                <span className="text-[15px] font-semibold text-muted-foreground">
                  : الموقع
                </span>
                <span className="flex items-center gap-1 text-[14px]">
                  <IconBuilding size={16} />
                  {data.executionLocation}
                </span>
              </div>
              <div className="flex flex-row-reverse items-center gap-2">
                <span className="text-[15px] font-semibold text-muted-foreground">
                  : التاريخ
                </span>
                <span className="flex items-center gap-1 text-[14px]">
                  <IconCalendar size={16} />
                  {data.date}
                </span>
              </div>
              <div className="flex flex-row-reverse items-center gap-2">
                <span className="text-[15px] font-semibold text-muted-foreground">
                  : اسم الحملة
                </span>
                <span className="flex items-center gap-1 text-[14px]">
                  <IconVaccine size={16} />
                  <div className="flex justify-center items-center gap-2">
                    <span>{data.campaignName}</span>
                    <span className="text-xs text-primary-foreground font-bold bg-primary px-1 rounded-full">
                      {data.campaignRepetitionCount}
                    </span>
                  </div>
                </span>
              </div>
            </div>
            <div className="flex my-5 items-center text-[20px] font-bold justify-center gap-2">
              <IconUsers size={24} />
              <span>إجمالي عدد المرضى: {data.totalPatients}</span>
            </div>
          </div>
          <Table dir="rtl">
            <TableHeader>
              <TableRow>
                <TableHead className="text-right whitespace-nowrap">
                  <div className="flex items-center justify-center gap-2">
                    <IconStethoscope size={18} />
                    نوع المرض
                  </div>
                </TableHead>
                <TableHead className="text-right whitespace-nowrap">
                  <div className="flex items-center justify-center gap-2">
                    <IconUsers size={18} />
                    إجمالي عدد الإصابات
                  </div>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.diseaseStatistics.map((record) => (
                <TableRow key={record.id}>
                  <TableCell className="text-center">
                    <div className="space-y-2">
                      <div className="font-medium">
                        {diseaseTypeArabicMap[record.diseaseType] ||
                          record.diseaseType}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <div
                      className={`font-medium text-lg ${
                        record.diseaseType === "none"
                          ? "text-green-600"
                          : "text-red-600"
                      }`}
                    >
                      {record.totalCases}
                    </div>
                    {/* Show total pressure cases if this is pressure disease */}
                    {record.diseaseType === "pressure" &&
                      record.pressureAnalysis && (
                        <div className="text-sm flex flex-wrap gap-2 sm:gap-3 justify-center items-center align-middle my-2">
                          <div className="flex items-center justify-center gap-2">
                            <span className="inline-flex items-center rounded-full bg-green-100 px-2 py-1 text-xs font-medium text-green-800">
                              جيد: {record.pressureAnalysis.good}
                            </span>
                          </div>
                          <div className="flex items-center justify-center gap-2">
                            <span className="inline-flex items-center rounded-full bg-orange-100 px-2 py-1 text-xs font-medium text-orange-800">
                              متوسط: {record.pressureAnalysis.medium}
                            </span>
                          </div>
                          <div className="flex items-center justify-center gap-2">
                            <span className="inline-flex items-center rounded-full bg-red-100 px-2 py-1 text-xs font-medium text-red-800">
                              سيء: {record.pressureAnalysis.bad}
                            </span>
                          </div>
                        </div>
                      )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </>
  );
}
