"use client";
import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/site-header";
import { IconArrowLeft } from "@tabler/icons-react";
import React from "react";
import { toast } from "sonner";
import Link from "next/link";
import ImageUploader from "@/components/ImageUploader";
import { sanitizeInput, isValidObjectId } from "@/lib/utils";
import { exportToExcel } from "@/lib/excel-utils";
import {
  fetchEndReportByCampaignId,
  updateEndReport,
  fetchEndReportImages,
} from "@/api/endReports";

interface IEndReport {
  campaignId?: string;
  campaignName?: string;
  executionDate?: string;
  executionDuration?: string;
  city?: string;
  region?: string;
  executionLocation?: string;
  mainPartner?: string;
  strategicGoal?: string;
  operationalPlan?: string;
  mainGoal?: string;
  detailedGoals?: string[];
  volunteersCount?: number;
  beneficiariesCount?: number;
  testsCount?: number;
  total?: number;
  executedActivities?: string[];
  images?: Array<{
    imageUrl: string;
    cloudinaryPublicId: string;
  }>;
  googleDriveLink?: string;
}

interface FormFieldConfig {
  name: keyof IEndReport;
  ref: React.RefObject<HTMLInputElement | HTMLTextAreaElement | null>;
  label: string;
  type?: string;
  readOnly?: boolean;
  component: "input" | "textarea";
  validation?: (value: string) => string | null;
}

export default function EndReportPage() {
  const { reportId } = useParams();
  const router = useRouter();
  const searchParams = new URLSearchParams(window.location.search);
  const repetitionCount = searchParams.get("repetitionCount");

  // Move all refs to top level
  const campaignNameRef = useRef<HTMLInputElement>(null);
  const executionDateRef = useRef<HTMLInputElement>(null);
  const executionDurationRef = useRef<HTMLInputElement>(null);
  const cityRef = useRef<HTMLInputElement>(null);
  const executionLocationRef = useRef<HTMLInputElement>(null);
  const regionRef = useRef<HTMLInputElement>(null);
  const mainPartnerRef = useRef<HTMLInputElement>(null);
  const strategicGoalRef = useRef<HTMLInputElement>(null);
  const operationalPlanRef = useRef<HTMLInputElement>(null);
  const mainGoalRef = useRef<HTMLTextAreaElement>(null);
  const detailedGoalsRef = useRef<HTMLTextAreaElement>(null);
  const volunteersCountRef = useRef<HTMLInputElement>(null);
  const beneficiariesCountRef = useRef<HTMLInputElement>(null);
  const testsCountRef = useRef<HTMLInputElement>(null);
  const executedActivitiesRef = useRef<HTMLTextAreaElement>(null);
  const totalRef = useRef<HTMLInputElement>(null);

  const [report, setReport] = useState<IEndReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formState, setFormState] = useState<IEndReport | null>(null);
  const [isFilled, setIsFilled] = useState(false);
  const [reportImages, setReportImages] = useState<any[]>([]);
  const [validationErrors, setValidationErrors] = useState<
    Record<string, string>
  >({});

  // Validation functions
  const validateField = useCallback(
    (name: string, value: string): string | null => {
      switch (name) {
        case "volunteersCount":
        case "beneficiariesCount":
        case "testsCount":
          const num = Number(value);
          if (isNaN(num) || num < 0) return "يجب أن يكون الرقم صفر أو أكبر";
          break;
        case "googleDriveLink":
          if (value && !value.match(/^https?:\/\/.+/)) return "رابط غير صحيح";
          break;
        default:
          if (value.length > 1000) return "النص طويل جداً";
      }
      return null;
    },
    []
  );

  // Form field configuration with validation
  const formFieldsWithValidation: FormFieldConfig[] = useMemo(
    () => [
      // Read-only fields
      {
        name: "campaignName",
        ref: campaignNameRef,
        label: "اسم الفعالية",
        readOnly: true,
        component: "input",
      },
      {
        name: "executionDate",
        ref: executionDateRef,
        label: "التاريخ",
        readOnly: true,
        component: "input",
      },
      {
        name: "executionDuration",
        ref: executionDurationRef,
        label: "مدة التنفيذ",
        readOnly: true,
        component: "input",
      },
      {
        name: "city",
        ref: cityRef,
        label: "المدينة",
        readOnly: true,
        component: "input",
      },
      {
        name: "executionLocation",
        ref: executionLocationRef,
        label: "النطاق التنفيذي",
        readOnly: true,
        component: "input",
      },
      {
        name: "region",
        ref: regionRef,
        label: "الموقع",
        readOnly: true,
        component: "input",
      },
      // Editable fields with validation
      {
        name: "mainPartner",
        ref: mainPartnerRef,
        label: "الشريك الرئيس",
        component: "input",
        validation: (value) => (!value.trim() ? "هذا الحقل مطلوب" : null),
      },
      {
        name: "strategicGoal",
        ref: strategicGoalRef,
        label: "الهدف الاستراتيجي",
        component: "input",
        validation: (value) => (!value.trim() ? "هذا الحقل مطلوب" : null),
      },
      {
        name: "operationalPlan",
        ref: operationalPlanRef,
        label: "الارتباط بالخطة التشغيلية",
        component: "input",
        validation: (value) => (!value.trim() ? "هذا الحقل مطلوب" : null),
      },
      {
        name: "mainGoal",
        ref: mainGoalRef,
        label: "الهدف الرئيس",
        component: "textarea",
        validation: (value) => (!value.trim() ? "هذا الحقل مطلوب" : null),
      },
      {
        name: "detailedGoals",
        ref: detailedGoalsRef,
        label: "الأهداف التفصيلية",
        component: "textarea",
        validation: (value) => (!value.trim() ? "هذا الحقل مطلوب" : null),
      },
      {
        name: "volunteersCount",
        ref: volunteersCountRef,
        label: "عدد المتطوعين المشاركين",
        type: "number",
        component: "input",
        validation: (value) => validateField("volunteersCount", value),
      },
      {
        name: "beneficiariesCount",
        ref: beneficiariesCountRef,
        label: "عدد المستفيدين",
        type: "number",
        component: "input",
        validation: (value) => validateField("beneficiariesCount", value),
      },
      {
        name: "testsCount",
        ref: testsCountRef,
        label: "عدد مستفيدي الفحوصات",
        type: "number",
        component: "input",
        validation: (value) => validateField("testsCount", value),
      },
      {
        name: "executedActivities",
        ref: executedActivitiesRef,
        label: "أهم الأنشطة التي تم تنفيذها",
        component: "textarea",
        validation: (value) => (!value.trim() ? "هذا الحقل مطلوب" : null),
      },
      {
        name: "total",
        ref: totalRef,
        label: "الإجمالي عدد المستفيدين",
        readOnly: true,
        component: "input",
        type: "number",
      },
    ],
    [validateField]
  );

  // Enhanced error handling for fetch operations
  const fetchReportData = useCallback(async () => {
    const campaignId = Array.isArray(reportId) ? reportId[0] : reportId;
    if (!campaignId) {
      toast.error("معرف التقرير غير صحيح");
      return;
    }

    if (!isValidObjectId(campaignId)) {
      toast.error("معرف التقرير غير صالح");
      return;
    }

    try {
      setLoading(true);
      const response = await fetchEndReportByCampaignId(campaignId);

      if (response.success && response.data) {
        setReport(response.data);
        setFormState(response.data);
        setIsFilled(true);
      } else {
        // Initialize with empty structure
        const emptyReport: IEndReport = {
          campaignName: "",
          executionDate: "",
          executionDuration: "",
          city: "",
          region: "",
          executionLocation: "",
          mainPartner: "",
          strategicGoal: "",
          operationalPlan: "",
          mainGoal: "",
          detailedGoals: [],
          volunteersCount: 0,
          beneficiariesCount: 0,
          testsCount: 0,
          total: 0,
          executedActivities: [],
          images: [],
          googleDriveLink: "",
        };
        setReport(emptyReport);
        setFormState(emptyReport);
        setIsFilled(false);
        if (!response.success && response.message) {
          toast.error(response.message);
        }
      }
    } catch (error: any) {
      console.error("Error fetching end report:", error);
      toast.error(error.message || "فشل في تحميل التقرير");
    } finally {
      setLoading(false);
    }
  }, [reportId]);

  // Update total calculation with validation
  useEffect(() => {
    if (!formState) return;
    const beneficiaries = Number(formState.beneficiariesCount) || 0;
    const tests = Number(formState.testsCount) || 0;
    const sum = beneficiaries + tests;
    if (formState.total !== sum) {
      setFormState((prev) => ({
        ...prev!,
        total: sum,
      }));
    }
  }, [formState?.beneficiariesCount, formState?.testsCount]);

  // Fetch images with error handling
  const fetchImages = useCallback(async () => {
    const campaignId = Array.isArray(reportId) ? reportId[0] : reportId;
    if (!campaignId) return;

    try {
      const data = await fetchEndReportImages(campaignId);
      if (data.success && Array.isArray(data.images)) {
        const validImages = data.images.filter((img: any) => {
          const hasValidUrl = img.imageBase64 || img.imageUrl;
          return hasValidUrl && hasValidUrl.trim() !== "";
        });
        setReportImages(validImages);
      }
    } catch (error) {
      console.warn("Error fetching images:", error);
    }
  }, [reportId]);

  // Load data on component mount
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchReportData(), fetchImages()]);
      setLoading(false);
    };

    loadData();
  }, [fetchReportData, fetchImages]);

  // Input change handler with validation
  const handleInputChange = useCallback(
    (field: keyof IEndReport) =>
      (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const value = e.target.value;

        // Clear validation error for this field
        setValidationErrors((prev) => {
          const newErrors = { ...prev };
          delete newErrors[field as string];
          return newErrors;
        });

        setFormState((prev) => {
          if (!prev) return prev;
          if (prev[field] === value) return prev;

          return {
            ...prev,
            [field]: sanitizeInput(value),
          };
        });
      },
    []
  );

  // Google Drive link handler
  const handleGoogleDriveLinkUpdated = useCallback((url: string) => {
    setFormState((prev) => ({
      ...prev!,
      googleDriveLink: sanitizeInput(url),
    }));
  }, []);

  // Extract report data for saving
  const extractReportData = useCallback((): IEndReport => {
    const extractedData: Partial<IEndReport> = {};

    formFieldsWithValidation.forEach((fieldConfig) => {
      const { name, ref, type } = fieldConfig;
      let value: any = ref.current?.value || "";

      if (type === "number") {
        value = value ? Number(value) : null;
      } else if (name === "detailedGoals" || name === "executedActivities") {
        value = value
          .split(",")
          .map((item: string) => item.trim())
          .filter((item: string) => item !== "");
      }

      (extractedData as any)[name] = value;
    });

    if (
      formState?.beneficiariesCount !== undefined &&
      formState?.testsCount !== undefined
    ) {
      extractedData.total =
        Number(formState.beneficiariesCount) + Number(formState.testsCount);
    }

    extractedData.googleDriveLink = formState?.googleDriveLink || "";
    return extractedData as IEndReport;
  }, [formFieldsWithValidation, formState]);

  // Validation function
  const validateForm = useCallback((): boolean => {
    const errors: Record<string, string> = {};
    let isValid = true;

    formFieldsWithValidation.forEach((fieldConfig) => {
      const { name, ref, readOnly, validation } = fieldConfig;

      if (readOnly) return;

      const value = ref.current?.value || "";

      if (validation) {
        const error = validation(value);
        if (error) {
          errors[name as string] = error;
          isValid = false;
        }
      }
    });

    setValidationErrors(errors);
    return isValid;
  }, [formFieldsWithValidation]);

  // Save handler with improved validation
  const handleOnSave = useCallback(async () => {
    if (!validateForm()) {
      toast.warning("يرجى تصحيح الأخطاء في النموذج");
      return;
    }

    setSaving(true);
    const dataToSave = extractReportData();
    const campaignId = Array.isArray(reportId) ? reportId[0] : reportId;

    try {
      await updateEndReport(campaignId as string, dataToSave);
      toast.success("تم حفظ التقرير بنجاح");
      setIsFilled(true);
    } catch (error: any) {
      console.error("Error saving report:", error);
      toast.error(error.message || "حدث خطأ أثناء حفظ البيانات");
    } finally {
      setSaving(false);
    }
  }, [validateForm, extractReportData, reportId]);

  // Image upload handler
  const handleImagesUploaded = useCallback((images: any[]) => {
    setReportImages(images);
    toast.success("تم رفع الصور بنجاح");
  }, []);

  // Excel export function - simplified
  const handleExportToExcel = useCallback(() => {
    if (!formState) return;

    const basicData: any = formFieldsWithValidation.map((field) => [
      field.label,
      field.name === "detailedGoals" || field.name === "executedActivities"
        ? Array.isArray(formState[field.name])
          ? (formState[field.name] as string[]).join(", ")
          : formState[field.name] || ""
        : formState[field.name] || "",
    ]);

    // Add repetition count if available
    if (repetitionCount) {
      basicData.unshift(["رقم التكرار للفعالية", repetitionCount]);
    }

    const statistics: Array<[string, number]> = [
      ["عدد المتطوعين المشاركين", formState.volunteersCount || 0],
      ["عدد المستفيدين", formState.beneficiariesCount || 0],
      ["عدد مستفيدي الفحوصات", formState.testsCount || 0],
      ["الإجمالي الكلي", formState.total || 0],
    ];

    const additionalInfo: any = [
      [new Date().toLocaleDateString("ar-SA"), "تاريخ التصدير"],
      [formState.googleDriveLink || "غير متوفر", "رابط Google Drive"],
      [reportImages.length || 0, "عدد الصور المرفوعة"],
      [repetitionCount || "غير محدد", "رقم التكرار"],
    ];

    let reportTitle = `تقرير النهاية - ${formState.campaignName || "الحملة"}`;
    if (repetitionCount) {
      reportTitle += ` (التكرار رقم ${repetitionCount})`;
    }

    exportToExcel({
      title: reportTitle,
      campaignName: formState.campaignName || "حملة",
      reportType: "end",
      basicData,
      statistics,
      additionalInfo,
    });
  }, [formState, reportImages, formFieldsWithValidation, repetitionCount]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-4 text-lg">جاري التحميل...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <SiteHeader title="تقرير النهاية" />
      <div className="container mx-auto px-4 py-8">
        <Button
          variant="outline"
          className="flex items-center gap-1 mb-4"
          onClick={() => router.back()}
        >
          <IconArrowLeft size={20} />
          <span>رجوع</span>
        </Button>

        <div
          dir="rtl"
          className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 py-4"
        >
          {formFieldsWithValidation.map((fieldConfig) => (
            <div
              className="grid grid-cols-1 sm:grid-cols-4 items-start sm:items-center gap-2 md:gap-4"
              key={fieldConfig.name}
            >
              <Label className="text-right sm:text-left">
                {fieldConfig.label}
              </Label>
              {fieldConfig.component === "input" ? (
                <div className="col-span-1 sm:col-span-3">
                  <Input
                    ref={fieldConfig.ref as React.RefObject<HTMLInputElement>}
                    className={`w-full ${
                      validationErrors[fieldConfig.name as string]
                        ? "border-red-500"
                        : ""
                    }`}
                    value={
                      (formState as any)?.[fieldConfig.name] === null ||
                      (formState as any)?.[fieldConfig.name] === undefined
                        ? ""
                        : (formState as any)?.[fieldConfig.name]
                    }
                    onChange={
                      fieldConfig.readOnly
                        ? undefined
                        : (e) => {
                            if (fieldConfig.type === "number") {
                              const value = Number(e.target.value);
                              if (value < 0) return;
                            }
                            handleInputChange(fieldConfig.name)(e);
                          }
                    }
                    readOnly={fieldConfig.readOnly}
                    type={fieldConfig.type || "text"}
                    min={fieldConfig.type === "number" ? 0 : undefined}
                  />
                  {validationErrors[fieldConfig.name as string] && (
                    <p className="text-red-500 text-sm mt-1">
                      {validationErrors[fieldConfig.name as string]}
                    </p>
                  )}
                </div>
              ) : (
                <div className="col-span-1 sm:col-span-3">
                  <textarea
                    ref={
                      fieldConfig.ref as React.RefObject<HTMLTextAreaElement>
                    }
                    className={`w-full border rounded px-3 py-2 resize-y min-h-[60px] ${
                      validationErrors[fieldConfig.name as string]
                        ? "border-red-500"
                        : "border-gray-300"
                    }`}
                    value={
                      Array.isArray((formState as any)?.[fieldConfig.name])
                        ? (
                            (formState as any)?.[fieldConfig.name] as string[]
                          ).join(", ")
                        : (formState as any)?.[fieldConfig.name] || ""
                    }
                    onChange={
                      fieldConfig.readOnly
                        ? undefined
                        : handleInputChange(fieldConfig.name)
                    }
                    readOnly={fieldConfig.readOnly}
                  />
                  {validationErrors[fieldConfig.name as string] && (
                    <p className="text-red-500 text-sm mt-1">
                      {validationErrors[fieldConfig.name as string]}
                    </p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Image uploader */}
        <div className="mt-6">
          <ImageUploader
            reportId={reportId as string}
            onImagesUploaded={handleImagesUploaded}
            existingImages={reportImages}
            onGoogleDriveLinkUpdated={handleGoogleDriveLinkUpdated}
            existingGoogleDriveLink={formState?.googleDriveLink || ""}
          />
        </div>

        {/* Action buttons */}
        <div className="mt-8 gap-2 flex flex-wrap">
          {isFilled && (
            <>
              <Button
                onClick={handleExportToExcel}
                variant={"secondary"}
                className="font-bold hover:cursor-pointer w-full sm:w-auto"
              >
                تصدير إلى Excel
              </Button>
              <Button
                variant="secondary"
                className="font-bold w-full sm:w-auto"
              >
                <Link
                  href={`/dashboard/awareness-campaigns/end-report/print/${reportId}${
                    repetitionCount ? `?repetitionCount=${repetitionCount}` : ""
                  }`}
                  target="_blank"
                  className="block w-full"
                >
                  طباعة PDF
                </Link>
              </Button>
            </>
          )}
          <Button
            onClick={handleOnSave}
            disabled={saving}
            variant="default"
            className="font-bold text-white w-full sm:w-auto"
          >
            {saving ? "جاري الحفظ..." : "حفظ"}
          </Button>
        </div>
      </div>
    </>
  );
}
