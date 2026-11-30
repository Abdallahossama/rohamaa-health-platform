"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { useDirection } from "@/hooks/useDirection";
import { getPortalCampaignDetail } from "@/api/patientPortal";
import LanguageToggle from "@/components/LanguageToggle";
import {
  ArrowRight,
  ArrowLeft,
  CalendarDays,
  MapPin,
  Activity,
  Heart,
  Droplets,
  Thermometer,
  Wind,
  Ruler,
  Weight,
  Loader2,
  Stethoscope,
  ClipboardList,
  FileText,
  CheckCircle2,
  Clock,
} from "lucide-react";

interface CampaignRecord {
  _id: string;
  visitDate: string;
  deliveredStatus?: boolean;
  patientNotes?: string;
  campaignNotes?: string;
  healthData?: {
    conditions?: string[];
    noneComment?: string;
    healthClassification?: boolean;
    isFasting?: boolean;
    hasEatenRecently?: boolean;
    measurements?: {
      height?: number;
      weight?: number;
      bmi?: number;
      waistCircumference?: number;
    };
    vitals?: {
      bloodPressure?: string;
      bloodSugar?: number;
      heartRate?: number;
      temperature?: number;
      oxygenSaturation?: number;
    };
    evaluation?: string;
    recommendations?: string;
  };
}

interface CampaignInfo {
  _id: string;
  campaignName: string;
  date: string;
  executionLocation: string;
  city?: string;
  region?: string;
  campaignRepetitionCount?: number;
}

interface PatientInfo {
  fullName: string;
  phoneNumber: string;
  birthDate?: string;
  gender?: string;
}

function VitalCard({
  icon: Icon,
  label,
  value,
  unit,
  color,
}: {
  icon: any;
  label: string;
  value: string | number;
  unit?: string;
  color: string;
}) {
  const colorClasses: Record<string, string> = {
    red: "bg-red-50 text-red-700 border-red-100",
    blue: "bg-blue-50 text-blue-700 border-blue-100",
    purple: "bg-purple-50 text-purple-700 border-purple-100",
    orange: "bg-orange-50 text-orange-700 border-orange-100",
    green: "bg-green-50 text-green-700 border-green-100",
    teal: "bg-teal-50 text-teal-700 border-teal-100",
    cyan: "bg-cyan-50 text-cyan-700 border-cyan-100",
  };

  return (
    <div
      className={`rounded-xl border p-3.5 ${colorClasses[color] || colorClasses.teal}`}
    >
      <div className="flex items-center gap-2 mb-1.5">
        <Icon size={16} />
        <span className="text-xs font-medium opacity-80">{label}</span>
      </div>
      <p className="text-xl font-bold">
        {value}
        {unit && (
          <span className="text-xs font-normal mx-1">{unit}</span>
        )}
      </p>
    </div>
  );
}

export default function CampaignDetailPage() {
  const { t, i18n } = useTranslation();
  const { dir, isRTL } = useDirection();
  const router = useRouter();
  const { campaignId } = useParams();
  const [records, setRecords] = useState<CampaignRecord[]>([]);
  const [campaign, setCampaign] = useState<CampaignInfo | null>(null);
  const [patient, setPatient] = useState<PatientInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const BackArrow = isRTL ? ArrowRight : ArrowLeft;
  const dateLocale = i18n.language === "ar" ? "ar-SA" : "en-US";

  useEffect(() => {
    async function fetchDetail() {
      try {
        const res = await getPortalCampaignDetail(campaignId as string);
        setRecords(res.data.records || []);
        setCampaign(res.data.campaign || null);
        setPatient(res.data.patient || null);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    }
    if (campaignId) fetchDetail();
  }, [campaignId]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-teal-50 via-white to-cyan-50">
        <Loader2 size={36} className="animate-spin text-teal-600" />
      </div>
    );
  }

  if (error || !campaign) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-teal-50 via-white to-cyan-50 p-4">
        <div className="text-center">
          <p className="text-red-500 mb-4">
            {error || t("patient.portal.data_not_found")}
          </p>
          <button
            onClick={() => router.push("/patient/history")}
            className="text-teal-600 hover:underline"
          >
            {t("patient.portal.back_to_history")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-gradient-to-br from-teal-50 via-white to-cyan-50"
      dir={dir}
    >
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center gap-3">
          <button
            onClick={() => router.push("/patient/history")}
            className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <BackArrow size={20} className="text-gray-600" />
          </button>
          <div className="flex-1">
            <h1 className="font-bold text-gray-800 text-lg leading-tight">
              {campaign.campaignName}
            </h1>
            <div className="flex items-center gap-3 text-xs text-gray-400 mt-0.5">
              <span className="flex items-center gap-1">
                <CalendarDays size={12} />
                {campaign.date}
              </span>
              <span className="flex items-center gap-1">
                <MapPin size={12} />
                {campaign.executionLocation}
              </span>
            </div>
          </div>
          <LanguageToggle />
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 pb-20 space-y-6">
        {records.map((record, index) => {
          const vitals = record.healthData?.vitals;
          const measurements = record.healthData?.measurements;
          const conditions = record.healthData?.conditions;
          const visitDate = new Date(record.visitDate);

          return (
            <div
              key={record._id}
              className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden"
            >
              <div className="px-5 py-3 bg-gray-50 border-b border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Clock size={14} />
                  <span>
                    {records.length > 1
                      ? `${t("patient.portal.visit_number", { number: index + 1 })} — `
                      : ""}
                    {visitDate.toLocaleDateString(dateLocale, {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </span>
                </div>
                {record.deliveredStatus && (
                  <span className="flex items-center gap-1 text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                    <CheckCircle2 size={12} />
                    {t("patient.portal.delivered")}
                  </span>
                )}
              </div>

              <div className="p-5 space-y-5">
                {conditions && conditions.length > 0 && (
                  <div>
                    <h3 className="text-xs font-medium text-gray-400 mb-2 flex items-center gap-1.5">
                      <Stethoscope size={14} />
                      {t("patient.portal.conditions_title")}
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {conditions.map((condition) => (
                        <span
                          key={condition}
                          className="text-xs bg-amber-50 text-amber-700 border border-amber-100 px-3 py-1 rounded-full"
                        >
                          {t(`patient.portal.condition_${condition}`)}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {vitals &&
                  (vitals.bloodPressure ||
                    vitals.bloodSugar ||
                    vitals.heartRate ||
                    vitals.temperature ||
                    vitals.oxygenSaturation) && (
                    <div>
                      <h3 className="text-xs font-medium text-gray-400 mb-2 flex items-center gap-1.5">
                        <Activity size={14} />
                        {t("patient.portal.vitals_title")}
                      </h3>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {vitals.bloodPressure && (
                          <VitalCard
                            icon={Heart}
                            label={t("patient.portal.vital_bp")}
                            value={vitals.bloodPressure}
                            color="red"
                          />
                        )}
                        {vitals.bloodSugar && (
                          <VitalCard
                            icon={Droplets}
                            label={t("patient.portal.vital_sugar")}
                            value={vitals.bloodSugar}
                            unit="mg/dL"
                            color="purple"
                          />
                        )}
                        {vitals.heartRate && (
                          <VitalCard
                            icon={Activity}
                            label={t("patient.portal.vital_heart")}
                            value={vitals.heartRate}
                            unit="bpm"
                            color="red"
                          />
                        )}
                        {vitals.temperature && (
                          <VitalCard
                            icon={Thermometer}
                            label={t("patient.portal.vital_temp")}
                            value={vitals.temperature}
                            unit="°C"
                            color="orange"
                          />
                        )}
                        {vitals.oxygenSaturation && (
                          <VitalCard
                            icon={Wind}
                            label={t("patient.portal.vital_oxygen")}
                            value={vitals.oxygenSaturation}
                            unit="%"
                            color="blue"
                          />
                        )}
                      </div>
                    </div>
                  )}

                {measurements &&
                  (measurements.height ||
                    measurements.weight ||
                    measurements.bmi ||
                    measurements.waistCircumference) && (
                    <div>
                      <h3 className="text-xs font-medium text-gray-400 mb-2 flex items-center gap-1.5">
                        <Ruler size={14} />
                        {t("patient.portal.measurements_title")}
                      </h3>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {measurements.height && (
                          <VitalCard
                            icon={Ruler}
                            label={t("patient.portal.measure_height")}
                            value={measurements.height}
                            unit={isRTL ? "سم" : "cm"}
                            color="teal"
                          />
                        )}
                        {measurements.weight && (
                          <VitalCard
                            icon={Weight}
                            label={t("patient.portal.measure_weight")}
                            value={measurements.weight}
                            unit={isRTL ? "كغ" : "kg"}
                            color="green"
                          />
                        )}
                        {measurements.bmi && (
                          <VitalCard
                            icon={Activity}
                            label={t("patient.portal.measure_bmi")}
                            value={measurements.bmi.toFixed(1)}
                            color="blue"
                          />
                        )}
                        {measurements.waistCircumference && (
                          <VitalCard
                            icon={Ruler}
                            label={t("patient.portal.measure_waist")}
                            value={measurements.waistCircumference}
                            unit={isRTL ? "سم" : "cm"}
                            color="cyan"
                          />
                        )}
                      </div>
                    </div>
                  )}

                {record.healthData?.evaluation && (
                  <div>
                    <h3 className="text-xs font-medium text-gray-400 mb-2 flex items-center gap-1.5">
                      <ClipboardList size={14} />
                      {t("patient.portal.evaluation_title")}
                    </h3>
                    <p className="text-sm text-gray-700 bg-gray-50 rounded-xl p-3">
                      {record.healthData.evaluation}
                    </p>
                  </div>
                )}

                {record.healthData?.recommendations && (
                  <div>
                    <h3 className="text-xs font-medium text-gray-400 mb-2 flex items-center gap-1.5">
                      <FileText size={14} />
                      {t("patient.portal.recommendations_title")}
                    </h3>
                    <p className="text-sm text-gray-700 bg-teal-50 rounded-xl p-3">
                      {record.healthData.recommendations}
                    </p>
                  </div>
                )}

                {record.patientNotes && (
                  <div>
                    <h3 className="text-xs font-medium text-gray-400 mb-2 flex items-center gap-1.5">
                      <FileText size={14} />
                      {t("patient.portal.patient_notes_title")}
                    </h3>
                    <p className="text-sm text-gray-700 bg-blue-50 rounded-xl p-3">
                      {record.patientNotes}
                    </p>
                  </div>
                )}

                {(record.healthData?.isFasting !== undefined ||
                  record.healthData?.hasEatenRecently !== undefined) && (
                  <div className="flex gap-3 text-xs text-gray-500">
                    {record.healthData?.isFasting !== undefined && (
                      <span className="bg-gray-50 px-3 py-1 rounded-full">
                        {record.healthData.isFasting
                          ? t("patient.portal.fasting")
                          : t("patient.portal.not_fasting")}
                      </span>
                    )}
                    {record.healthData?.hasEatenRecently !== undefined && (
                      <span className="bg-gray-50 px-3 py-1 rounded-full">
                        {record.healthData.hasEatenRecently
                          ? t("patient.portal.ate_recently")
                          : t("patient.portal.did_not_eat")}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </main>
    </div>
  );
}
