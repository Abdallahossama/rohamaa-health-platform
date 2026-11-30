import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import logo from "../../../../../public/logo.png";

interface QrCodePopUpProps {
  campaignId: string;
  campaignName: string;
  campaignRepetitionCount: number;
}

export function QrCodePopUp({
  campaignId,
  campaignName,
  campaignRepetitionCount,
}: QrCodePopUpProps) {
  const [isOpen, setIsOpen] = useState(false);

  // The URL you want to encode
  const campaignUrl = `${
    process.env.NEXT_PUBLIC_FRONTEND_URL || "http://localhost:3000"
  }/register/${campaignId}`;

  // Download handler
  const handleDownload = () => {
    const qrCanvas = document.getElementById(
      "campaign-qr-canvas"
    ) as HTMLCanvasElement;
  
    if (!qrCanvas) return;
  
    const combinedCanvas = document.createElement("canvas");
    const ctx = combinedCanvas.getContext("2d");
    if (!ctx) return;
  
    const scale = 4;
  
    // layout constants
    const paddingTop = 40;
    const gap = 30; // equal spacing between logo, text, QR
  
    const textFontSize = 20;
    const logoTargetWidth = 120;
  
    // temporary image to measure QR and logo stack
    const img = new Image();
    img.src = (logo as any).src ?? (logo as any);
  
    img.onload = () => {
      // logo aspect ratio preserved
      const logoHeight = (img.height / img.width) * logoTargetWidth;
  
      // text height approx
      const textHeight = textFontSize + 10;
  
      // total height calculation
      const totalHeightStack =
        logoHeight + gap + textHeight + gap + qrCanvas.height;
  
      const canvasWidth = qrCanvas.width + 120; // margin on sides
  
      combinedCanvas.width = canvasWidth * scale;
      combinedCanvas.height = (paddingTop + totalHeightStack + 40) * scale;
  
      ctx.scale(scale, scale);
  
      // background
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(
        0,
        0,
        combinedCanvas.width / scale,
        combinedCanvas.height / scale
      );
  
      // center X
      const centerX = (combinedCanvas.width / scale) / 2;
  
      // -------- STACK LAYOUT --------
  
      // 1) LOGO
      const logoX = centerX - logoTargetWidth / 2;
      const logoY = paddingTop;
  
      ctx.drawImage(img, logoX, logoY, logoTargetWidth, logoHeight);
  
      // 2) TEXT
      const textY = logoY + logoHeight + gap + textHeight / 2;
  
      ctx.fillStyle = "#000";
      ctx.font = `bold ${textFontSize}px Arial`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
  
      ctx.fillText(
        `${campaignName} ${campaignRepetitionCount}`,
        centerX,
        textY
      );
  
      // 3) QR
      const qrY = textY + textHeight / 2 + gap;
      const qrX = centerX - qrCanvas.width / 2;
  
      ctx.drawImage(qrCanvas, qrX, qrY);
  
      // download
      const url = combinedCanvas.toDataURL("image/png", 1.0);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${campaignName}-qr-code.png`;
      link.click();
    };
  };
  
  
  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button variant={"default"} className="font-bold">
          عرض
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-50">
        <div className="flex flex-col gap-4 text-right">
          <h4 className="font-semibold leading-none text-center">
            رمز الاستجابة الحملة
          </h4>
          <div className="relative aspect-square w-full flex items-center justify-center">
            <QRCodeCanvas
              id="campaign-qr-canvas"
              value={campaignUrl}
              size={200}
              includeMargin
              bgColor="#fff"
              fgColor="#000"
              level="H"
            />
          </div>
          <Button
            className="text-white font-semibold mx-auto"
            onClick={handleDownload}
          >
            تحميل
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
