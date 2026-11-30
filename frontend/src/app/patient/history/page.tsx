"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { useDirection } from "@/hooks/useDirection";
import { getPortalHistory, portalLogout } from "@/api/patientPortal";
import LanguageToggle from "@/components/LanguageToggle";
import {
  CalendarDays,
  MapPin,
  Activity,
  Droplets,
  Heart,
  Thermometer,
  LogOut,
  Loader2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface HistoryRecord {
  _id: string;
  campaignId: {
    _id: string;
    campaignName: string;
    date: string;
    executionLocation: string;
    city?: string;
    region?: string;
  } | null;
  visitDate: string;
  healthData?: {
    conditions?: string[];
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
  patientNotes?: string;
  deliveredStatus?: boolean;
}

interface PatientInfo {
  fullName: string;
  phoneNumber: string;
}

export default function PatientHistoryPage() {
  const { t } = useTranslation();
  const { dir, isRTL } = useDirection();
  const router = useRouter();
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [patient, setPatient] = useState<PatientInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const Chevron = isRTL ? ChevronLeft : ChevronRight;

  useEffect(() => {
    async function fetchHistory() {
      try {
        const res = await getPortalHistory();
        setHistory(res.data.history || []);
        setPatient(res.data.patient || null);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    }
    fetchHistory();
  }, []);

  const handleLogout = async () => {
    await portalLogout();
    router.push("/patient");
  };

  const campaignMap = new Map<
    string,
    { campaign: HistoryRecord["campaignId"]; records: HistoryRecord[] }
  >();
  history.forEach((record) => {
    if (!record.campaignId) return;
    const key = record.campaignId._id;
    if (!campaignMap.has(key)) {
      campaignMap.set(key, { campaign: record.campaignId, records: [] });
    }
    campaignMap.get(key)!.records.push(record);
  });
  const campaigns = Array.from(campaignMap.values());

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-teal-50 via-white to-cyan-50">
        <Loader2 size={36} className="animate-spin text-teal-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-teal-50 via-white to-cyan-50 p-4">
        <div className="text-center">
          <p className="text-red-500 mb-4">{error}</p>
          <button
            onClick={() => router.push("/patient")}
            className="text-teal-600 hover:underline"
          >
            {t("patient.portal.back_to_login")}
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
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/logo.png" width={40} alt="Rohamaa" />
            <div>
              <h1 className="font-bold text-gray-800 text-lg leading-tight">
                {patient?.fullName || t("patient.portal.title")}
              </h1>
              <p className="text-xs text-gray-400">
                {t("patient.portal.visit_history")}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <LanguageToggle />
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-red-500 transition-colors"
            >
              <LogOut size={16} />
              {t("patient.portal.logout")}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 pb-20">
        {campaigns.length === 0 ? (
          <div className="text-center py-20">
            <Activity size={48} className="mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500 text-lg">
              {t("patient.portal.no_visits")}
            </p>
            <p className="text-gray-400 text-sm mt-1">
              {t("patient.portal.no_visits_subtitle")}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {campaigns.map(({ campaign, records }) => {
              if (!campaign) return null;
              const latestRecord = records[0];
              const vitals = latestRecord?.healthData?.vitals;
              const measurements = latestRecord?.healthData?.measurements;
              const conditions = latestRecord?.healthData?.conditions?.filter(
                (c) => c !== "none"
              );

              return (
                <button
                  key={campaign._id}
                  onClick={() =>
                    router.push(`/patient/history/${campaign._id}`)
                  }
                  className={`w-full bg-white rounded-2xl shadow-sm border border-gray-100 hover:shadow-md hover:border-teal-200 transition-all p-5 group ${isRTL ? "text-right" : "text-left"}`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h2 className="font-bold text-gray-800 text-base group-hover:text-teal-700 transition-colors">
                        {campaign.campaignName}
                      </h2>
                      <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-gray-400">
                        <span className="flex items-center gap-1">
                          <CalendarDays size={13} />
                          {campaign.date}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin size={13} />
                          {campaign.executionLocation}
                        </span>
                      </div>
                    </div>
                    <Chevron
                      size={20}
                      className="text-gray-300 group-hover:text-teal-500 transition-colors mt-1"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2 mt-3">
                    {measurements?.bmi && (
                      <span className="inline-flex items-center gap-1 text-xs bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full">
                        <Activity size={12} />
                        BMI: {measurements.bmi.toFixed(1)}
                      </span>
                    )}
                    {vitals?.bloodPressure && (
                      <span className="inline-flex items-center gap-1 text-xs bg-red-50 text-red-700 px-2.5 py-1 rounded-full">
                        <Heart size={12} />
                        {vitals.bloodPressure}
                      </span>
                    )}
                    {vitals?.bloodSugar && (
                      <span className="inline-flex items-center gap-1 text-xs bg-purple-50 text-purple-700 px-2.5 py-1 rounded-full">
                        <Droplets size={12} />
                        {t("patient.portal.sugar")}: {vitals.bloodSugar}
                      </span>
                    )}
                    {vitals?.temperature && (
                      <span className="inline-flex items-center gap-1 text-xs bg-orange-50 text-orange-700 px-2.5 py-1 rounded-full">
                        <Thermometer size={12} />
                        {vitals.temperature}°
                      </span>
                    )}
                    {conditions && conditions.length > 0 && (
                      <span className="inline-flex items-center gap-1 text-xs bg-yellow-50 text-yellow-700 px-2.5 py-1 rounded-full">
                        {conditions
                          .map((c) =>
                            t(`patient.portal.condition_${c}`)
                          )
                          .join(isRTL ? "، " : ", ")}
                      </span>
                    )}
                  </div>

                  {records.length > 1 && (
                    <p className="text-xs text-gray-400 mt-3">
                      {t("patient.portal.visits_count", {
                        count: records.length,
                      })}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
