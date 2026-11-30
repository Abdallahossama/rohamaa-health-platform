"use client";
import { Mail, Twitter } from "lucide-react";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { getStartReport } from "@/api/startReports";

const LABELS: Record<string, string> = {
  campaignName: "اسم البرنامج",
  relation: "الارتباط والعلاقة",
  city: "نطاق التنفيذ الجغرافي",
  programDescription: "وصف البرنامج",
  activities: "الأنشطة",
  programGoal: "هدف البرنامج",
  programImportance: "أهمية البرنامج",
  targetAudience: "المستهدفون",
  targetCount: "عدد المستهدفين ونوعهم",
  executionLocation: "موقع التنفيذ",
  executionDate: "تاريخ التنفيذ",
  executionDuration: "مدة البرنامج",
  programResources: "موارد البرنامج",
};

export default function StartReportPrintPage() {
  const { reportId } = useParams();
  const [formData, setFormData] = useState<any>(null);
  const [programCosts, setProgramCosts] = useState<any[]>([]);
  const [participants, setParticipants] = useState<any[]>([]);
  const [totalCost, setTotalCost] = useState(0);
  const searchParams = new URLSearchParams(window.location.search);
  const repetitionCount = searchParams.get("repetitionCount");

  useEffect(() => {
    const fetchReportData = async () => {
      try {
        const data = await getStartReport(reportId as string);

        if (data.success) {
          setFormData(data.data);

          // Set program costs from detailed data
          const costDetails = data.data?.programCostDetails;
          if (Array.isArray(costDetails) && costDetails.length > 0) {
            setProgramCosts(costDetails);
          } else {
            setProgramCosts([]);
          }

          // Set participants from detailed data
          const participantDetails = data.data?.participantDetails;
          if (
            Array.isArray(participantDetails) &&
            participantDetails.length > 0
          ) {
            setParticipants(participantDetails);
          } else {
            setParticipants([]);
          }
        }
      } catch (error) {
        console.error("Error fetching start report:", error);
      }
    };

    if (reportId) {
      fetchReportData();
    }
  }, [reportId]);

  // Calculate total cost when program costs change
  useEffect(() => {
    const newTotal = programCosts.reduce(
      (acc, curr) => acc + (curr.total || 0),
      0
    );
    setTotalCost(newTotal);
  }, [programCosts]);

  // Auto print after data loads
  useEffect(() => {
    if (formData && programCosts && participants) {
      setTimeout(() => window.print(), 500);
    }
  }, [formData, programCosts, participants]);

  if (!formData)
    return <div className="text-center text-lg mt-10">...جاري التحميل</div>;

  return (
    <div
      dir="rtl"
      className="w-full p-8 mx-auto flex flex-col gap-2 bg-white shadow-lg rounded-lg md:max-w-4xl lg:max-w-6xl"
    >
      {/* Header section */}
      <div className="flex flex-col items-center mb-8 border-2 px-5 border-gray-300 py-2">
        <div className="flex justify-between w-full items-center align-middle ">
          <div className="w-[30%]  text-right flex flex-col align-middle">
            <p className="text-gray-600 text-[12px] text-right font-semibold">
              المملكة العربية السعودية
            </p>
            <p className="text-gray-600 text-[12px] text-right font-semibold">
              المركز الوطني لتنمية القطاع غير الربحي
              <br /> جمعية رحماء الصحية | ترخيص: 1330
            </p>
          </div>
          <img
            src="/logo.png"
            alt="Logo"
            className=" w-40 object-contain rounded grid-cols-2-fr"
            onError={(e) =>
              (e.currentTarget.src =
                "https://placehold.co/100x50/E0F2F7/000000?text=Logo")
            }
          />
          <div className="w-[30%] flex flex-col  justify-start items-start ">
            <div className="flex flex-col ml-auto mx-auto gap-2 justify-start items-start text-right">
              <div className="text-right">
                <p className="text-[12px] font-semibold text-gray-900">
                  التاريخ الميلادي:
                </p>
                <p className="text-[12px] font-semibold text-gray-900">
                  {new Date().getDate()} /{new Date().getMonth() + 1} /{" "}
                  {new Date().getFullYear()}
                </p>
              </div>
              <div className=" text-right ">
                <p className="text-[12px] font-semibold text-gray-900">
                  التاريخ الهجري :
                </p>
                <p className="text-[12px] font-semibold text-gray-900">
                  {new Date().toLocaleDateString("ar-SA", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Report title */}
      <h1 className="font-bold text-center text-3xl bg-[#d99800] py-3 px-5 mb-8 rounded-lg shadow-md text-white print-yellow-bg">
        {formData.campaignName || "تقرير البداية"}
        {repetitionCount ? ` (${repetitionCount})` : ""}
      </h1>

      {/* Main form data */}
      <div className="grid grid-cols-1 mb-8">
        <div className="flex ">
          <span
            className={`min-w-[230px] font-semibold text-2xl py-3 pr-2 h-full text-white flex justify-center items-center
          bg-[#d99800] bg-yellow-print`}
          >
            البند
          </span>
          <span className=" text-2xl text-white w-full bg-[#d99800] py-3 text-center font-semibold bg-yellow-print whitespace-pre-line ">
            البيان
          </span>
        </div>

        {Object.entries(LABELS).map(([key, label], index) => {
          // Handle array fields properly
          let displayValue = formData[key] || "";
          if (key === "activities" && Array.isArray(formData[key])) {
            displayValue = formData[key].join(", ");
          } else if (
            key === "programResources" &&
            Array.isArray(formData[key])
          ) {
            displayValue = formData[key].join(", ");
          }

          return (
            <div key={key} className="flex items-start gap-3 ">
              <span
                className={`min-w-[230px] font-semibold text-[18px] py-3 pr-2 h-full text-white flex justify-center items-center
                ${
                  index % 2 === 0
                    ? "bg-[#d99800] bg-yellow-print"
                    : "bg-[#35ab51] bg-green-print"
                }`}
              >
                {label}:
              </span>
              <span className="text-base py-3 text-right font-semibold text-gray-900 whitespace-pre-line w-fit">
                {displayValue}
              </span>
            </div>
          );
        })}
      </div>

      {/* Participants table */}
      {participants.length > 0 && (
        <div className="my-8">
          <h2 className="text-center text-xl font-bold mb-8 mx-auto w-[60%] bg-[#d99800] text-white bg-yellow-print py-4">
            المشاركون وأدوارهم
          </h2>
          <table className="w-full text-center border-2">
            <thead>
              <tr className=" text-white bg-[#35ab51] bg-green-print py-4">
                <th className="px-4 py-2">الدور</th>
                <th className="px-4 py-2">المهمة</th>
                <th className="px-4 py-2">الاحتياج</th>
              </tr>
            </thead>
            <tbody>
              {participants.map((p, idx) => (
                <tr key={idx} className="border-b-2">
                  <td className="px-4 py-2">{p.role || ""}</td>
                  <td className="px-4 py-2">{p.task || ""}</td>
                  <td className="px-4 py-2">{p.need || 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Program costs table */}
      {programCosts.length > 0 && (
        <div className="my-8">
          <h2 className="text-center text-xl font-bold mb-8 mx-auto w-[60%] bg-[#d99800] text-white bg-yellow-print py-4">
            تكاليف البرنامج
          </h2>
          <table className="w-full text-center border-2">
            <thead>
              <tr className=" text-white bg-[#35ab51] bg-green-print py-4">
                <th className="px-4 py-2">البيان</th>
                <th className="px-4 py-2">العدد</th>
                <th className="px-4 py-2">تكلفة الوحدة</th>
                <th className="px-4 py-2">التكلفة الإجمالية</th>
                <th className="px-4 py-2">ملاحظات</th>
              </tr>
            </thead>
            <tbody>
              {programCosts.map((cost, idx) => (
                <tr key={idx} className="border-b-2">
                  <td className="px-4 py-2">{cost.item || ""}</td>
                  <td className="px-4 py-2">{cost.quantity || 0}</td>
                  <td className="px-4 py-2">{cost.unitCost || 0}</td>
                  <td className="px-4 py-2">{cost.total || 0}</td>
                  <td className="px-4 py-2">{cost.notes || ""}</td>
                </tr>
              ))}
              <tr className="font-bold">
                <td
                  colSpan={3}
                  className="text-right px-4 py-2 text-white bg-[#35ab51] bg-green-prin"
                >
                  الإجمالي الكلي:
                </td>
                <td
                  colSpan={2}
                  className="px-4 py-2 text-white bg-[#35ab51] bg-green-prin"
                >
                  {totalCost.toLocaleString()} ريال
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* Signatures section */}
      <div className="flex items-center  flex-row justify-around align-middle  pt-8 border-t-2 border-gray-200">
        <div className="text-center ">
          <p className="font-semibold text-2xl text-gray-800">
            أعده / مدير التطوع
          </p>
          <p className="text-gray-700 text-xl">خالد بن حمدان الغامدي</p>
        </div>
        <div className="text-center">
          <p className="font-semibold text-2xl text-gray-800">
            المدير التنفيذي
          </p>
          <p className="text-gray-700 text-xl">سعد بن فالح القحطاني</p>
        </div>
      </div>

      {/* Footer contact info */}
      <div className="w-[30%] mr-auto h-[100px] flex flex-col items-end justify-end ">
        <div>
          <p className="text-[18px] text-green-900 flex justify-end items-center gap-2  ">
            @Rohammaa_sa
            <Twitter size={20} className=" text-green-900 " />
          </p>
          <p className="text-[18px] text-yellow-600 flex justify-end items-center gap-2  ">
            info@rohamaaksa.org
            <Mail size={20} className="text-yellow-600 " />
          </p>
        </div>
      </div>

      {/* Print styles */}
      <style>{`
        @media print {
          button, .no-print {
            display: none !important;
          }
          div[dir="rtl"] {
            box-shadow: none !important;
            border: none !important;
          }
          .print-yellow-bg, .bg-yellow-print {
            background-color: #d99800 !important;
            -webkit-print-color-adjust: exact;
            color-adjust: exact;
          }
          .bg-green-print {
            background-color: #35ab51 !important;
            -webkit-print-color-adjust: exact;
            color-adjust: exact;
          }
        }
      `}</style>
    </div>
  );
}
