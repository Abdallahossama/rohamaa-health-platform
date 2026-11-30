"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  IconArrowLeft,
  IconBuilding,
  IconCalendar,
  IconMapPin,
  IconUsers,
  IconStethoscope,
  IconVaccine,
  IconHeartbeat,
  IconCircleCheck,
  IconBan,
  IconLoader,
  IconChevronDown,
  IconChevronUp,
  IconChevronLeft,
  IconChevronRight,
  IconSearch,
  IconPhone,
  IconUser,
  IconDroplet,
  IconTemperature,
  IconActivity,
  IconWeight,
  IconRuler,
  IconNotes,
  IconClipboardList,
} from "@tabler/icons-react";
import {
  getCampaignAnalytics,
  getCampaignNotes,
  fetchPatientHistory,
  type CampaignAnalytics,
} from "@/api/patientCampaign";
import { fetchMedicalCampaignById, type MedicalCampaign } from "@/api/awareness-campaigns";

// ── Types ────────────────────────────────────────────────────────────────────

interface PatientNote {
  _id: string;
  patientId: {
    _id: string;
    fullName?: string;
    phoneNumber?: string;
    birthDate?: string;
    gender?: string;
  } | string;
  patientNotes?: string;
  campaignNotes?: string;
  deliveredStatus: boolean;
  visitDate?: string;
}

interface NotesData {
  notes: PatientNote[];
  medicalCampaign?: {
    executionLocation: string;
    date: string;
    campaignName: string;
    campaignRepetitionCount?: number;
  };
}

interface HealthVisit {
  _id: string;
  campaignId: any;
  visitDate?: string;
  deliveredStatus?: boolean;
  patientNotes?: string;
  campaignNotes?: string;
  healthData?: {
    conditions?: string[];
    healthClassification?: string;
    isFasting?: string;
    hasEatenRecently?: string;
    measurements?: {
      height?: number;
      weight?: number;
      waistCircumference?: number;
      bmi?: number;
    };
    vitals?: {
      temperature?: number;
      heartRate?: number;
      bloodSugar?: number;
      bloodPressure?: string;
      oxygenSaturation?: number;
    };
    evaluation?: string;
    recommendations?: string;
  };
}

// ── Constants ─────────────────────────────────────────────────────────────────

const diseaseArabic: Record<string, string> = {
  pressure: "ضغط الدم",
  diabetes: "السكري",
  obesity: "السمنة",
  anemia: "الأنيميا",
  asthma: "الربو",
  other: "أخرى",
  none: "لا يوجد",
};

function calcAge(birthDate?: string): number | null {
  if (!birthDate) return null;
  const birth = new Date(birthDate);
  if (isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age >= 0 ? age : null;
}

const classificationArabic: Record<string, string> = {
  normal: "طبيعي",
  overweight: "زيادة وزن",
  obese: "سمنة",
  underweight: "نقص وزن",
};

// ── Sub-components ────────────────────────────────────────────────────────────

function MetricCard({
  title,
  value,
  sub,
  icon: Icon,
}: {
  title: string;
  value: string | number;
  sub?: string;
  icon: React.ElementType;
}) {
  return (
    <Card className="border shadow-sm">
      <CardContent className="p-5">
        <div className="flex items-start justify-between mb-3">
          <div className="p-2.5 rounded-xl bg-muted">
            <Icon className="h-5 w-5 text-primary" />
          </div>
        </div>
        <div className="text-right space-y-0.5">
          <div className="text-2xl font-bold tracking-tight">
            {typeof value === "number" ? value.toLocaleString("en-US") : value}
          </div>
          <div className="text-sm font-medium text-foreground">{title}</div>
          {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
        </div>
      </CardContent>
    </Card>
  );
}

function DataRow({ label, value, ltr }: { label: string; value?: string | number | null; ltr?: boolean }) {
  if (value === undefined || value === null || value === "" || value === 0) return null;
  return (
    <div className="flex items-center justify-between py-2 border-b last:border-0">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className={`text-sm font-medium ${ltr ? "dir-ltr" : ""}`} dir={ltr ? "ltr" : undefined}>
        {value}
      </span>
    </div>
  );
}

// ── Patient health sheet ───────────────────────────────────────────────────────

function PatientHealthSheet({
  open,
  onOpenChange,
  patientName,
  phoneNumber,
  birthDate,
  gender,
  patientId,
  campaignId,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  patientName: string;
  phoneNumber: string;
  birthDate?: string;
  gender?: string;
  patientId: string;
  campaignId: string;
}) {
  const [visit, setVisit] = useState<HealthVisit | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !patientId) return;
    setLoading(true);
    setVisit(null);
    fetchPatientHistory(patientId)
      .then((history: HealthVisit[]) => {
        const match = Array.isArray(history)
          ? history.find((h) => {
              const id =
                typeof h.campaignId === "object"
                  ? h.campaignId?._id?.toString()
                  : h.campaignId?.toString();
              return id === campaignId;
            })
          : null;
        setVisit(match ?? null);
      })
      .catch(() => setVisit(null))
      .finally(() => setLoading(false));
  }, [open, patientId, campaignId]);

  const hd = visit?.healthData;
  const conditions = hd?.conditions ?? [];
  const measurements = hd?.measurements;
  const vitals = hd?.vitals;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-full sm:max-w-md overflow-y-auto" dir="rtl">
        <SheetHeader className="pb-4 border-b">
          <SheetTitle className="flex items-center gap-2 text-right">
            <span className="p-2 rounded-xl bg-muted">
              <IconUser className="h-5 w-5 text-primary" />
            </span>
            {patientName}
          </SheetTitle>
          <SheetDescription className="text-right space-y-1">
            {phoneNumber && phoneNumber !== "—" && (
              <span className="flex items-center gap-1.5" dir="ltr">
                <IconPhone size={13} />
                {phoneNumber}
              </span>
            )}
            <span className="flex items-center gap-3 flex-wrap">
              {calcAge(birthDate) !== null && (
                <span className="flex items-center gap-1">
                  <IconUser size={13} />
                  العمر: <strong className="text-foreground">{calcAge(birthDate)} سنة</strong>
                </span>
              )}
              {gender && (
                <span className="flex items-center gap-1">
                  الجنس: <strong className="text-foreground">{gender}</strong>
                </span>
              )}
            </span>
          </SheetDescription>
        </SheetHeader>

        <div className="px-4 py-4 space-y-6">
          {loading && (
            <div className="flex flex-col items-center justify-center py-16 gap-3 text-muted-foreground">
              <IconLoader className="animate-spin h-8 w-8" />
              <span className="text-sm">جاري تحميل البيانات...</span>
            </div>
          )}

          {!loading && !visit && (
            <div className="flex flex-col items-center justify-center py-16 gap-3 text-muted-foreground">
              <IconClipboardList className="h-12 w-12 opacity-30" />
              <span className="text-sm">لا توجد بيانات صحية لهذه الزيارة</span>
            </div>
          )}

          {!loading && visit && (
            <>
              {/* Visit meta */}
              <div className="rounded-xl bg-muted/40 px-4 py-3 space-y-1">
                {visit.visitDate && (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <IconCalendar size={13} />
                    {new Date(visit.visitDate).toLocaleDateString("ar-SA", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </div>
                )}
                <div className="flex items-center gap-2">
                  {hd?.healthClassification && (
                    <span className="inline-flex items-center rounded-full bg-blue-100 dark:bg-blue-900/40 px-2.5 py-0.5 text-xs font-medium text-blue-700 dark:text-blue-300">
                      {classificationArabic[hd.healthClassification] ?? hd.healthClassification}
                    </span>
                  )}
                </div>
              </div>

              {/* Health conditions */}
              {conditions.length > 0 && (
                <section>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                    الحالات الصحية
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {conditions.map((c) => (
                      <span
                        key={c}
                        className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                          c === "none"
                            ? "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300"
                            : "bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300"
                        }`}
                      >
                        {diseaseArabic[c] ?? c}
                      </span>
                    ))}
                  </div>
                </section>
              )}

              {/* Fasting info */}
              {(hd?.isFasting || hd?.hasEatenRecently) && (
                <section>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                    حالة الصيام
                  </p>
                  <div className="rounded-xl border px-4 py-1 divide-y">
                    <DataRow label="صائم؟" value={hd.isFasting} />
                    <DataRow label="أكل مؤخراً؟" value={hd.hasEatenRecently} />
                  </div>
                </section>
              )}

              {/* Measurements */}
              {measurements && (
                <section>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <IconRuler size={13} />
                    القياسات
                  </p>
                  <div className="rounded-xl border px-4 py-1 divide-y">
                    <DataRow label="الطول (سم)" value={measurements.height} />
                    <DataRow label="الوزن (كجم)" value={measurements.weight} />
                    <DataRow label="محيط الخصر (سم)" value={measurements.waistCircumference} />
                    <DataRow label="مؤشر كتلة الجسم" value={measurements.bmi} />
                  </div>
                </section>
              )}

              {/* Vitals */}
              {vitals && (
                <section>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <IconActivity size={13} />
                    العلامات الحيوية
                  </p>
                  <div className="rounded-xl border px-4 py-1 divide-y">
                    <DataRow label="ضغط الدم" value={vitals.bloodPressure} ltr />
                    <DataRow label="سكر الدم" value={vitals.bloodSugar} />
                    <DataRow label="معدل ضربات القلب" value={vitals.heartRate && `${vitals.heartRate} ن/د`} />
                    <DataRow label="درجة الحرارة" value={vitals.temperature && `${vitals.temperature} °م`} />
                    <DataRow label="تشبع الأكسجين" value={vitals.oxygenSaturation && `${vitals.oxygenSaturation}%`} />
                  </div>
                </section>
              )}

              {/* Evaluation */}
              {hd?.evaluation && (
                <section>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <IconStethoscope size={13} />
                    التقييم
                  </p>
                  <div className="rounded-xl border px-4 py-3 text-sm">
                    {hd.evaluation}
                  </div>
                </section>
              )}

              {/* Recommendations */}
              {hd?.recommendations && (
                <section>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <IconNotes size={13} />
                    التوصيات
                  </p>
                  <div className="rounded-xl border px-4 py-3 text-sm">
                    {hd.recommendations}
                  </div>
                </section>
              )}

              {/* Notes */}
              {(visit.patientNotes || visit.campaignNotes) && (
                <section className="space-y-3">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <IconClipboardList size={13} />
                    الملاحظات
                  </p>

                  {visit.patientNotes && (
                    <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
                        <IconUser size={13} />
                        ملاحظات المريض
                      </div>
                      <p className="text-sm leading-relaxed text-foreground whitespace-pre-wrap">
                        {visit.patientNotes}
                      </p>
                    </div>
                  )}

                  {visit.campaignNotes && (
                    <div className="rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/30 p-4 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400">
                        <IconStethoscope size={13} />
                        ملاحظات الطبيب / الحملة
                      </div>
                      <p className="text-sm leading-relaxed text-foreground whitespace-pre-wrap">
                        {visit.campaignNotes}
                      </p>
                    </div>
                  )}
                </section>
              )}
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function CampaignDetailPage() {
  return (
    <React.Suspense fallback={<div>Loading...</div>}>
      <CampaignDetailContent />
    </React.Suspense>
  );
}

function CampaignDetailContent() {
  const router = useRouter();
  const { campaignId } = useParams<{ campaignId: string }>();

  const [analytics, setAnalytics] = useState<CampaignAnalytics | null>(null);
  const [notesData, setNotesData] = useState<NotesData | null>(null);
  const [campaign, setCampaign] = useState<MedicalCampaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showPatients, setShowPatients] = useState(false);
  const [patientSearch, setPatientSearch] = useState("");
  const [patientPage, setPatientPage] = useState(1);
  const [patientsPerPage, setPatientsPerPage] = useState(10);

  // Sheet state
  const [sheetOpen, setSheetOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<{
    patientId: string;
    patientName: string;
    phoneNumber: string;
    birthDate?: string;
    gender?: string;
  } | null>(null);

  useEffect(() => {
    if (!campaignId) return;
    const fetchAll = async () => {
      try {
        setLoading(true);
        const [analyticsData, notes, campaignData] = await Promise.all([
          getCampaignAnalytics(campaignId),
          getCampaignNotes(campaignId).catch(() => null),
          fetchMedicalCampaignById(campaignId).catch(() => null),
        ]);
        setAnalytics(analyticsData);
        setNotesData(notes);
        setCampaign(campaignData);
      } catch {
        setError("فشل في تحميل بيانات الحملة");
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, [campaignId]);

  const openPatientSheet = (patient: PatientNote) => {
    const patientObj =
      typeof patient.patientId === "object" && patient.patientId !== null
        ? patient.patientId
        : null;
    setSelectedPatient({
      patientId: patientObj?._id ?? (patient.patientId as string),
      patientName: patientObj?.fullName ?? "—",
      phoneNumber: patientObj?.phoneNumber ?? "—",
      birthDate: patientObj?.birthDate,
      gender: patientObj?.gender,
    });
    setSheetOpen(true);
  };

  // ── Loading ────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <>
        <SiteHeader title="تفاصيل الحملة" />
        <div className="flex flex-col items-center justify-center min-h-[60vh]" dir="rtl">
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
          <div className="mt-4 text-lg font-semibold tracking-wide">جاري تحميل بيانات الحملة...</div>
        </div>
      </>
    );
  }

  // ── Error ──────────────────────────────────────────────────────────────────

  if (error || !analytics) {
    return (
      <>
        <SiteHeader title="تفاصيل الحملة" />
        <div className="flex flex-col items-center justify-center min-h-[60vh]" dir="rtl">
          <IconBan className="h-16 w-16 text-red-500 mb-4" />
          <p className="text-lg font-semibold text-red-600 dark:text-red-400">
            {error || "لا توجد بيانات لهذه الحملة"}
          </p>
          <Button variant="outline" className="mt-4" onClick={() => router.back()}>
            <IconArrowLeft size={16} className="ml-2" />
            الرجوع
          </Button>
        </div>
      </>
    );
  }

  // ── Derived values ─────────────────────────────────────────────────────────

  const isActive = campaign?.status === "قيد التنفيذ";
  const totalPatients = analytics.totalPatients;
  const expectedPatients = campaign?.expectedPatients ?? null;
  const hasTarget = expectedPatients !== null && expectedPatients > 0;
  const completionPct = hasTarget
    ? Math.min(Math.round((totalPatients / expectedPatients!) * 100), 100)
    : null;

  const patientList = notesData?.notes ?? [];
  const deliveredCount = patientList.filter((p) => p.deliveredStatus).length;
  const deliveryPct = totalPatients > 0 ? Math.round((deliveredCount / totalPatients) * 100) : 0;

  return (
    <>
      <SiteHeader title="تفاصيل الحملة" />

      {/* Patient health sheet */}
      {selectedPatient && (
        <PatientHealthSheet
          open={sheetOpen}
          onOpenChange={setSheetOpen}
          patientName={selectedPatient.patientName}
          phoneNumber={selectedPatient.phoneNumber}
          birthDate={selectedPatient.birthDate}
          gender={selectedPatient.gender}
          patientId={selectedPatient.patientId}
          campaignId={campaignId}
        />
      )}

      <div className="container mx-auto px-6 py-8 space-y-10" dir="rtl">

        {/* ── Back button ─────────────────────────────────────────────────── */}
        <div>
          <Button variant="outline" onClick={() => router.back()} className="flex items-center gap-2">
            <IconArrowLeft size={16} />
            الرجوع
          </Button>
        </div>

        {/* ── Campaign header ──────────────────────────────────────────────── */}
        <div className="border rounded-2xl p-6 bg-card shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 justify-between">
            <div className="flex items-center gap-3">
              {isActive && (
                <span className="relative inline-flex h-3 w-3 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
                </span>
              )}
              <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2 flex-wrap">
                {analytics.campaignName}
                {analytics.campaignRepetitionCount &&
                  analytics.campaignRepetitionCount > 1 && (
                    <span className="text-sm bg-primary text-primary-foreground px-2 py-0.5 rounded-full">
                      #{analytics.campaignRepetitionCount}
                    </span>
                  )}
              </h1>
            </div>
            <span
              className={`text-sm px-3 py-1 rounded-full font-medium ${
                isActive
                  ? "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300"
                  : campaign?.status === "تمت"
                  ? "bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300"
                  : campaign?.status === "ملغي"
                  ? "bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {campaign?.status ?? "—"}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
            {analytics.date && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <IconCalendar size={15} className="shrink-0" />
                <span>{analytics.date}</span>
              </div>
            )}
            {analytics.executionLocation && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <IconBuilding size={15} className="shrink-0" />
                <span>{analytics.executionLocation}</span>
              </div>
            )}
            {campaign?.region && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <IconMapPin size={15} className="shrink-0" />
                <span>{campaign.region}</span>
              </div>
            )}
            {campaign?.city && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <IconMapPin size={15} className="shrink-0" />
                <span>{campaign.city}</span>
              </div>
            )}
          </div>
        </div>

        {/* ── Overview metric cards ────────────────────────────────────────── */}
        <div>
          <div className="flex items-center gap-3 mb-5">
            <div className="h-8 w-1 rounded-full bg-gradient-to-b from-primary to-primary/30 shrink-0" />
            <h2 className="text-lg font-bold tracking-tight">نظرة عامة</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <MetricCard title="إجمالي المرضى" value={totalPatients} sub="المرضى المسجلون في الحملة" icon={IconUsers} />
            <MetricCard
              title="العدد المتوقع"
              value={hasTarget ? expectedPatients! : "غير محدد"}
              sub={hasTarget ? "الهدف المحدد مسبقاً" : "لم يُحدد هدف"}
              icon={IconHeartbeat}
            />
            <MetricCard
              title="نسبة الاستكمال"
              value={completionPct !== null ? `${completionPct}%` : "—"}
              sub={hasTarget ? `${totalPatients} من ${expectedPatients}` : "لا يوجد هدف محدد"}
              icon={IconVaccine}
            />
            <MetricCard
              title="نسبة التسليم"
              value={`${deliveryPct}%`}
              sub={`${deliveredCount} من ${totalPatients} تلقوا العلاج`}
              icon={IconCircleCheck}
            />
          </div>

          {hasTarget && completionPct !== null && (
            <div className="mt-5 space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">تقدم الاستكمال</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">{completionPct}%</span>
              </div>
              <div className="w-full h-3 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600 transition-all duration-700"
                  style={{ width: `${completionPct}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* ── Disease statistics table ─────────────────────────────────────── */}
        {analytics.diseaseStatistics && analytics.diseaseStatistics.length > 0 && (
          <div>
            <div className="flex items-center gap-3 mb-5">
              <div className="h-8 w-1 rounded-full bg-gradient-to-b from-primary/60 to-primary/10 shrink-0" />
              <h2 className="text-lg font-bold tracking-tight">توزيع الحالات الصحية</h2>
            </div>

            <div className="rounded-xl border overflow-hidden">
              <Table dir="rtl">
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-2"><IconStethoscope size={16} />نوع الحالة</div>
                    </TableHead>
                    <TableHead className="text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-2"><IconUsers size={16} />عدد الحالات</div>
                    </TableHead>
                    <TableHead className="text-center whitespace-nowrap">النسبة</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {analytics.diseaseStatistics.map((record) => {
                    const pct = totalPatients > 0 ? Math.round((record.totalCases / totalPatients) * 100) : 0;
                    return (
                      <TableRow key={record.id}>
                        <TableCell className="text-center font-medium">
                          {diseaseArabic[record.diseaseType] || record.diseaseType}
                        </TableCell>
                        <TableCell className="text-center">
                          <span className={`font-bold text-lg ${record.diseaseType === "none" ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>
                            {record.totalCases}
                          </span>
                          {record.diseaseType === "pressure" && record.pressureAnalysis && (
                            <div className="flex flex-wrap gap-1.5 justify-center mt-1.5">
                              <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">جيد: {record.pressureAnalysis.good}</span>
                              <span className="inline-flex items-center rounded-full bg-orange-100 px-2 py-0.5 text-xs font-medium text-orange-800 dark:bg-orange-900/40 dark:text-orange-300">متوسط: {record.pressureAnalysis.medium}</span>
                              <span className="inline-flex items-center rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-800 dark:bg-red-900/40 dark:text-red-300">سيء: {record.pressureAnalysis.bad}</span>
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex items-center justify-center gap-2">
                            <div className="w-16 h-1.5 rounded-full bg-muted overflow-hidden">
                              <div className={`h-full rounded-full ${record.diseaseType === "none" ? "bg-emerald-500" : "bg-red-500"}`} style={{ width: `${pct}%` }} />
                            </div>
                            <span className="text-xs text-muted-foreground w-8">{pct}%</span>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </div>
        )}

        {/* ── Patients section ─────────────────────────────────────────────── */}
        <div>
          <Button
            variant="outline"
            className="w-full sm:w-auto flex items-center gap-2 font-semibold"
            onClick={() => setShowPatients((v) => !v)}
          >
            <IconUsers size={16} />
            {showPatients ? "إخفاء المرضى المسجلين" : "عرض المرضى المسجلين"}
            {showPatients ? <IconChevronUp size={16} /> : <IconChevronDown size={16} />}
            {patientList.length > 0 && (
              <span className="mr-1 text-xs bg-primary text-primary-foreground px-1.5 py-0.5 rounded-full">
                {patientList.length}
              </span>
            )}
          </Button>

          {showPatients && (() => {
            const filtered = patientList.filter((p) => {
              const obj = typeof p.patientId === "object" && p.patientId !== null ? p.patientId : null;
              const name = obj?.fullName ?? "";
              const phone = obj?.phoneNumber ?? "";
              const q = patientSearch.trim().toLowerCase();
              return !q || name.toLowerCase().includes(q) || phone.includes(q);
            });
            const totalPages = Math.max(1, Math.ceil(filtered.length / patientsPerPage));
            const safePage = Math.min(patientPage, totalPages);
            const pageSlice = filtered.slice((safePage - 1) * patientsPerPage, safePage * patientsPerPage);

            return (
              <div className="mt-5 rounded-xl border overflow-hidden">
                {patientList.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <IconUsers className="h-12 w-12 mx-auto mb-3 opacity-30" />
                    <p>لا يوجد مرضى مسجلون في هذه الحملة</p>
                  </div>
                ) : (
                  <>
                    {/* Search + rows selector + count bar */}
                    <div className="flex items-center justify-between gap-3 px-4 py-3 bg-muted/30 border-b flex-wrap" dir="rtl">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <div className="relative flex-1 max-w-xs">
                          <IconSearch size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                          <Input
                            dir="rtl"
                            placeholder="ابحث باسم المريض أو رقم الهاتف..."
                            value={patientSearch}
                            onChange={(e) => { setPatientSearch(e.target.value); setPatientPage(1); }}
                            className="pr-8 h-8 text-sm"
                          />
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-xs text-muted-foreground whitespace-nowrap">عدد الصفوف:</span>
                          <Select
                            value={patientsPerPage.toString()}
                            onValueChange={(v) => { setPatientsPerPage(Number(v)); setPatientPage(1); }}
                          >
                            <SelectTrigger className="h-8 w-[70px] text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {[5, 10, 20, 50, 100].map((n) => (
                                <SelectItem key={n} value={n.toString()} className="text-xs">{n}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {filtered.length} مريض — انقر على أي صف لعرض البيانات الكاملة
                      </span>
                    </div>

                    <Table dir="rtl">
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-center w-12">#</TableHead>
                          <TableHead className="text-center whitespace-nowrap">
                            <div className="flex items-center justify-center gap-2"><IconUser size={15} />اسم المريض</div>
                          </TableHead>
                          <TableHead className="text-center whitespace-nowrap">العمر</TableHead>
                          <TableHead className="text-center whitespace-nowrap">
                            <div className="flex items-center justify-center gap-2"><IconPhone size={15} />رقم الهاتف</div>
                          </TableHead>
                          <TableHead className="text-center whitespace-nowrap">الملاحظات</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {pageSlice.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                              لا توجد نتائج مطابقة للبحث
                            </TableCell>
                          </TableRow>
                        ) : (
                          pageSlice.map((patient, index) => {
                            const patientObj =
                              typeof patient.patientId === "object" && patient.patientId !== null
                                ? patient.patientId
                                : null;
                            const patientName = patientObj?.fullName || "—";
                            const phoneNumber = patientObj?.phoneNumber || "—";
                            const age = calcAge(patientObj?.birthDate);
                            const globalIndex = (safePage - 1) * patientsPerPage + index + 1;

                            return (
                              <TableRow
                                key={patient._id}
                                className={`cursor-pointer transition-colors hover:bg-primary/5 ${index % 2 === 0 ? "" : "bg-muted/30"}`}
                                onClick={() => openPatientSheet(patient)}
                              >
                                <TableCell className="text-center font-medium text-muted-foreground">
                                  {globalIndex}
                                </TableCell>
                                <TableCell className="text-center font-medium">
                                  {patientName}
                                </TableCell>
                                <TableCell className="text-center text-muted-foreground">
                                  {age !== null ? `${age} سنة` : "—"}
                                </TableCell>
                                <TableCell className="text-center text-muted-foreground" dir="ltr">
                                  {phoneNumber}
                                </TableCell>
                                <TableCell className="text-center text-sm max-w-[180px]">
                                  {patient.campaignNotes ? (
                                    <span className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 truncate max-w-full">
                                      <IconNotes size={12} className="shrink-0" />
                                      <span className="truncate">{patient.campaignNotes}</span>
                                    </span>
                                  ) : (
                                    <span className="text-muted-foreground">—</span>
                                  )}
                                </TableCell>
                              </TableRow>
                            );
                          })
                        )}
                      </TableBody>
                    </Table>

                    {/* Pagination footer */}
                    {totalPages > 1 && (
                      <div className="flex items-center justify-between px-4 py-3 border-t bg-muted/20" dir="rtl">
                        <span className="text-xs text-muted-foreground">
                          صفحة {safePage} من {totalPages}
                        </span>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="outline" size="icon"
                            className="h-7 w-7"
                            disabled={safePage === 1}
                            onClick={() => setPatientPage((p) => Math.max(1, p - 1))}
                          >
                            <IconChevronRight size={14} />
                          </Button>
                          {Array.from({ length: totalPages }, (_, i) => i + 1)
                            .filter((p) => p === 1 || p === totalPages || Math.abs(p - safePage) <= 1)
                            .reduce<(number | "…")[]>((acc, p, i, arr) => {
                              if (i > 0 && (p as number) - (arr[i - 1] as number) > 1) acc.push("…");
                              acc.push(p);
                              return acc;
                            }, [])
                            .map((item, i) =>
                              item === "…" ? (
                                <span key={`ellipsis-${i}`} className="px-1 text-muted-foreground text-xs">…</span>
                              ) : (
                                <Button
                                  key={item}
                                  variant={safePage === item ? "default" : "outline"}
                                  size="icon"
                                  className="h-7 w-7 text-xs"
                                  onClick={() => setPatientPage(item as number)}
                                >
                                  {item}
                                </Button>
                              )
                            )}
                          <Button
                            variant="outline" size="icon"
                            className="h-7 w-7"
                            disabled={safePage === totalPages}
                            onClick={() => setPatientPage((p) => Math.min(totalPages, p + 1))}
                          >
                            <IconChevronLeft size={14} />
                          </Button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })()}
        </div>

      </div>
    </>
  );
}
