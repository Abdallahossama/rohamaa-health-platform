"use client";

import { Suspense, useEffect, useState } from "react";
import { fetchPatientHistory, updatePatientNotes } from "@/api/patientCampaign";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { getPatientAgeAndName } from "@/api/patient";
import { completeSession } from "@/api/queueEntry";
import { useTranslation } from "react-i18next";
import { useDirection } from "@/hooks/useDirection";
import { t } from "i18next";

function PatientHistoryContent() {
  const { t } = useTranslation();
  const { dir, textAlign } = useDirection();
  const router = useRouter();
  const searchParams = useSearchParams();
  const patientId = searchParams.get("patientId")!;
  const campaignId = searchParams.get("campaignId")!;
  const [history, setHistory] = useState<any[]>([]);
  const [patientNotes, setPatientNotes] = useState("");
  const [campaignNotes, setCampaignNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [patientData, setPatientData] = useState({
    patientAge: 0,
    patientName: "",
  });
  const [noSpecificDiseaseComments, setNoSpecificDiseaseComments] = useState<
    any[]
  >([]);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        setError(null);
        const data = await fetchPatientHistory(patientId);
        const patientData = await getPatientAgeAndName(patientId);
        setPatientData(patientData);

        setHistory(data);
        // Filter comments without specific disease
        const commentsWithoutDisease = data
          .filter((h: any) => h.healthData?.noneComment)
          .map((h: any) => ({
            date: h.visitDate,
            comment: h.healthData?.noneComment,
          }))
          .sort(
            (a: { date: string }, b: { date: string }) =>
              new Date(a.date).getTime() - new Date(b.date).getTime()
          ); // oldest first
        setNoSpecificDiseaseComments(commentsWithoutDisease);

        // If current campaign, prefill notes
        const current = data.find((h: any) => h.campaignId === campaignId);
        if (current) {
          setPatientNotes(current.patientNotes || "");
          setCampaignNotes(current.campaignNotes || "");
        }
      } catch (error) {
        console.error("Error loading patient history:", error);
        setError(t("practitioner.patient_history.error_loading"));
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [patientId, campaignId]);

  const handleSave = async () => {
    try {
      // Update the notes
      await updatePatientNotes(campaignId, patientId, {
        patientNotes,
        campaignNotes,
      });

      // Mark session as complete
      const result = await completeSession(campaignId, patientId, {});

      // Navigate back to session page
      router.replace(`/dashboard/practitioner-campaigns/session/${campaignId}`);
    } catch (error: any) {
      console.error("[PatientHistory] Error:", error.message);
      setError(
        t("practitioner.patient_history.error_saving") + 
        (error.message ? `: ${error.message}` : "")
      );
    }
  };

  if (loading) {
    return (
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
    );
  }

  if (error) {
    return (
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
    );
  }

  // Prepare chart data sorted oldest -> newest
  const chartData = history
    .map((h) => {
      let systolic = null,
        diastolic = null;
      if (h.healthData?.vitals?.bloodPressure) {
        const [sys, dia] = h.healthData.vitals.bloodPressure
          .split("/")
          .map(Number);
        systolic = sys;
        diastolic = dia;
      }
      return {
        date: h.visitDate?.slice(0, 10),
        bmi: h.healthData?.measurements?.bmi,
        weight: h.healthData?.measurements?.weight,
        waist: h.healthData?.measurements?.waistCircumference,
        temperature: h.healthData?.vitals?.temperature,
        heartRate: h.healthData?.vitals?.heartRate,
        bloodSugar: h.healthData?.vitals?.bloodSugar,
        oxygenSaturation: h.healthData?.vitals?.oxygenSaturation,
        systolic,
        diastolic,
      };
    })
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  return (
    <div className="container mx-auto p-4" dir={dir}>
      <h2 className="text-2xl font-bold mb-4 text-center py-5">
        {t("practitioner.patient_history.title")}
      </h2>
      <h2
        className={`${textAlign} text-2xl font-bold mb-4 ${
          dir === "rtl" ? "pr-10" : "pl-10"
        }`}
      >
        {t("practitioner.patient_history.name")}: {patientData.patientName}
      </h2>
      <h2
        className={`${textAlign} text-2xl font-bold mb-4 ${
          dir === "rtl" ? "pr-10" : "pl-10"
        }`}
      >
        {t("practitioner.patient_history.age")}: {patientData.patientAge}
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* BMI */}
        <Card>
          <CardHeader className="flex justify-center items-center">
            <CardTitle className="w-full text-center">
              {t("practitioner.patient_history.bmi")}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex justify-center items-center">
            <LineChart width={400} height={200} data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="bmi"
                stroke="#8884d8"
                name={t("practitioner.patient_history.bmi")}
              />
            </LineChart>
          </CardContent>
        </Card>
        {/* Weight */}
        <Card>
          <CardHeader className="flex justify-center items-center">
            <CardTitle className="w-full text-center">
              {t("practitioner.patient_history.weight")}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex justify-center items-center">
            <LineChart width={400} height={200} data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="weight"
                stroke="#82ca9d"
                name={t("practitioner.patient_history.weight")}
              />
            </LineChart>
          </CardContent>
        </Card>
        {/* Waist Circumference */}
        <Card>
          <CardHeader className="flex justify-center items-center">
            <CardTitle className="w-full text-center">
              {t("practitioner.patient_history.waist")}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex justify-center items-center">
            <LineChart width={400} height={200} data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="waist"
                stroke="#ffb347"
                name={t("practitioner.patient_history.waist")}
              />
            </LineChart>
          </CardContent>
        </Card>
        {/* Temperature */}
        <Card>
          <CardHeader className="flex justify-center items-center">
            <CardTitle className="w-full text-center">
              {t("practitioner.patient_history.temperature")}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex justify-center items-center">
            <LineChart width={400} height={200} data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="temperature"
                stroke="#e57373"
                name={t("practitioner.patient_history.temperature")}
              />
            </LineChart>
          </CardContent>
        </Card>
        {/* Heart Rate */}
        <Card>
          <CardHeader className="flex justify-center items-center">
            <CardTitle className="w-full text-center">
              {t("practitioner.patient_history.heart_rate")}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex justify-center items-center">
            <LineChart width={400} height={200} data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="heartRate"
                stroke="#ba68c8"
                name={t("practitioner.patient_history.heart_rate")}
              />
            </LineChart>
          </CardContent>
        </Card>
        {/* Blood Sugar */}
        <Card>
          <CardHeader className="flex justify-center items-center">
            <CardTitle className="w-full text-center">
              {t("practitioner.patient_history.blood_sugar")}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex justify-center items-center">
            <LineChart width={400} height={200} data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="bloodSugar"
                stroke="#4dd0e1"
                name={t("practitioner.patient_history.blood_sugar")}
              />
            </LineChart>
          </CardContent>
        </Card>
        {/* Oxygen Saturation */}
        <Card>
          <CardHeader className="flex justify-center items-center">
            <CardTitle className="w-full text-center">
              {t("practitioner.patient_history.oxygen_saturation")}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex justify-center items-center">
            <LineChart width={400} height={200} data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis domain={[85, 100]} />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="oxygenSaturation"
                stroke="#81c784"
                name={t("practitioner.patient_history.oxygen_saturation")}
              />
            </LineChart>
          </CardContent>
        </Card>
        {/* Blood Pressure */}
        <Card>
          <CardHeader className="flex justify-center items-center">
            <CardTitle className="w-full text-center">
              {t("practitioner.patient_history.blood_pressure")}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex justify-center items-center">
            <LineChart width={400} height={200} data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="systolic"
                stroke="#1976d2"
                name={t("practitioner.patient_history.systolic")}
              />
              <Line
                type="monotone"
                dataKey="diastolic"
                stroke="#ff7043"
                name={t("practitioner.patient_history.diastolic")}
              />
            </LineChart>
          </CardContent>
        </Card>
      </div>
      {/* Previous comments without specific disease */}
      {noSpecificDiseaseComments.length > 0 && (
        <div className="mt-6 space-y-4">
          <h3 className={`text-xl font-bold ${textAlign}`}>
            {t("practitioner.patient_history.previous_comments")}
          </h3>
          {noSpecificDiseaseComments.map((c, idx) => (
            <Card key={idx} className="bg-gray-50">
              <CardHeader>
                <CardTitle className={textAlign}>
                  {new Date(c.date).toLocaleDateString(
                    dir === "rtl" ? "ar-EG" : "en-US",
                    {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    }
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className={textAlign}>{c.comment}</CardContent>
            </Card>
          ))}
        </div>
      )}
      {/* Recommendations */}
      <div className="space-y-2 mt-6">
        <label className={`block font-semibold ${textAlign}`}>
          {t("practitioner.patient_history.patient_notes")}
        </label>
        <Textarea
          value={patientNotes}
          onChange={(e) => setPatientNotes(e.target.value)}
          placeholder={t("practitioner.patient_history.add_notes_placeholder")}
          dir={dir}
          className={textAlign}
        />
      </div>
      <div className="space-y-2 mt-4">
        <label className={`block font-semibold ${textAlign}`}>
          {t("practitioner.patient_history.campaign_notes")}
        </label>
        <Textarea
          value={campaignNotes}
          onChange={(e) => setCampaignNotes(e.target.value)}
          placeholder={t("practitioner.patient_history.add_notes_placeholder")}
          dir={dir}
          className={textAlign}
        />
      </div>

      <div className="flex justify-end mt-6">
        <Button onClick={handleSave} className="font-bold px-8 py-2">
          {t("practitioner.patient_history.save_and_complete")}
        </Button>
      </div>
    </div>
  );
}

export default function PatientHistoryPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">{t("common.loading")}...</div>
        </div>
      }
    >
      <PatientHistoryContent />
    </Suspense>
  );
}
