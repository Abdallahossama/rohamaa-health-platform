"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Mail, Twitter } from "lucide-react";
import {
  fetchEndReportByCampaignId,
  fetchEndReportImages,
} from "@/api/endReports";

// Define labels for the form fields in Arabic
const LABELS: Record<string, string> = {
  campaignName: "اسم الفعالية",
  region: "النطاق التنفيذي",
  strategicGoal: "الارتباط بالاستراتيجي",
  executionDate: "التاريخ",
  operationalPlan: "الارتباط بالخطة التشغيلية",
  executionDuration: "مدة التنفيذ (يوم)",
  mainGoal: "الهدف الرئيس",
  volunteersCount: "عدد المتطوعين المشاركين",
  detailedGoals: "الأهداف التفصيلية",
  executionLocation: "موقع  تنفيذ الفعالية",
  executedActivities: "أهم الأنشطة التي تم تنفيذها",
  mainPartner: "الشريك الرئيس",
};

export default function EndReportPrintPage() {
  const { reportId } = useParams();
  const [formData, setFormData] = useState<any>(null);
  const [reportImages, setReportImages] = useState<any[]>([]);
  const searchParams = new URLSearchParams(window.location.search);
  const repetitionCount = searchParams.get("repetitionCount");

  useEffect(() => {
    const campaignId = Array.isArray(reportId) ? reportId[0] : reportId;
    if (!campaignId) return;

    const fetchReportData = async () => {
      try {
        const data = await fetchEndReportByCampaignId(campaignId);
        if (data.success) {
          setFormData(data.data);
        }
      } catch (error) {
        console.error("Failed to fetch report data:", error);
      }
    };

    const fetchImages = async () => {
      try {
        const data = await fetchEndReportImages(campaignId);

        if (data.success) {
          setReportImages(data.images);
        }
      } catch (error) {
        console.error("Failed to fetch images:", error);
      }
    };

    const loadData = async () => {
      await Promise.all([fetchReportData(), fetchImages()]);
      setTimeout(() => window.print(), 650);
    };

    loadData();
  }, [reportId]);

  // Show loading message if formData is not yet available
  if (!formData)
    return <div className="text-center text-lg mt-10">...جاري التحميل</div>;

  return (
    <div
      dir="rtl"
      className="w-full p-4 sm:p-8 mx-auto flex flex-col justify-between gap-2 bg-white shadow-lg rounded-lg md:max-w-4xl lg:max-w-6xl"
    >
      {/* Header section with title and logos */}
      <div className="flex flex-col items-center mb-8 border-2 px-3 sm:px-5 border-gray-300 py-2">
        <div className="flex sm:flex-row justify-between w-full items-center align-middle gap-4 sm:gap-0">
          <div className="w-full sm:w-[30%] text-center sm:text-right flex flex-col align-middle">
            <p className="text-gray-600 text-[12px] font-semibold">
              المملكة العربية السعودية
            </p>
            <p className="text-gray-600 text-[12px] font-semibold">
              المركز الوطني لتنمية القطاع غير الربحي
              <br /> جمعية رحماء الصحية | ترخيص: 1330
            </p>
          </div>
          <img
            src="/logo.png" // Placeholder image URL
            alt="Right Logo"
            className="w-32 sm:w-40 object-contain rounded grid-cols-2-fr"
            onError={(e) =>
              (e.currentTarget.src =
                "https://placehold.co/100x50/E0F2F7/000000?text=Logo")
            } // Fallback
          />
          <div className="w-[30%] flex justify-center sm:justify-start">
            <div>
              <p className="text-[14px] sm:text-[18px] text-green-900 flex justify-end items-center gap-2">
                @Rohammaa_sa
                <Twitter size={16} className=" text-green-900" />
              </p>
              <p className="text-[14px] sm:text-[18px] text-yellow-600 flex justify-end items-center gap-2">
                info@rohamaaksa.org
                <Mail size={16} className=" text-yellow-600" />
              </p>
            </div>
          </div>
        </div>
      </div>
      <h1 className=" font-bold text-center text-3xl bg-[#d99800] py-3 px-5 mb-8 rounded-lg shadow-md text-white print-yellow-bg">
        {formData.campaignName}
        {repetitionCount ? ` (${repetitionCount}) ` : ""}
      </h1>
      {/* Main content section with form data */}
      <div className="grid grid-cols-1 md:grid-cols-2 mb-8">
        {Object.entries(LABELS).map(([key, label]) => (
          <div
            key={key}
            className="flex items-start gap-3 border-black  " // Tailwind classes for each field row
          >
            <span className="h-[100%] min-w-[210px] font-semibold text-[15px]  text-base text-right py-3 pr-2 text-white bg-[#d99800] flex items-center  print-yellow-bg">
              {label}:
            </span>
            <span className=" text-base py-3 font-semibold text-[15px]  text-gray-900 whitespace-pre-line flex items-center text-right w-fit">
              {formData[key]}
            </span>
          </div>
        ))}
        <div
          className="flex items-start gap-3 border-black  " // Tailwind classes for each field row
        >
          <span className="h-[100%] min-w-[210px] font-semibold text-[15px]  text-base text-right py-3 pr-2 fe text-white bg-[#d99800] flex items-center print-yellow-bg">
            عدد المستفيدين
          </span>
          <span className=" text-base py-3 font-semibold text-[15px]  text-gray-900 whitespace-pre-line text-right w-fit">
            <p> مستفيد من الفحوصات : {formData.testsCount}</p>
            <p> مستفيد : {formData.beneficiariesCount}</p>
            <p>الإجمالي :{formData.total}</p>
          </span>
        </div>
      </div>

      {/* Images section */}
      <div className="my-8">
        <div className="flex   items-center justify-around gap-4">
          {reportImages.length > 0 &&
            reportImages.map((img, i) => (
              <div
                key={i}
                className="bg-gray-100 rounded-lg overflow-hidden shadow-md"
              >
                <img
                  src={img.imageBase64 || img.imageUrl}
                  alt={`صورة التقرير ${i + 1}`}
                  className="w-[280px] h-[230px] sm:w-[300px] sm:h-[250px] object-cover rounded-t-lg"
                  onError={(e) =>
                    (e.currentTarget.src = `https://placehold.co/400x250/A7D9F7/000000?text=Image+${
                      i + 1
                    }`)
                  }
                />
              </div>
            ))}
        </div>
      </div>

      {/* Google Drive Link section - Fixed for PDF printing */}
      {formData?.googleDriveLink && formData.googleDriveLink.trim() && (
        <div className="my-8">
          <a
            href={formData.googleDriveLink}
            target="_blank"
            rel="noopener noreferrer"
            className="block text-center text-xl font-bold mx-auto w-[60%] bg-[#d99800] text-white py-4 rounded-lg print-yellow-bg hover:bg-[#c48800] no-underline"
            style={{ textDecoration: "none" }}
          >
            رابط Google Drive
          </a>
        </div>
      )}

      {/* Signature section */}
      <div className="flex sm:flex-row items-center justify-around align-middle gap-6 sm:gap-0 pt-8 border-t-2 border-gray-200">
        <div className="text-center">
          <p className="font-semibold text-xl sm:text-2xl text-gray-800">
            أعده / مدير التطوع
          </p>
          <p className="text-gray-700 text-lg sm:text-xl">
            خالد بن حمدان الغامدي
          </p>
        </div>
        <div className="text-center">
          <p className="font-semibold text-xl sm:text-2xl text-gray-800">
            المدير التنفيذي
          </p>
          <p className="text-gray-700 text-lg sm:text-xl">
            سعد بن فالح القحطاني
          </p>
        </div>
      </div>

      {/* Print-specific styles (no-print utility class) */}
      <style>{`
  @media print {
    button, .no-print {
      display: none !important;
    }
    div[dir="rtl"] {
      box-shadow: none !important;
      border: none !important;
    }
    /* Add this for the yellow background */
    .print-yellow-bg {
      background-color: #d99800 !important;
      -webkit-print-color-adjust: exact; /* For WebKit browsers */
      color-adjust: exact; /* Standard */
      print-color-adjust: exact; /* Future standard */
    }
    /* Make links visible and preserve URLs in PDF */


  }
`}</style>
    </div>
  );
}
