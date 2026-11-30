import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

export function ParticipantsPopover() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline">عرض </Button>
      </PopoverTrigger>
      <PopoverContent  className="w-80">
        <div dir="rtl" className="grid gap-4 text-right">
          {/* Title */}
          <div className="space-y-2">
            <h4 className="font-semibold leading-none ">أدوار المشاركين</h4>
            <p className="text-sm text-muted-foreground">
              قائمة بأدوار المشاركين في الحملة.
            </p>
          </div>
          {/* Dummy Data */}
          <div className="grid gap-2">
            <div className="space-y-1">
              <h5 className="font-medium">مسؤولين المبادرة:</h5>
              <ul className="list-disc list-inside text-sm text-muted-foreground">
                <li>أحمد علي</li>
                <li>فاطمة محمد</li>
              </ul>
            </div>
            <div className="space-y-1">
              <h5 className="font-medium">قائد الفريق:</h5>
              <ul className="list-disc list-inside text-sm text-muted-foreground">
                <li>د. خالد حسن</li>
              </ul>
            </div>
            <div className="space-y-1">
              <h5 className="font-medium">المشرفين:</h5>
              <ul className="list-disc list-inside text-sm text-muted-foreground">
                <li>سارة عبد الله</li>
                <li>محمد سعيد</li>
              </ul>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
