import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { QrCodeTabs } from "./QrCodeTabs";

interface AttendancePopoverProps {
  campaignId: string;
  qrCodeUrl: string;
  campaignName: string;
  campaignRepetitionCount?: number;
  type: "rohamaa" | "health";
}

export function AttendancePopover({
  campaignId,
  qrCodeUrl,
  campaignName,
  campaignRepetitionCount,
  type,
}: AttendancePopoverProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button className="font-bold">الحضور و الانصراف</Button>
      </PopoverTrigger>
      <PopoverContent className="w-[280px]" align="center">
        <QrCodeTabs
          campaignId={campaignId}
          qrCodeUrl={qrCodeUrl}
          campaignName={campaignName}
          campaignRepetitionCount={campaignRepetitionCount}
          type={type}
        />
      </PopoverContent>
    </Popover>
  );
}
