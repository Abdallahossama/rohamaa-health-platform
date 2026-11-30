"use client";

import { Suspense } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { IconAlertTriangle } from "@tabler/icons-react";
import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  createPatientCampaign,
  savePatientCampaignDraft,
  fetchPatientHistory,
} from "@/api/patientCampaign";
import { holdPatient } from "@/api/queueEntry";
import { getPatientAgeAndName } from "@/api/patient";
import { useTranslation } from "react-i18next";

function BMISessionContent() {
  const { t, i18n } = useTranslation();
  const searchParams = useSearchParams();
  const router = useRouter();
  const patientId = searchParams.get("patientId");
  const campaignId = searchParams.get("campaignId");
  
  // Direction support
  const isArabic = i18n.language === "ar";
  const dir = isArabic ? "rtl" : "ltr";
  const textAlign = isArabic ? "text-right" : "text-left";

  const chronicConditions = [
    { id: "pressure", label: t("practitioner.patient_data.pressure") },
    { id: "diabetes", label: t("practitioner.patient_data.diabetes") },
    { id: "obesity", label: t("practitioner.patient_data.obesity") },
    { id: "anemia", label: t("practitioner.patient_data.anemia") },
    { id: "asthma", label: t("practitioner.patient_data.asthma") },
    { id: "other", label: t("practitioner.patient_data.other") },
    { id: "none", label: t("practitioner.patient_data.none") },
  ];

  const [selectedConditions, setSelectedConditions] = React.useState<string[]>([]);
  const [noneComment, setNoneComment] = React.useState("");
  const [measurements, setMeasurements] = React.useState({
    height: "",
    weight: "",
    waistCircumference: "",
  });
  const [vitals, setVitals] = React.useState({
    temperature: "",
    heartRate: "",
    bloodSugar: "",
    bloodPressure: "",
    oxygenSaturation: "",
  });
  const [healthClassification, setHealthClassification] = React.useState("");
  const [isFasting, setIsFasting] = React.useState("");
  const [hasEatenRecently, setHasEatenRecently] = React.useState("");
  const [evaluation, setEvaluation] = React.useState("");
  const [recommendations, setRecommendations] = React.useState("");
  const [generalError, setGeneralError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [holding, setHolding] = React.useState(false);
  const [patientHeader, setPatientHeader] = React.useState<{
    patientAge: number;
    patientName: string;
  } | null>(null);

  const refs = {
    height: React.useRef<HTMLInputElement>(null),
    weight: React.useRef<HTMLInputElement>(null),
    waistCircumference: React.useRef<HTMLInputElement>(null),
    temperature: React.useRef<HTMLInputElement>(null),
    heartRate: React.useRef<HTMLInputElement>(null),
    bloodSugar: React.useRef<HTMLInputElement>(null),
    bloodPressure: React.useRef<HTMLInputElement>(null),
    oxygenSaturation: React.useRef<HTMLInputElement>(null),
    noneComment: React.useRef<HTMLInputElement>(null),
  };

  if (!patientId || !campaignId) {
    return (
      <div className="text-red-500 text-center mt-10">
        {t("practitioner.patient_data.missing_patient_id")}
      </div>
    );
  }

  const calculateBMI = () => {
    const height = parseFloat(measurements.height);
    const weight = parseFloat(measurements.weight);
    if (height && weight) {
      const heightInMeters = height / 100;
      return (weight / (heightInMeters * heightInMeters)).toFixed(2);
    }
    return "";
  };

  const hasCriticalIndicators = () => false;

  // Prefill form from any existing healthData (draft or completed)
  React.useEffect(() => {
    async function loadDraft() {
      try {
        // Load existing health data (draft or completed)
        const history = await fetchPatientHistory(patientId);
        if (!Array.isArray(history) || history.length === 0) return;

        const current = history.find((h: any) => {
          const cid = (h.campaignId && (h.campaignId._id || h.campaignId)) || "";
          return String(cid) === String(campaignId);
        });

        if (!current || !current.healthData) return;
        const hd = current.healthData;

        if (Array.isArray(hd.conditions)) {
          setSelectedConditions(hd.conditions as string[]);
        }
        if (typeof hd.noneComment === "string") {
          setNoneComment(hd.noneComment);
        }

        if (hd.measurements) {
          setMeasurements({
            height:
              hd.measurements.height !== undefined
                ? String(hd.measurements.height)
                : "",
            weight:
              hd.measurements.weight !== undefined
                ? String(hd.measurements.weight)
                : "",
            waistCircumference:
              hd.measurements.waistCircumference !== undefined
                ? String(hd.measurements.waistCircumference)
                : "",
          });
        }

        if (hd.vitals) {
          setVitals({
            temperature:
              hd.vitals.temperature !== undefined
                ? String(hd.vitals.temperature)
                : "",
            heartRate:
              hd.vitals.heartRate !== undefined
                ? String(hd.vitals.heartRate)
                : "",
            bloodSugar:
              hd.vitals.bloodSugar !== undefined
                ? String(hd.vitals.bloodSugar)
                : "",
            bloodPressure: hd.vitals.bloodPressure || "",
            oxygenSaturation:
              hd.vitals.oxygenSaturation !== undefined
                ? String(hd.vitals.oxygenSaturation)
                : "",
          });
        }

        const hcVal = (hd as any).healthClassification;
        if (typeof hcVal === "string") {
          setHealthClassification(hcVal);
        } else if (typeof hcVal === "boolean") {
          setHealthClassification(hcVal ? "yes" : "no");
        }

        const fastingVal = (hd as any).isFasting;
        if (typeof fastingVal === "string") {
          setIsFasting(fastingVal);
        } else if (typeof fastingVal === "boolean") {
          setIsFasting(fastingVal ? "yes" : "no");
        }

        const eatenVal = (hd as any).hasEatenRecently;
        if (typeof eatenVal === "string") {
          setHasEatenRecently(eatenVal);
        } else if (typeof eatenVal === "boolean") {
          setHasEatenRecently(eatenVal ? "yes" : "no");
        }

        if (typeof hd.evaluation === "string") {
          setEvaluation(hd.evaluation);
        }
        if (typeof hd.recommendations === "string") {
          setRecommendations(hd.recommendations);
        }
      } catch (err) {
        console.error("Error loading existing health data:", err);
      }
    }

    loadDraft();
  }, [patientId, campaignId]);

  // Load patient header (name & age)
  React.useEffect(() => {
    async function loadPatientHeader() {
      try {
        const data = await getPatientAgeAndName(patientId);
        setPatientHeader({
          patientAge: data.patientAge,
          patientName: data.patientName,
        });
      } catch (err) {
        console.error("Error loading patient header:", err);
      }
    }
    loadPatientHeader();
  }, [patientId]);

  const handleHold = async () => {
    try {
      setGeneralError(null);
      setHolding(true);
      // Build partial healthData with only filled fields
      const draft: any = {};

      if (selectedConditions.length > 0) {
        draft.conditions = selectedConditions;
      }
      if (selectedConditions.includes("other") && noneComment.trim()) {
        draft.noneComment = noneComment;
      }
      if (healthClassification) {
        draft.healthClassification = healthClassification;
      }
      if (isFasting) {
        draft.isFasting = isFasting;
      }
      if (hasEatenRecently) {
        draft.hasEatenRecently = hasEatenRecently;
      }

      const measurementsDraft: any = {};
      if (measurements.height) {
        measurementsDraft.height = parseFloat(measurements.height);
      }
      if (measurements.weight) {
        measurementsDraft.weight = parseFloat(measurements.weight);
      }
      if (measurements.waistCircumference) {
        measurementsDraft.waistCircumference = parseFloat(
          measurements.waistCircumference
        );
      }
      const bmiVal = calculateBMI();
      if (bmiVal) {
        measurementsDraft.bmi = parseFloat(bmiVal);
      }
      if (Object.keys(measurementsDraft).length > 0) {
        draft.measurements = measurementsDraft;
      }

      const vitalsDraft: any = {};
      if (vitals.temperature) {
        vitalsDraft.temperature = parseFloat(vitals.temperature);
      }
      if (vitals.heartRate) {
        vitalsDraft.heartRate = parseFloat(vitals.heartRate);
      }
      if (vitals.bloodSugar) {
        vitalsDraft.bloodSugar = parseFloat(vitals.bloodSugar);
      }
      if (vitals.bloodPressure) {
        vitalsDraft.bloodPressure = vitals.bloodPressure;
      }
      if (vitals.oxygenSaturation) {
        vitalsDraft.oxygenSaturation = parseFloat(vitals.oxygenSaturation);
      }
      if (Object.keys(vitalsDraft).length > 0) {
        draft.vitals = vitalsDraft;
      }

      if (evaluation) {
        draft.evaluation = evaluation;
      }
      if (recommendations.trim()) {
        draft.recommendations = recommendations.trim();
      }

      // Save draft only if there is something to save
      if (Object.keys(draft).length > 0) {
        await savePatientCampaignDraft({
          patientId,
          campaignId,
          healthData: draft,
        });
      }

      // Put patient on hold in the queue
      await holdPatient(campaignId, patientId);
      router.push(
        `/dashboard/practitioner-campaigns/session/${campaignId}`
      );
    } catch (err: unknown) {
      setGeneralError(
        err instanceof Error
          ? err.message
          : t("practitioner.patient_data.hold_error")
      );
    } finally {
      setHolding(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneralError(null);
    const errors: Record<string, string> = {};

    // Validation
    if (selectedConditions.length === 0) errors.conditions = t("practitioner.patient_data.error_select_condition");
    if (selectedConditions.includes("other") && !noneComment.trim()) errors.noneComment = t("practitioner.patient_data.error_comment_required");
    if (!healthClassification) errors.healthClassification = t("practitioner.patient_data.error_classification_required");
    if (!isFasting) errors.isFasting = t("practitioner.patient_data.error_fasting_required");
    if (!hasEatenRecently) errors.hasEatenRecently = t("practitioner.patient_data.error_eaten_required");
    if (!measurements.height) errors.height = t("practitioner.patient_data.error_height_required");
    if (!measurements.weight) errors.weight = t("practitioner.patient_data.error_weight_required");
    if (!measurements.waistCircumference) errors.waistCircumference = t("practitioner.patient_data.error_waist_required");
    if (!vitals.temperature) errors.temperature = t("practitioner.patient_data.error_temperature_required");
    if (!vitals.heartRate) errors.heartRate = t("practitioner.patient_data.error_heart_rate_required");
    if (!vitals.bloodSugar) errors.bloodSugar = t("practitioner.patient_data.error_blood_sugar_required");
    if (!vitals.bloodPressure) errors.bloodPressure = t("practitioner.patient_data.error_blood_pressure_required");
    if (!vitals.oxygenSaturation) errors.oxygenSaturation = t("practitioner.patient_data.error_oxygen_required");
    if (!evaluation) errors.evaluation = t("practitioner.patient_data.error_evaluation_required");

    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      setGeneralError(t("practitioner.patient_data.fill_empty_fields"));
      const firstErrorKey = Object.keys(errors)[0];
      if (refs[firstErrorKey as keyof typeof refs]?.current) {
        refs[firstErrorKey as keyof typeof refs].current?.focus();
      }
      return;
    }

    const formData = {
      conditions: selectedConditions,
      noneComment: selectedConditions.includes("other") ? noneComment : "",
      healthClassification,
      isFasting,
      hasEatenRecently,
      measurements: {
        height: parseFloat(measurements.height),
        weight: parseFloat(measurements.weight),
        waistCircumference: parseFloat(measurements.waistCircumference),
        bmi: parseFloat(calculateBMI() || "0"),
      },
      vitals: {
        temperature: parseFloat(vitals.temperature),
        heartRate: parseFloat(vitals.heartRate),
        bloodSugar: parseFloat(vitals.bloodSugar),
        bloodPressure: vitals.bloodPressure,
        oxygenSaturation: parseFloat(vitals.oxygenSaturation),
      },
      evaluation,
      recommendations,
    };

    try {
      await createPatientCampaign({ patientId, campaignId, healthData: formData });
      router.push(
        `/dashboard/practitioner-campaigns/session/patient-history?patientId=${patientId}&campaignId=${campaignId}`
      );
    } catch (err: unknown) {
      setGeneralError(err instanceof Error ? err.message : t("practitioner.patient_data.save_error"));
    }
  };

  return (
    <div className="container mx-auto p-4" dir={dir}>
      <h2
        className={`text-2xl font-bold mb-2 text-center py-4 ${textAlign}`}
      >
        {t("practitioner.patient_data.title")}
      </h2>

      {patientHeader && (
        <>
          <h2
            className={`${textAlign} text-xl font-bold mb-2 ${
              dir === "rtl" ? "pr-10" : "pl-10"
            }`}
          >
            {t("practitioner.patient_history.name")}:{" "}
            {patientHeader.patientName}
          </h2>
          <h2
            className={`${textAlign} text-xl font-bold mb-6 ${
              dir === "rtl" ? "pr-10" : "pl-10"
            }`}
          >
            {t("practitioner.patient_history.age")}:{" "}
            {patientHeader.patientAge}
          </h2>
        </>
      )}

      {generalError && <div className={`text-red-500 font-bold text-center mb-4 ${textAlign}`}>{generalError}</div>}
      <form onSubmit={handleSubmit} className="space-y-6" dir={dir}>

        {/* Chronic Conditions */}
        <div className="space-y-4">
          <Label className={`text-lg font-semibold ${textAlign}`}>{t("practitioner.patient_data.chronic_conditions")}</Label>
          <div className="grid grid-cols-2 gap-4">
            {chronicConditions.map((condition) => (
              <div key={condition.id} className="flex items-center space-x-2">
                <Checkbox
                  id={condition.id}
                  checked={selectedConditions.includes(condition.id)}
                  onCheckedChange={(checked) => {
                    if (checked) {
                      setSelectedConditions([...selectedConditions, condition.id]);
                    } else {
                      setSelectedConditions(selectedConditions.filter((id) => id !== condition.id));
                      if (condition.id === "other") setNoneComment("");
                    }
                  }}
                />
                <Label htmlFor={condition.id}>{condition.label}</Label>
              </div>
            ))}
          </div>
          {fieldErrors.conditions && <div className={`text-red-500 text-sm ${textAlign}`}>{fieldErrors.conditions}</div>}

          {/* Other condition comment input */}
          {selectedConditions.includes("other") && (
            <div className="mt-2 space-y-1">
              <Label htmlFor="noneComment" className={textAlign}>{t("practitioner.patient_data.add_comment")}</Label>
              <Input
                id="noneComment"
                ref={refs.noneComment}
                type="text"
                value={noneComment}
                onChange={(e) => setNoneComment(e.target.value)}
                placeholder={t("practitioner.patient_data.comment_placeholder")}
                dir={dir}
              />
              {fieldErrors.noneComment && <div className={`text-red-500 text-sm ${textAlign}`}>{fieldErrors.noneComment}</div>}
            </div>
          )}
        </div>

        {/* Health Classification */}
        <div className="space-y-4">
          <div className="space-y-2">
            <Label className={textAlign}>{t("practitioner.patient_data.health_classification_question")}</Label>
            <RadioGroup value={healthClassification} onValueChange={setHealthClassification}>
              <div className="flex justify-start my-3 items-center space-x-4">
                <RadioGroupItem value="yes" id="classification-yes" />
                <Label htmlFor="classification-yes">{t("practitioner.patient_data.yes")}</Label>
                <RadioGroupItem value="no" id="classification-no" />
                <Label htmlFor="classification-no">{t("practitioner.patient_data.no")}</Label>
              </div>
            </RadioGroup>
            {fieldErrors.healthClassification && <div className={`text-red-500 text-sm ${textAlign}`}>{fieldErrors.healthClassification}</div>}
          </div>

          <div className="space-y-2">
            <Label className={textAlign}>{t("practitioner.patient_data.fasting_question")}</Label>
            <RadioGroup value={isFasting} onValueChange={setIsFasting}>
              <div className="flex justify-start my-3 items-center space-x-4">
                <RadioGroupItem value="yes" id="fasting-yes" />
                <Label htmlFor="fasting-yes">{t("practitioner.patient_data.yes")}</Label>
                <RadioGroupItem value="no" id="fasting-no" />
                <Label htmlFor="fasting-no">{t("practitioner.patient_data.no")}</Label>
              </div>
            </RadioGroup>
            {fieldErrors.isFasting && <div className={`text-red-500 text-sm ${textAlign}`}>{fieldErrors.isFasting}</div>}
          </div>

          <div className="space-y-2">
            <Label className={textAlign}>{t("practitioner.patient_data.eaten_recently_question")}</Label>
            <RadioGroup value={hasEatenRecently} onValueChange={setHasEatenRecently}>
              <div className="flex justify-start my-3 items-center space-x-4">
                <RadioGroupItem value="yes" id="eaten-yes" />
                <Label htmlFor="eaten-yes">{t("practitioner.patient_data.yes")}</Label>
                <RadioGroupItem value="no" id="eaten-no" />
                <Label htmlFor="eaten-no">{t("practitioner.patient_data.no")}</Label>
              </div>
            </RadioGroup>
            {fieldErrors.hasEatenRecently && <div className={`text-red-500 text-sm ${textAlign}`}>{fieldErrors.hasEatenRecently}</div>}
          </div>
        </div>

        {/* Measurements */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label className={textAlign}>{t("practitioner.patient_data.height")}</Label>
            <Input
              ref={refs.height}
              type="number"
              placeholder="170"
              value={measurements.height}
              onChange={(e) => setMeasurements({ ...measurements, height: e.target.value })}
              dir={dir}
            />
            {fieldErrors.height && <div className={`text-red-500 text-sm ${textAlign}`}>{fieldErrors.height}</div>}
          </div>
          <div className="space-y-2">
            <Label className={textAlign}>{t("practitioner.patient_data.weight")}</Label>
            <Input
              ref={refs.weight}
              type="number"
              placeholder="70"
              value={measurements.weight}
              onChange={(e) => setMeasurements({ ...measurements, weight: e.target.value })}
              dir={dir}
            />
            {fieldErrors.weight && <div className={`text-red-500 text-sm ${textAlign}`}>{fieldErrors.weight}</div>}
          </div>
          <div className="space-y-2">
            <Label className={textAlign}>{t("practitioner.patient_data.waist")}</Label>
            <Input
              ref={refs.waistCircumference}
              type="number"
              placeholder="80"
              value={measurements.waistCircumference}
              onChange={(e) => setMeasurements({ ...measurements, waistCircumference: e.target.value })}
              dir={dir}
            />
            {fieldErrors.waistCircumference && <div className={`text-red-500 text-sm ${textAlign}`}>{fieldErrors.waistCircumference}</div>}
          </div>
          <div className="space-y-2">
            <Label className={textAlign}>{t("practitioner.patient_data.bmi")}</Label>
            <Input value={calculateBMI()} disabled dir={dir} />
          </div>
        </div>

        {/* Vitals */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label className={textAlign}>{t("practitioner.patient_data.temperature")}</Label>
            <Input
              ref={refs.temperature}
              type="number"
              placeholder="37"
              value={vitals.temperature}
              onChange={(e) => setVitals({ ...vitals, temperature: e.target.value })}
              dir={dir}
            />
            {fieldErrors.temperature && <div className={`text-red-500 text-sm ${textAlign}`}>{fieldErrors.temperature}</div>}
          </div>
          <div className="space-y-2">
            <Label className={textAlign}>{t("practitioner.patient_data.heart_rate")}</Label>
            <Input
              ref={refs.heartRate}
              type="number"
              placeholder="80"
              value={vitals.heartRate}
              onChange={(e) => setVitals({ ...vitals, heartRate: e.target.value })}
              dir={dir}
            />
            {fieldErrors.heartRate && <div className={`text-red-500 text-sm ${textAlign}`}>{fieldErrors.heartRate}</div>}
          </div>
          <div className="space-y-2">
            <Label className={textAlign}>{t("practitioner.patient_data.blood_sugar")}</Label>
            <Input
              ref={refs.bloodSugar}
              type="number"
              placeholder="100"
              value={vitals.bloodSugar}
              onChange={(e) => setVitals({ ...vitals, bloodSugar: e.target.value })}
              dir={dir}
            />
            {fieldErrors.bloodSugar && <div className={`text-red-500 text-sm ${textAlign}`}>{fieldErrors.bloodSugar}</div>}
          </div>
          <div className="space-y-2">
            <Label className={textAlign}>{t("practitioner.patient_data.blood_pressure")}</Label>
            <Input
              ref={refs.bloodPressure}
              placeholder="120/80"
              value={vitals.bloodPressure}
              onChange={(e) => setVitals({ ...vitals, bloodPressure: e.target.value })}
              dir={dir}
            />
            {fieldErrors.bloodPressure && <div className={`text-red-500 text-sm ${textAlign}`}>{fieldErrors.bloodPressure}</div>}
          </div>
          <div className="space-y-2">
            <Label className={textAlign}>{t("practitioner.patient_data.oxygen_saturation")}</Label>
            <Input
              ref={refs.oxygenSaturation}
              type="number"
              placeholder="98"
              min="0"
              max="100"
              value={vitals.oxygenSaturation}
              onChange={(e) => setVitals({ ...vitals, oxygenSaturation: e.target.value })}
              dir={dir}
            />
            {fieldErrors.oxygenSaturation && <div className={`text-red-500 text-sm ${textAlign}`}>{fieldErrors.oxygenSaturation}</div>}
          </div>
        </div>

        {/* Evaluation */}
        <div className="space-y-2">
          <Label className={textAlign}>{t("practitioner.patient_data.practitioner_evaluation")}</Label>
          <RadioGroup value={evaluation} onValueChange={setEvaluation}>
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="healthy" id="eval-healthy" />
                <Label htmlFor="eval-healthy">{t("practitioner.patient_data.healthy")}</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="needs-prevention" id="eval-prevention" />
                <Label htmlFor="eval-prevention">{t("practitioner.patient_data.needs_prevention")}</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="needs-specialist" id="eval-specialist" />
                <Label htmlFor="eval-specialist">{t("practitioner.patient_data.needs_specialist")}</Label>
              </div>
            </div>
          </RadioGroup>
          {fieldErrors.evaluation && <div className={`text-red-500 text-sm ${textAlign}`}>{fieldErrors.evaluation}</div>}
        </div>

        {hasCriticalIndicators() && (
          <Alert className="bg-yellow-50">
            <IconAlertTriangle className="h-4 w-4" />
            <AlertDescription className={textAlign}>
              {t("practitioner.patient_data.critical_alert")}
            </AlertDescription>
          </Alert>
        )}

        {/* Submit / Hold Buttons */}
        <div className="flex flex-col sm:flex-row justify-center gap-3">
          <Button
            type="submit"
            className="w-full sm:w-auto font-semibold"
          >
            {t("practitioner.patient_data.save_and_complete")}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="w-full sm:w-auto font-semibold"
            onClick={handleHold}
            disabled={holding}
          >
            {holding
              ? t("practitioner.patient_data.hold_in_progress")
              : t("practitioner.patient_data.hold_button")}
          </Button>
        </div>
      </form>
    </div>
  );
}

export default function BMISessionPage() {
  const { t } = useTranslation();
  
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">{t("common.loading")}...</div>
      </div>
    }>
      <BMISessionContent />
    </Suspense>
  );
}
