"use client";

import { Button } from "@/components/ui/button";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Download, Copy, ChevronDown, RefreshCw } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getDayToken } from "@/api/attendance";

interface QrCodeTabsProps {
  campaignId: string;
  qrCodeUrl: string; // kept for backward-compat; not used directly
  campaignName: string;
  campaignRepetitionCount?: number;
  type: "rohamaa" | "health";
}

type QrAction = "checkin" | "checkout";

function buildAttendanceUrl(
  campaignId: string,
  day: number,
  action: QrAction,
  token: string | null
): string {
  const base =
    process.env.NEXT_PUBLIC_FRONTEND_URL || window.location.origin;
  const params = new URLSearchParams({
    day: String(day),
    action,
    ...(token ? { token } : {}),
  });
  return `${base}/attendance/${campaignId}?${params.toString()}`;
}

async function generateQrDataUrl(text: string): Promise<string> {
  const QRCode = (await import("qrcode")).default;
  return QRCode.toDataURL(text, { width: 300, margin: 2 });
}

async function downloadQrCard(opts: {
  url: string;
  campaignName: string;
  dayLabel: string;
  actionLabel: string;
  actionColor: string;
  filename: string;
}) {
  const QRCode = (await import("qrcode")).default;

  const tempCanvas = document.createElement("canvas");
  const qrSize = 300;
  await QRCode.toCanvas(tempCanvas, opts.url, {
    width: qrSize,
    margin: 2,
    color: { dark: "#000000", light: "#FFFFFF" },
  });

  const finalCanvas = document.createElement("canvas");
  finalCanvas.width = 520;
  finalCanvas.height = 700;
  const ctx = finalCanvas.getContext("2d")!;

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, finalCanvas.width, finalCanvas.height);

  const logo = new Image();
  logo.crossOrigin = "anonymous";

  const drawContent = (logoHeight = 0) => {
    const topPad = 30;
    const qrX = (finalCanvas.width - qrSize) / 2;
    const qrY = topPad + logoHeight + (logoHeight ? 30 : 0);

    if (logoHeight) {
      const logoWidth = 180;
      const lx = (finalCanvas.width - logoWidth) / 2;
      ctx.drawImage(logo, lx, topPad, logoWidth, logoHeight);
    }

    // Campaign name
    ctx.fillStyle = "#111827";
    ctx.font = "bold 22px Arial";
    ctx.textAlign = "center";
    ctx.fillText(opts.campaignName, finalCanvas.width / 2, qrY - 10);

    // Day label
    ctx.font = "18px Arial";
    ctx.fillStyle = "#6B7280";
    ctx.fillText(opts.dayLabel, finalCanvas.width / 2, qrY + 14);

    // QR code
    ctx.drawImage(tempCanvas, qrX, qrY + 26);

    // Action badge
    ctx.fillStyle = opts.actionColor;
    const badgeY = qrY + 26 + qrSize + 22;
    ctx.font = "bold 26px Arial";
    ctx.fillText(opts.actionLabel, finalCanvas.width / 2, badgeY);

    const url = finalCanvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.download = opts.filename;
    link.href = url;
    link.click();
    toast.success("تم تحميل رمز QR بنجاح");
  };

  logo.onload = () => {
    const logoWidth = 180;
    const ratio = logo.height / logo.width;
    drawContent(logoWidth * ratio);
  };
  logo.onerror = () => drawContent(0);
  logo.src = "/logo.png";
}

export function QrCodeTabs({
  campaignId,
  campaignName,
  campaignRepetitionCount = 1,
  type,
}: QrCodeTabsProps) {
  const [selectedDay, setSelectedDay] = useState(1);
  const [token, setToken] = useState<string | null>(null);
  const [tokenLoading, setTokenLoading] = useState(false);
  const [qrPreviews, setQrPreviews] = useState<{ checkin: string; checkout: string } | null>(null);

  const typeLabel = type === "rohamaa" ? "تطوع رحماء" : "التطوع الصحي";

  const fetchToken = useCallback(async () => {
    setToken(null);
    setQrPreviews(null);
    setTokenLoading(true);
    try {
      const result = await getDayToken(campaignId, selectedDay);
      setToken(result.token);
    } catch {
      toast.error("فشل في تحميل رمز الأمان. حاول مرة أخرى.");
    } finally {
      setTokenLoading(false);
    }
  }, [campaignId, selectedDay]);

  // Fetch token whenever day changes
  useEffect(() => {
    fetchToken();
  }, [fetchToken]);

  // Regenerate QR previews whenever token is ready
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    const load = async () => {
      const ciUrl = buildAttendanceUrl(campaignId, selectedDay, "checkin", token);
      const coUrl = buildAttendanceUrl(campaignId, selectedDay, "checkout", token);
      const [ci, co] = await Promise.all([generateQrDataUrl(ciUrl), generateQrDataUrl(coUrl)]);
      if (!cancelled) setQrPreviews({ checkin: ci, checkout: co });
    };
    load();
    return () => { cancelled = true; };
  }, [campaignId, selectedDay, token]);

  const handleDownload = async (action: QrAction) => {
    if (!token) return;
    const url = buildAttendanceUrl(campaignId, selectedDay, action, token);
    const isCheckin = action === "checkin";
    await downloadQrCard({
      url,
      campaignName,
      dayLabel: `اليوم ${selectedDay} — ${typeLabel}`,
      actionLabel: isCheckin ? "تسجيل الحضور" : "تسجيل الانصراف",
      actionColor: isCheckin ? "#16a34a" : "#2563eb",
      filename: `${campaignName}-يوم${selectedDay}-${isCheckin ? "حضور" : "انصراف"}-QR.png`,
    });
  };

  const handleCopy = async (action: QrAction) => {
    if (!token) return;
    const url = buildAttendanceUrl(campaignId, selectedDay, action, token);
    try {
      await navigator.clipboard.writeText(url);
      toast.success("تم نسخ الرابط بنجاح");
    } catch {
      toast.error("فشل في نسخ الرابط");
    }
  };

  const isLoading = tokenLoading || (!!token && !qrPreviews);

  return (
    <div className="w-full space-y-4" dir="rtl">
      {/* Day selector + refresh */}
      <div className="flex items-center gap-2">
        {campaignRepetitionCount > 1 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="flex-1 flex items-center justify-between gap-2">
                <span>اليوم {selectedDay}</span>
                <ChevronDown className="w-4 h-4 opacity-60" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-48" align="start">
              {Array.from({ length: campaignRepetitionCount }, (_, i) => i + 1).map((day) => (
                <DropdownMenuItem
                  key={day}
                  onSelect={() => setSelectedDay(day)}
                  className={selectedDay === day ? "font-bold" : ""}
                >
                  اليوم {day}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        <Button
          variant="outline"
          size="icon"
          title="تحديث الرمز"
          onClick={fetchToken}
          disabled={tokenLoading}
        >
          <RefreshCw className={`w-4 h-4 ${tokenLoading ? "animate-spin" : ""}`} />
        </Button>
      </div>

      {/* Check-in QR */}
      <div className="border rounded-lg p-3 space-y-2 bg-green-50">
        <p className="text-sm font-bold text-green-700 text-center">تسجيل الحضور — اليوم {selectedDay}</p>
        {isLoading ? (
          <div className="mx-auto w-[120px] h-[120px] bg-gray-100 animate-pulse rounded" />
        ) : qrPreviews ? (
          <img src={qrPreviews.checkin} alt="check-in QR" className="mx-auto w-[120px] h-[120px]" />
        ) : (
          <div className="mx-auto w-[120px] h-[120px] bg-red-50 rounded flex items-center justify-center">
            <span className="text-xs text-red-500 text-center px-2">تعذر تحميل الرمز</span>
          </div>
        )}
        <div className="flex gap-2">
          <Button size="sm" className="flex-1 gap-1 bg-green-600 hover:bg-green-700" onClick={() => handleDownload("checkin")} disabled={!token || isLoading}>
            <Download className="w-3 h-3" /> تحميل
          </Button>
          <Button size="sm" variant="outline" className="flex-1 gap-1" onClick={() => handleCopy("checkin")} disabled={!token || isLoading}>
            <Copy className="w-3 h-3" /> نسخ
          </Button>
        </div>
      </div>

      {/* Check-out QR */}
      <div className="border rounded-lg p-3 space-y-2 bg-blue-50">
        <p className="text-sm font-bold text-blue-700 text-center">تسجيل الانصراف — اليوم {selectedDay}</p>
        {isLoading ? (
          <div className="mx-auto w-[120px] h-[120px] bg-gray-100 animate-pulse rounded" />
        ) : qrPreviews ? (
          <img src={qrPreviews.checkout} alt="check-out QR" className="mx-auto w-[120px] h-[120px]" />
        ) : (
          <div className="mx-auto w-[120px] h-[120px] bg-red-50 rounded flex items-center justify-center">
            <span className="text-xs text-red-500 text-center px-2">تعذر تحميل الرمز</span>
          </div>
        )}
        <div className="flex gap-2">
          <Button size="sm" className="flex-1 gap-1 bg-blue-600 hover:bg-blue-700" onClick={() => handleDownload("checkout")} disabled={!token || isLoading}>
            <Download className="w-3 h-3" /> تحميل
          </Button>
          <Button size="sm" variant="outline" className="flex-1 gap-1" onClick={() => handleCopy("checkout")} disabled={!token || isLoading}>
            <Copy className="w-3 h-3" /> نسخ
          </Button>
        </div>
      </div>
    </div>
  );
}
