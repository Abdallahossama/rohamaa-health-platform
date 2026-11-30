"use client";

import { useState, useEffect, Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { toast } from "sonner";
import { AlertCircle, CheckCircle2, Loader2, LogIn, LogOut, ShieldAlert } from "lucide-react";

function AttendanceContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const campaignId = params.campaignId as string;

  const type = searchParams.get("type") as "rohamaa" | "health" | null;
  const dayParam = searchParams.get("day");
  const action = searchParams.get("action") as "checkin" | "checkout" | null;
  const token = searchParams.get("token");

  const dayNumber = dayParam ? parseInt(dayParam, 10) : 1;
  const isCheckIn = !action || action === "checkin";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [campaignInfo, setCampaignInfo] = useState<any>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  // Force light mode
  useEffect(() => {
    localStorage.setItem("theme", "light");
    document.documentElement.classList.remove("dark");
    document.documentElement.classList.add("light");
    document.documentElement.setAttribute("data-theme", "light");
  }, []);

  useEffect(() => {
    if (!token) return; // Don't bother fetching if token is missing
    const fetchCampaignInfo = async () => {
      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_BACKEND_API}/medical-campaigns/public/${campaignId}`
        );
        if (response.ok) {
          const data = await response.json();
          setCampaignInfo(data);
          if (data.status !== "قيد التنفيذ") {
            toast.error("هذه الحملة غير نشطة حالياً");
          }
        } else {
          toast.error("لم يتم العثور على الحملة");
        }
      } catch {
        toast.error("حدث خطأ أثناء تحميل معلومات الحملة");
      }
    };
    fetchCampaignInfo();
  }, [campaignId, token]);

  // Compute session date: campaign start date + (dayNumber - 1) days
  const computeSessionDate = (): string => {
    if (!campaignInfo?.date) return new Date().toISOString();
    try {
      // date may be "YYYY-MM-DD" or "YYYY-MM-DD - YYYY-MM-DD" (range) — take start
      const rawDate = String(campaignInfo.date).split(" - ")[0].trim();
      const start = new Date(rawDate);
      if (isNaN(start.getTime())) return new Date().toISOString();
      start.setDate(start.getDate() + (dayNumber - 1));
      return start.toISOString();
    } catch {
      return new Date().toISOString();
    }
  };

  const validateForm = () => {
    if (!name.trim()) {
      toast.error("يرجى إدخال الاسم");
      return false;
    }
    if (!email.trim()) {
      toast.error("يرجى إدخال البريد الإلكتروني");
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error("يرجى إدخال بريد إلكتروني صحيح");
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    setIsLoading(true);

    try {
      if (isCheckIn) {
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_BACKEND_API}/attendance/public/check-in`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              campaignId,
              name,
              email,
              dayNumber,
              sessionDate: computeSessionDate(),
              token,
            }),
          }
        );
        if (res.ok) {
          setIsSuccess(true);
          toast.success("تم تسجيل الحضور بنجاح");
        } else {
          const data = await res.json();
          toast.error(data.message || "فشل في تسجيل الحضور");
        }
      } else {
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_BACKEND_API}/attendance/public/check-out`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ campaignId, name, email, dayNumber, token }),
          }
        );
        if (res.ok) {
          setIsSuccess(true);
          toast.success("تم تسجيل الانصراف بنجاح");
        } else {
          const data = await res.json();
          toast.error(data.message || "فشل في تسجيل الانصراف");
        }
      }
    } catch {
      toast.error("حدث خطأ أثناء التسجيل");
    } finally {
      setIsLoading(false);
    }
  };

  // --- Guard: no token in URL ---
  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white p-4" dir="rtl">
        <Card className="w-full max-w-md shadow-lg border-2 border-red-200">
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 bg-red-500 rounded-full flex items-center justify-center mb-4">
              <ShieldAlert className="w-10 h-10 text-white" />
            </div>
            <CardTitle className="text-2xl text-gray-800">رمز الوصول غير صالح</CardTitle>
            <CardDescription className="text-gray-600">
              رمز الوصول غير صالح أو منتهي الصلاحية
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-gray-600 text-sm">
              يرجى مسح رمز QR الصحيح المعروض في مكان الحملة للتسجيل.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Success screen
  if (isSuccess) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white p-4">
        <Card className="w-full max-w-md shadow-lg border-2">
          <CardHeader className="text-center">
            <div
              className={`mx-auto w-16 h-16 rounded-full flex items-center justify-center mb-4 ${isCheckIn ? "bg-green-500" : "bg-blue-500"}`}
            >
              <CheckCircle2 className="w-10 h-10 text-white" />
            </div>
            <CardTitle className="text-2xl text-gray-800">تم التسجيل بنجاح!</CardTitle>
            <CardDescription className="text-gray-600">
              {isCheckIn
                ? "شكراً لك على حضورك في الحملة"
                : "شكراً لك على مشاركتك في الحملة"}
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center space-y-3">
            <div className="text-gray-700 font-semibold">
              <span
                className={`text-white px-2 py-1 rounded-full text-sm mr-2 ${isCheckIn ? "bg-green-500" : "bg-blue-500"}`}
              >
                اليوم {dayNumber}
              </span>
              {campaignInfo?.campaignName}
            </div>
            {type && (
              <div className="text-md font-bold text-green-600">
                {type === "rohamaa" ? "تطوع رحماء" : "التطوع الصحي"}
              </div>
            )}
            <p className="text-sm text-gray-600">
              {isCheckIn
                ? "تم تسجيل حضورك بنجاح. نتمنى لك يوماً موفقاً!"
                : "تم تسجيل انصرافك بنجاح. نتطلع لرؤيتك في المرة القادمة!"}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Campaign not active
  if (campaignInfo && campaignInfo.status !== "قيد التنفيذ") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white p-4">
        <Card className="w-full max-w-md shadow-lg border-2 border-red-200">
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 bg-red-500 rounded-full flex items-center justify-center mb-4">
              <AlertCircle className="w-10 h-10 text-white" />
            </div>
            <CardTitle className="text-2xl text-gray-800">الحملة غير نشطة</CardTitle>
            <CardDescription className="text-gray-600">
              لا يمكن التسجيل في هذه الحملة حالياً
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-gray-700">
              حالة الحملة:{" "}
              <strong className="text-red-600">{campaignInfo?.status || "غير معروف"}</strong>
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Main form
  const accentColor = isCheckIn ? "bg-green-600 hover:bg-green-700" : "bg-blue-600 hover:bg-blue-700";
  const borderColor = isCheckIn ? "border-green-200" : "border-blue-200";
  const badgeColor = isCheckIn ? "bg-green-500" : "bg-blue-500";
  const ActionIcon = isCheckIn ? LogIn : LogOut;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4" dir="rtl">
      <Card className={`w-full max-w-2xl shadow-lg border-2 ${borderColor}`}>
        <CardHeader className="text-center bg-white">
          <div className="flex justify-center mb-2">
            <span className={`inline-flex items-center gap-2 text-white text-sm font-bold px-3 py-1 rounded-full ${badgeColor}`}>
              <ActionIcon className="w-4 h-4" />
              {isCheckIn ? "تسجيل الحضور" : "تسجيل الانصراف"}
            </span>
          </div>
          <CardTitle className="text-2xl text-gray-800">
            {isCheckIn ? "تسجيل الحضور" : "تسجيل الانصراف"}
          </CardTitle>
          <CardDescription className="text-gray-600 space-y-2">
            <div className="text-lg font-semibold text-gray-800">
              <span className={`text-white px-2 py-1 rounded-full text-sm mr-2 ${badgeColor}`}>
                اليوم {dayNumber}
              </span>
              {campaignInfo?.campaignName || "جاري التحميل..."}
            </div>
            {type && (
              <div className="text-md font-bold text-green-600">
                {type === "rohamaa" ? "تطوع رحماء" : "التطوع الصحي"}
              </div>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="bg-white pt-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-gray-700">
                الاسم الكامل *
              </Label>
              <Input
                id="name"
                type="text"
                placeholder="أدخل اسمك الكامل"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isLoading}
                className="text-right bg-white border-gray-300"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email" className="text-gray-700">
                البريد الإلكتروني *
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="example@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
                className="bg-white border-gray-300"
                dir="ltr"
              />
            </div>

            <Button
              type="submit"
              className={`w-full text-white ${accentColor}`}
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                  جاري التسجيل...
                </>
              ) : isCheckIn ? (
                "تسجيل الحضور"
              ) : (
                "تسجيل الانصراف"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export default function AttendancePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">جاري التحميل...</div>
        </div>
      }
    >
      <AttendanceContent />
    </Suspense>
  );
}
