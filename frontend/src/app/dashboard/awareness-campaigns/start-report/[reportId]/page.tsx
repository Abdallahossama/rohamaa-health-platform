"use client";

import { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/site-header";
import { IconArrowLeft } from "@tabler/icons-react";
import { CircleMinus, CirclePlus } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { getStartReport, updateStartReport } from "@/api/startReports";
import Link from "next/link";
import { toast } from "sonner";
import { exportToExcel } from "@/lib/excel-utils";

type ProgramCost = {
  item: string;
  quantity: number;
  unitCost: number;
  total: number;
  notes: string;
};

type Participant = {
  role: string;
  task: string;
  need: number;
};

export default function StartReportPage() {
  const { reportId } = useParams();
  const router = useRouter();
  const searchParams = new URLSearchParams(window.location.search);
  const repetitionCount = searchParams.get("repetitionCount");
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [programCosts, setProgramCosts] = useState<ProgramCost[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [totalCost, setTotalCost] = useState(0);
  const [isFilled, setIsFilled] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaved, setIsSaved] = useState(false); // Track if data was just saved

  // Form Refs
  const campaignNameRef = useRef<HTMLInputElement>(null);
  const relationRef = useRef<HTMLInputElement>(null);
  const geographicScopeRef = useRef<HTMLInputElement>(null);
  const programDescriptionRef = useRef<HTMLTextAreaElement>(null);
  const activitiesRef = useRef<HTMLTextAreaElement>(null);
  const programGoalRef = useRef<HTMLTextAreaElement>(null);
  const programImportanceRef = useRef<HTMLInputElement>(null);
  const targetAudienceRef = useRef<HTMLInputElement>(null);
  const targetCountRef = useRef<HTMLInputElement>(null);
  const executionLocationRef = useRef<HTMLInputElement>(null);
  const executionDateRef = useRef<HTMLInputElement>(null);
  const executionDurationRef = useRef<HTMLInputElement>(null);
  const programResourcesRef = useRef<HTMLTextAreaElement>(null);

  const participantRefs = useRef<
    {
      role: HTMLInputElement | null;
      task: HTMLInputElement | null;
      need: HTMLInputElement | null;
    }[]
  >([]);
  const costRefs = useRef<
    {
      item: HTMLInputElement | null;
      quantity: HTMLInputElement | null;
      unitCost: HTMLInputElement | null;
      notes: HTMLInputElement | null;
    }[]
  >([]);

  // Fetch report with proper data validation
  useEffect(() => {
    if (!reportId) return;
    getStartReport(reportId as string)
      .then((data: any) => {
        setReport(data.data);

        // Load program costs from detailed data or fallback to empty array
        const costDetails = data.data?.programCostDetails;
        if (Array.isArray(costDetails) && costDetails.length > 0) {
          setProgramCosts(costDetails);
        } else {
          setProgramCosts([]);
        }

        // Load participants from detailed data or fallback to empty array
        const participantDetails = data.data?.participantDetails;
        if (
          Array.isArray(participantDetails) &&
          participantDetails.length > 0
        ) {
          setParticipants(participantDetails);
        } else {
          setParticipants([]);
        }

        // Check if data is complete on first load
        setTimeout(() => {
          const isComplete = validateFormCompleteness(
            data.data,
            costDetails,
            participantDetails
          );
          setIsFilled(isComplete);
          if (isComplete) {
            setIsSaved(true); // Mark as "saved" if data is already complete
          }
        }, 100);
      })
      .catch((error: any) => {
        console.error("Error fetching report:", error);
        setReport(null);
      })
      .finally(() => setLoading(false));
  }, [reportId]);

  // Recalculate total cost
  useEffect(() => {
    const newTotal = programCosts.reduce(
      (acc, curr) => acc + (curr.total || 0),
      0
    );
    setTotalCost(newTotal);
  }, [programCosts]);

  // Combined validation effect
  useEffect(() => {
    const validateAndUpdate = () => {
      if (!report) return;

      const isComplete = validateFormCompleteness(
        report,
        programCosts,
        participants
      );
      setIsFilled(isComplete);

      if (isComplete) {
        setIsSaved(true);
      }
    };

    // Debounce validation to avoid excessive calls
    const timeoutId = setTimeout(validateAndUpdate, 500);
    return () => clearTimeout(timeoutId);
  }, [report, programCosts, participants]);

  // Dynamic Table Handlers
  const handleCostChange = (
    index: number,
    field: keyof ProgramCost,
    value: any
  ) => {
    const updated = [...programCosts];
    updated[index] = {
      ...updated[index],
      [field]:
        field === "quantity" || field === "unitCost" ? Number(value) : value,
    };
    updated[index].total =
      (updated[index].quantity || 0) * (updated[index].unitCost || 0);
    setProgramCosts(updated);
  };

  const handleAddRow = () => {
    setProgramCosts([
      ...programCosts,
      { item: "", quantity: 0, unitCost: 0, total: 0, notes: "" },
    ]);
  };

  const handleRemoveRow = (index: number) => {
    const updated = [...programCosts];
    updated.splice(index, 1);
    setProgramCosts(updated);
  };

  const handleParticipantChange = (
    index: number,
    field: keyof Participant,
    value: string | number
  ) => {
    const updated = [...participants];
    updated[index] = {
      ...updated[index],
      [field]: field === "need" ? Number(value) : value,
    };
    setParticipants(updated);
  };

  const addParticipant = () =>
    setParticipants([...participants, { role: "", task: "", need: 0 }]);
  const removeParticipant = (index: number) => {
    const updated = [...participants];
    updated.splice(index, 1);
    setParticipants(updated);
  };

  // Form field configuration similar to end-report
  const formFields = [
    {
      name: "campaignName",
      ref: campaignNameRef,
      label: "اسم البرنامج",
      required: true,
      textarea: false,
      readOnly: true,
    },
    {
      name: "relation",
      ref: relationRef,
      label: "الارتباط والعلاقة",
      required: true,
      textarea: false,
    },
    {
      name: "city",
      ref: geographicScopeRef,
      label: "نطاق التنفيذ الجغرافي",
      required: true,
      textarea: false,
    },
    {
      name: "programDescription",
      ref: programDescriptionRef,
      label: "وصف البرنامج",
      required: true,
      textarea: true,
    },
    {
      name: "activities",
      ref: activitiesRef,
      label: "الأنشطة",
      required: true,
      textarea: true,
    },
    {
      name: "programGoal",
      ref: programGoalRef,
      label: "هدف البرنامج",
      required: true,
      textarea: true,
    },
    {
      name: "programImportance",
      ref: programImportanceRef,
      label: "أهمية البرنامج",
      required: true,
      textarea: false,
    },
    {
      name: "targetAudience",
      ref: targetAudienceRef,
      label: "المستهدفون",
      required: true,
      textarea: false,
    },
    {
      name: "targetCount",
      ref: targetCountRef,
      label: "عدد المستهدفين ونوعهم",
      required: true,
      textarea: false,
    },
    {
      name: "executionLocation",
      ref: executionLocationRef,
      label: "موقع التنفيذ",
      required: true,
      textarea: false,
      readOnly: true,
    },
    {
      name: "executionDate",
      ref: executionDateRef,
      label: "تاريخ التنفيذ",
      required: true,
      textarea: false,
      readOnly: true,
    },
    {
      name: "executionDuration",
      ref: executionDurationRef,
      label: "مدة البرنامج",
      required: true,
      textarea: false,
      readOnly: true,
    },
    {
      name: "programResources",
      ref: programResourcesRef,
      label: "موارد البرنامج",
      required: true,
      textarea: true,
    },
  ];

  // Enhanced validation function
  const validateForm = (): boolean => {
    // Check basic form fields
    for (const field of formFields) {
      if (field.readOnly) continue;

      const value = field.ref.current?.value;
      if (field.required && (!value || value.trim() === "")) {
        return false;
      }
    }

    // Check participants
    if (!Array.isArray(participants) || participants.length === 0) {
      return false;
    }

    for (let p of participants) {
      if (!p.role?.trim() || !p.task?.trim() || !p.need || p.need <= 0) {
        return false;
      }
    }

    // Check program costs
    if (!Array.isArray(programCosts) || programCosts.length === 0) {
      return false;
    }

    for (let c of programCosts) {
      if (
        !c.item?.trim() ||
        !c.quantity ||
        !c.unitCost ||
        c.quantity <= 0 ||
        c.unitCost <= 0
      ) {
        return false;
      }
    }

    return true;
  };

  // New function to validate if form is complete with actual data
  const validateFormCompleteness = (
    reportData: any,
    costs: any[],
    participantsData: any[]
  ): boolean => {
    // Check if basic fields have actual content
    const requiredFields = [
      "campaignName",
      "relation",
      "city",
      "programDescription",
      "activities",
      "programGoal",
      "programImportance",
      "targetAudience",
      "targetCount",
      "executionLocation",
      "executionDate",
      "executionDuration",
      "programResources",
    ];

    for (const field of requiredFields) {
      const value = reportData?.[field];
      if (!value || (typeof value === "string" && value.trim() === "")) {
        return false;
      }
    }

    // Check participants data
    if (!Array.isArray(participantsData) || participantsData.length === 0) {
      return false;
    }

    for (const p of participantsData) {
      if (!p.role?.trim() || !p.task?.trim() || !p.need || p.need <= 0) {
        return false;
      }
    }

    // Check program costs data
    if (!Array.isArray(costs) || costs.length === 0) {
      return false;
    }

    for (const c of costs) {
      if (
        !c.item?.trim() ||
        !c.quantity ||
        !c.unitCost ||
        c.quantity <= 0 ||
        c.unitCost <= 0
      ) {
        return false;
      }
    }

    return true;
  };

  // Save function with enhanced status tracking
  const handleOnSave = async () => {
    if (!validateForm()) {
      toast.warning("يجب تعبئة جميع الحقول حتي يتم حفظ البيانات");
      return;
    }

    setErrorMessage(null);

    // Build form data matching backend model structure
    const formData = {
      campaignName: campaignNameRef.current?.value,
      relation: relationRef.current?.value,
      city: geographicScopeRef.current?.value,
      programDescription: programDescriptionRef.current?.value,
      activities:
        activitiesRef.current?.value
          ?.split(",")
          .map((item) => item.trim())
          .filter((item) => item !== "") || [],
      programGoal: programGoalRef.current?.value,
      programImportance: programImportanceRef.current?.value,
      targetAudience: targetAudienceRef.current?.value,
      targetCount: targetCountRef.current?.value,
      executionLocation: executionLocationRef.current?.value,
      executionDate: executionDateRef.current?.value,
      executionDuration: executionDurationRef.current?.value,
      programResources:
        programResourcesRef.current?.value
          ?.split(",")
          .map((item) => item.trim())
          .filter((item) => item !== "") || [],
      // Store program costs as a number for the backend
      programCosts: Number(totalCost),
      // Store the detailed cost breakdown for future reference
      programCostDetails: programCosts,
      // Store participants as detailed array
      participantDetails: participants,
      // Legacy fields for backend compatibility
      participantsRoles: participants.reduce(
        (acc, p) => acc + `${p.role}: ${p.task} (${p.need})\n`,
        ""
      ),
      needs: participants.map((p) => `${p.role}: ${p.need}`).join(", "),
      statement: programDescriptionRef.current?.value,
      task: participants.map((p) => `${p.role}: ${p.task}`).join(", "),
      cost: Number(totalCost),
      count: participants.reduce((acc, p) => acc + p.need, 0),
      total: Number(totalCost),
    };

    try {
      const result = await updateStartReport(reportId as string, formData);

      if (result.success) {
        toast.success("تم حفظ التقرير بنجاح!");
        setIsFilled(true);
        setIsSaved(true); // Mark as saved after successful save

        // Refetch data to update the form with saved data
        getStartReport(reportId as string)
          .then((data: any) => {
            setReport(data.data);
            // Update arrays safely from detailed data
            const costs = data.data?.programCostDetails;
            if (Array.isArray(costs)) {
              setProgramCosts(costs);
            }
            const participants = data.data?.participantDetails;
            if (Array.isArray(participants)) {
              setParticipants(participants);
            }
          })
          .catch(console.error);
      } else {
        throw new Error("فشل في حفظ البيانات");
      }
    } catch (error: any) {
      console.error(error);
      toast.warning("حدث خطأ أثناء حفظ البيانات");
      setErrorMessage(error.message);
      setIsSaved(false); // Reset saved status on error
    }
  };

  // Excel export function - simplified
  const handleExportToExcel = () => {
    const currentData = extractCurrentFormData();

    if (!currentData || !report) {
      toast.warning("لا توجد بيانات للتصدير");
      return;
    }

    const basicData: any = formFields.map((field) => [
      field.label,
      field.name === "activities" || field.name === "programResources"
        ? Array.isArray(currentData[field.name])
          ? currentData[field.name]
          : currentData[field.name] || ""
        : currentData[field.name] || "",
    ]);

    // Add repetition count if available
    if (repetitionCount) {
      basicData.unshift(["رقم التكرار للفعالية", repetitionCount]);
    }

    const additionalInfo: any = [
      [new Date().toLocaleDateString("ar-SA"), "تاريخ التصدير"],
      [participants.length, "عدد المشاركين"],
      [programCosts.length, "عدد بنود التكلفة"],
      [repetitionCount || "غير محدد", "رقم التكرار"],
    ];

    let reportTitle = `تقرير البداية - ${currentData.campaignName || "الحملة"}`;
    if (repetitionCount) {
      reportTitle += ` (التكرار رقم ${repetitionCount})`;
    }

    exportToExcel({
      title: reportTitle,
      campaignName: currentData.campaignName || "حملة",
      reportType: "start",
      basicData,
      participants,
      programCosts,
      totalCost,
      additionalInfo,
    });
  };

  // Helper function to extract current form data
  const extractCurrentFormData = () => {
    const currentData: any = {};
    formFields.forEach((field) => {
      const value = field.ref.current?.value || "";
      if (field.name === "activities" || field.name === "programResources") {
        currentData[field.name] = value
          .split(",")
          .map((item) => item.trim())
          .filter((item) => item !== "");
      } else {
        currentData[field.name] = value;
      }
    });
    return currentData;
  };

  if (loading) return <div className="p-8 text-center">...جاري التحميل</div>;
  if (!report)
    return <div className="p-8 text-center">لم يتم العثور على التقرير</div>;

  return (
    <>
      <SiteHeader title="تقرير البداية" />
      <div className="container mx-auto w-[80%] py-8">
        {/* Back Button */}
        <Button
          variant="outline"
          className="flex items-center gap-1 mb-6 mr-auto"
          onClick={() => router.back()}
        >
          <IconArrowLeft size={20} />
          <span>رجوع</span>
        </Button>

        <div dir="rtl">
          {/* Basic Info using formFields configuration */}
          <div className="grid grid-cols-2 gap-6 py-4">
            {formFields.map((field, index) => (
              <div className="grid grid-cols-4 items-center gap-4" key={index}>
                <Label className="text-right">{field.label}</Label>
                {field.textarea ? (
                  <Textarea
                    ref={field.ref as React.RefObject<HTMLTextAreaElement>}
                    className="col-span-3"
                    defaultValue={
                      field.name === "activities"
                        ? Array.isArray(report?.[field.name])
                          ? report[field.name].join(", ")
                          : report?.[field.name] || ""
                        : field.name === "programResources"
                        ? Array.isArray(report?.[field.name])
                          ? report[field.name].join(", ")
                          : report?.[field.name] || ""
                        : report?.[field.name] || ""
                    }
                    readOnly={field.readOnly}
                  />
                ) : (
                  <Input
                    ref={field.ref as React.RefObject<HTMLInputElement>}
                    className="col-span-3"
                    defaultValue={report?.[field.name] || ""}
                    readOnly={field.readOnly}
                  />
                )}
              </div>
            ))}
          </div>

          {/* Participants Table - fix the label */}
          <div className="col-span-2 mt-10">
            <Label className="block text-lg font-bold mb-7 text-center">
              المشاركون وأدوارهم
            </Label>
            <table className="w-full text-center border-2">
              <thead>
                <tr>
                  <th className="px-4 py-2">الدور</th>
                  <th className="px-4 py-2">المهمة</th>
                  <th className="px-4 py-2">الاحتياج</th>
                  <th className="px-4 py-2">إزالة</th>
                </tr>
              </thead>
              <tbody>
                {Array.isArray(participants) &&
                  participants.map((p, idx) => {
                    participantRefs.current[idx] = participantRefs.current[
                      idx
                    ] || {
                      role: null,
                      task: null,
                      need: null,
                    };
                    return (
                      <tr key={idx} className="border-b-2">
                        <td className="px-4 py-2">
                          <Input
                            ref={(el: any) =>
                              (participantRefs.current[idx].role = el)
                            }
                            defaultValue={p.role}
                            onChange={(e) =>
                              handleParticipantChange(
                                idx,
                                "role",
                                e.target.value
                              )
                            }
                          />
                        </td>
                        <td className="px-4 py-2">
                          <Input
                            ref={(el: any) =>
                              (participantRefs.current[idx].task = el)
                            }
                            defaultValue={p.task}
                            onChange={(e) =>
                              handleParticipantChange(
                                idx,
                                "task",
                                e.target.value
                              )
                            }
                          />
                        </td>
                        <td className="px-4 py-2">
                          <Input
                            ref={(el: any) =>
                              (participantRefs.current[idx].need = el)
                            }
                            type="number"
                            min={0}
                            defaultValue={p.need}
                            onChange={(e) =>
                              handleParticipantChange(
                                idx,
                                "need",
                                e.target.value
                              )
                            }
                          />
                        </td>
                        <td className="px-4 py-2">
                          <button onClick={() => removeParticipant(idx)}>
                            <CircleMinus size={18} className="text-red-500" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
            <div className="mt-4 text-center">
              <Button onClick={addParticipant} variant="outline">
                <CirclePlus size={18} className="ml-1" color="green" />
                إضافة مشارك
              </Button>
            </div>
          </div>

          {/* Program Costs Table */}
          <div className="col-span-2 mt-20">
            <Label className="block text-lg font-bold mb-7 text-center">
              تكاليف البرنامج
            </Label>
            <table className="w-full text-center border-2">
              <thead>
                <tr>
                  <th className="px-4 py-2">
                    <button onClick={handleAddRow}>
                      <CirclePlus size={20} className="text-green-600" />
                    </button>
                  </th>
                  <th className="px-4 py-2">البيان</th>
                  <th className="px-4 py-2">العدد</th>
                  <th className="px-4 py-2">تكلفة الوحدة</th>
                  <th className="px-4 py-2">التكلفة الإجمالية</th>
                  <th className="px-4 py-2">ملاحظات</th>
                </tr>
              </thead>
              <tbody>
                {Array.isArray(programCosts) &&
                  programCosts.map((cost, idx) => {
                    costRefs.current[idx] = costRefs.current[idx] || {
                      item: null,
                      quantity: null,
                      unitCost: null,
                      notes: null,
                    };
                    return (
                      <tr key={idx} className="border-b-2">
                        <td className="px-4 py-2">
                          <button onClick={() => handleRemoveRow(idx)}>
                            <CircleMinus size={18} className="text-red-500" />
                          </button>
                        </td>
                        <td className="px-4 py-2">
                          <Input
                            ref={(el: any) => (costRefs.current[idx].item = el)}
                            defaultValue={cost.item || ""}
                            onChange={(e) =>
                              handleCostChange(idx, "item", e.target.value)
                            }
                          />
                        </td>
                        <td className="px-4 py-2">
                          <Input
                            ref={(el: any) =>
                              (costRefs.current[idx].quantity = el)
                            }
                            type="number"
                            min={0}
                            defaultValue={cost.quantity || 0}
                            onChange={(e) =>
                              handleCostChange(idx, "quantity", e.target.value)
                            }
                          />
                        </td>
                        <td className="px-4 py-2">
                          <Input
                            ref={(el: any) =>
                              (costRefs.current[idx].unitCost = el)
                            }
                            type="number"
                            min={0}
                            defaultValue={cost.unitCost || 0}
                            onChange={(e) =>
                              handleCostChange(idx, "unitCost", e.target.value)
                            }
                          />
                        </td>
                        <td className="px-4 py-2">
                          <Input
                            readOnly
                            type="number"
                            value={cost.total || 0}
                          />
                        </td>
                        <td className="px-4 py-2">
                          <Input
                            ref={(el: any) =>
                              (costRefs.current[idx].notes = el)
                            }
                            defaultValue={cost.notes || ""}
                            onChange={(e) =>
                              handleCostChange(idx, "notes", e.target.value)
                            }
                          />
                        </td>
                      </tr>
                    );
                  })}
                <tr className="font-bold">
                  <td colSpan={4} className="text-right px-4 py-2">
                    الإجمالي الكلي:
                  </td>
                  <td colSpan={2} className="px-4 py-2">
                    {totalCost.toLocaleString()} ريال
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Buttons */}
          <div className="mt-15 gap-2 flex mr-auto w-fit">
            {isFilled && isSaved && (
              <>
                <Button
                  onClick={handleExportToExcel}
                  variant={"secondary"}
                  className="font-bold hover:cursor-poointer "
                >
                  تصدير إلى Excel
                </Button>
                <Button variant={"secondary"} className="font-bold">
                  <Link
                    href={`/dashboard/awareness-campaigns/start-report/print/${reportId}${
                      repetitionCount
                        ? `?repetitionCount=${repetitionCount}`
                        : ""
                    }`}
                    target="_blank"
                  >
                    طباعة PDF
                  </Link>
                </Button>
              </>
            )}
            <Button
              onClick={handleOnSave}
              variant={"default"}
              className="font-bold text-white"
            >
              حفظ
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
