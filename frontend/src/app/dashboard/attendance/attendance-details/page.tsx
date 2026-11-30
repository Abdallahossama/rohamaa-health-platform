"use client";

import * as React from "react";
import { Suspense } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SiteHeader } from "@/components/site-header";
import {
  IconUser,
  IconMail,
  IconLogin,
  IconLogout,
  IconArrowLeft,
  IconCalendar,
  IconCheck,
  IconX,
} from "@tabler/icons-react";
import { useSearchParams } from "next/navigation";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  getAttendanceGroupedByDay,
  getPersonAttendanceHistory,
  checkOutVolunteer,
  DayGroup,
  Attendance,
} from "@/api/attendance";
import { fetchMedicalCampaignById } from "@/api/awareness-campaigns";
import { toast } from "sonner";
import { ChevronDown, Users, CalendarDays } from "lucide-react";
import { useAuthContext } from "@/context/AuthContext";

interface CampaignInfo {
  _id: string;
  campaignName: string;
  campaignRepetitionCount: number;
  date: string;
  executionLocation: string;
}

export default function AttendanceDetails() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <AttendanceContent />
    </Suspense>
  );
}

function parseDate(dateString: string): Date | null {
  if (!dateString || dateString === "Invalid Date" || dateString === "undefined") return null;
  try {
    const date = new Date(dateString);
    if (!isNaN(date.getTime())) return date;
    const parts = dateString.split(/[-/]/);
    if (parts.length === 3) {
      const d = new Date(
        parseInt(parts[2]),
        parseInt(parts[1]) - 1,
        parseInt(parts[0])
      );
      if (!isNaN(d.getTime())) return d;
    }
    return null;
  } catch {
    return null;
  }
}

function formatDateTime(dateString: string | null | undefined) {
  if (!dateString) return "-";
  const date = parseDate(dateString);
  if (!date) return "-";
  return date.toLocaleTimeString("ar-SA", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function formatDate(dateString: string) {
  const date = parseDate(dateString);
  if (!date) return dateString;
  return date.toLocaleDateString("ar-SA", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function AttendanceContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user } = useAuthContext();
  const isAdmin = user?.role === "admin";
  const campaignId = searchParams.get("id");
  const type = searchParams.get("type") as "rohamaa" | "health" | null;

  const [campaignInfo, setCampaignInfo] = React.useState<CampaignInfo | null>(null);
  const [groupedDays, setGroupedDays] = React.useState<DayGroup[]>([]);
  const [selectedDay, setSelectedDay] = React.useState<number>(1);
  const [isLoading, setIsLoading] = React.useState(true);

  // By-person state
  const [personEmail, setPersonEmail] = React.useState("");
  const [personHistory, setPersonHistory] = React.useState<Attendance[] | null>(null);
  const [personLoading, setPersonLoading] = React.useState(false);

  const title =
    type === "health"
      ? "تفاصيل حضور وانصراف التطوع الصحي"
      : "تفاصيل حضور وانصراف تطوع رحماء";

  // Load campaign info + grouped attendance
  React.useEffect(() => {
    if (!campaignId) return;
    const fetchData = async () => {
      try {
        setIsLoading(true);
        const [campaign, grouped] = await Promise.all([
          fetchMedicalCampaignById(campaignId),
          getAttendanceGroupedByDay(campaignId),
        ]);
        setCampaignInfo({
          _id: campaign._id!,
          campaignName: campaign.campaignName,
          campaignRepetitionCount: campaign.campaignRepetitionCount || 1,
          date: campaign.date,
          executionLocation: campaign.executionLocation,
        });
        // Filter by type
        const filtered: DayGroup[] = grouped.map((g) => ({
          ...g,
          records: g.records.filter((r) => !type || r.type === type),
          total: g.records.filter((r) => !type || r.type === type).length,
          checkedOut: g.records.filter((r) => (!type || r.type === type) && r.checkOut).length,
        }));
        setGroupedDays(filtered);
        if (filtered.length > 0) setSelectedDay(filtered[0].dayNumber);
      } catch (error: any) {
        toast.error("فشل في تحميل بيانات الحضور");
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [campaignId, type]);

  const currentDayRecords: Attendance[] = React.useMemo(() => {
    const group = groupedDays.find((g) => g.dayNumber === selectedDay);
    return group?.records ?? [];
  }, [groupedDays, selectedDay]);

  // All unique people who attended (derived from all grouped records)
  const allPeople = React.useMemo(() => {
    const map = new Map<string, string>(); // email → name
    for (const g of groupedDays) {
      for (const r of g.records) {
        const email = r.volunteerInfo?.email;
        const name = r.volunteerInfo?.name;
        if (email && !map.has(email)) map.set(email, name || email);
      }
    }
    return Array.from(map.entries()).map(([email, name]) => ({ email, name }));
  }, [groupedDays]);

  // All day numbers (from campaign info or grouped data)
  const allDayNumbers = React.useMemo(() => {
    if (!campaignInfo) return groupedDays.map((g) => g.dayNumber);
    return Array.from({ length: campaignInfo.campaignRepetitionCount }, (_, i) => i + 1);
  }, [campaignInfo, groupedDays]);

  // Manual checkout
  const handleManualCheckout = async (record: Attendance) => {
    if (!record._id) return;
    try {
      await checkOutVolunteer(record._id);
      toast.success(`تم تسجيل انصراف ${record.volunteerInfo?.name || record._id}`);
      // Refresh grouped data
      if (!campaignId) return;
      const grouped = await getAttendanceGroupedByDay(campaignId);
      const filtered: DayGroup[] = grouped.map((g) => ({
        ...g,
        records: g.records.filter((r) => !type || r.type === type),
        total: g.records.filter((r) => !type || r.type === type).length,
        checkedOut: g.records.filter((r) => (!type || r.type === type) && r.checkOut).length,
      }));
      setGroupedDays(filtered);
    } catch (error: any) {
      toast.error("فشل في تسجيل الانصراف: " + error.message);
    }
  };

  // Search person history
  const handlePersonSearch = async () => {
    if (!personEmail.trim() || !campaignId) return;
    setPersonLoading(true);
    try {
      const history = await getPersonAttendanceHistory(campaignId, personEmail.trim());
      setPersonHistory(history.filter((r) => !type || r.type === type));
    } catch (error: any) {
      toast.error("فشل في تحميل السجل: " + error.message);
    } finally {
      setPersonLoading(false);
    }
  };

  // Compute per-day attendance grid for a given email
  const getPersonDayGrid = (email: string) => {
    return allDayNumbers.map((day) => {
      const group = groupedDays.find((g) => g.dayNumber === day);
      const record = group?.records.find((r) => r.volunteerInfo?.email === email);
      return { day, record };
    });
  };

  return (
    <>
      <SiteHeader title={title} />
      <div className="mx-auto w-[95%] mt-5" dir="rtl">
        {/* Top bar */}
        <div className="flex justify-between items-center mb-4">
          <Button variant="outline" onClick={() => router.back()} className="flex items-center gap-2">
            الرجوع
            <IconArrowLeft size={18} className="rotate-180" />
          </Button>

          {/* Campaign summary chips */}
          {campaignInfo && (
            <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">{campaignInfo.campaignName}</span>
              <span>|</span>
              <span className="flex items-center gap-1">
                <IconCalendar size={14} />
                {formatDate(campaignInfo.date)}
              </span>
              <span>|</span>
              <span className="flex items-center gap-1">
                <Users size={14} />
                {campaignInfo.campaignRepetitionCount} أيام
              </span>
            </div>
          )}
        </div>

        <Tabs defaultValue="by-day" dir="rtl" className="w-full">
          <TabsList className="mb-4">
            <TabsTrigger value="by-day" className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4" />
              عرض حسب اليوم
            </TabsTrigger>
            <TabsTrigger value="by-person" className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              عرض حسب الشخص
            </TabsTrigger>
          </TabsList>

          {/* ── TAB 1: BY DAY ───────────────────────────────────── */}
          <TabsContent value="by-day">
            <div className="flex items-center gap-4 mb-4">
              {/* Day selector */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="flex items-center gap-2">
                    اليوم {selectedDay}
                    <ChevronDown className="w-4 h-4 opacity-60" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  {allDayNumbers.map((day) => {
                    const group = groupedDays.find((g) => g.dayNumber === day);
                    return (
                      <DropdownMenuItem
                        key={day}
                        onSelect={() => setSelectedDay(day)}
                        className={selectedDay === day ? "font-bold" : ""}
                      >
                        اليوم {day}
                        {group && (
                          <span className="mr-2 text-xs text-muted-foreground">
                            ({group.total} حضر، {group.checkedOut} انصرف)
                          </span>
                        )}
                      </DropdownMenuItem>
                    );
                  })}
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Day summary badges */}
              {(() => {
                const group = groupedDays.find((g) => g.dayNumber === selectedDay);
                if (!group) return null;
                return (
                  <div className="flex gap-2">
                    <Badge variant="secondary">{group.total} حضر</Badge>
                    <Badge variant="outline">{group.checkedOut} انصرف</Badge>
                    <Badge variant="destructive">
                      {group.total - group.checkedOut} لم ينصرف
                    </Badge>
                    {group.sessionDate && (
                      <Badge variant="outline" className="text-muted-foreground">
                        {formatDate(group.sessionDate)}
                      </Badge>
                    )}
                  </div>
                );
              })()}
            </div>

            <div className="rounded-md border">
              <Table dir="rtl">
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-right pr-4">
                      <div className="flex items-center gap-2">
                        <IconUser size={16} /> الاسم
                      </div>
                    </TableHead>
                    <TableHead className="text-right pr-4">
                      <div className="flex items-center gap-2">
                        <IconMail size={16} /> البريد الإلكتروني
                      </div>
                    </TableHead>
                    <TableHead className="text-center">
                      <div className="flex items-center justify-center gap-2">
                        <IconLogin size={16} /> وقت الحضور
                      </div>
                    </TableHead>
                    <TableHead className="text-center">
                      <div className="flex items-center justify-center gap-2">
                        <IconLogout size={16} /> وقت الانصراف
                      </div>
                    </TableHead>
                    {isAdmin && <TableHead className="text-center">إجراء</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8">جاري التحميل...</TableCell>
                    </TableRow>
                  ) : currentDayRecords.length > 0 ? (
                    currentDayRecords.map((record) => (
                      <TableRow key={record._id}>
                        <TableCell className="text-right pr-4">
                          {record.volunteerInfo?.name || "-"}
                        </TableCell>
                        <TableCell className="text-right pr-4" dir="ltr">
                          {record.volunteerInfo?.email || "-"}
                        </TableCell>
                        <TableCell className="text-center font-mono">
                          {formatDateTime(record.checkIn)}
                        </TableCell>
                        <TableCell className="text-center font-mono">
                          {record.checkOut ? (
                            formatDateTime(record.checkOut)
                          ) : (
                            <span className="text-amber-500 text-sm">لم ينصرف</span>
                          )}
                        </TableCell>
                        {isAdmin && (
                          <TableCell className="text-center">
                            {!record.checkOut && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-blue-600 border-blue-300 hover:bg-blue-50 gap-1"
                                onClick={() => handleManualCheckout(record)}
                              >
                                <IconLogout size={14} />
                                انصراف يدوي
                              </Button>
                            )}
                          </TableCell>
                        )}
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                        لا توجد سجلات حضور لهذا اليوم
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          {/* ── TAB 2: BY PERSON ────────────────────────────────── */}
          <TabsContent value="by-person">
            {/* Single-person history search */}
            <div className="flex gap-2 mb-6">
              <Input
                dir="ltr"
                placeholder="ابحث بالبريد الإلكتروني..."
                value={personEmail}
                onChange={(e) => setPersonEmail(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handlePersonSearch()}
                className="max-w-sm"
              />
              <Button onClick={handlePersonSearch} disabled={personLoading}>
                {personLoading ? "جاري البحث..." : "بحث"}
              </Button>
              {personHistory !== null && (
                <Button
                  variant="ghost"
                  onClick={() => { setPersonHistory(null); setPersonEmail(""); }}
                >
                  مسح
                </Button>
              )}
            </div>

            {/* Single-person result */}
            {personHistory !== null && (
              <div className="mb-8 rounded-md border p-4">
                <p className="font-semibold mb-3 text-sm">
                  سجل{" "}
                  <span className="text-blue-600" dir="ltr">
                    {personEmail}
                  </span>{" "}
                  — حضر {personHistory.length} من {allDayNumbers.length} يوم
                </p>
                <div className="flex flex-wrap gap-3">
                  {allDayNumbers.map((day) => {
                    const record = personHistory.find((r) => r.dayNumber === day);
                    return (
                      <div
                        key={day}
                        className={`border rounded-lg px-3 py-2 text-sm text-center min-w-[90px] ${
                          record
                            ? "border-green-300 bg-green-50"
                            : "border-gray-200 bg-gray-50 opacity-60"
                        }`}
                      >
                        <p className="font-semibold mb-1">اليوم {day}</p>
                        {record ? (
                          <>
                            <p className="text-xs text-green-700">
                              ✓ {formatDateTime(record.checkIn)}
                            </p>
                            <p className="text-xs text-blue-600">
                              {record.checkOut
                                ? `↩ ${formatDateTime(record.checkOut)}`
                                : "لم ينصرف"}
                            </p>
                          </>
                        ) : (
                          <p className="text-xs text-muted-foreground">غائب</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* All-people grid */}
            {isLoading ? (
              <p className="text-center py-8 text-muted-foreground">جاري التحميل...</p>
            ) : allPeople.length > 0 ? (
              <div className="rounded-md border overflow-x-auto">
                <Table dir="rtl">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right pr-4 whitespace-nowrap">الاسم</TableHead>
                      <TableHead className="text-right pr-4 whitespace-nowrap">البريد الإلكتروني</TableHead>
                      <TableHead className="text-center whitespace-nowrap">
                        إجمالي الأيام
                      </TableHead>
                      {allDayNumbers.map((day) => (
                        <TableHead key={day} className="text-center whitespace-nowrap">
                          اليوم {day}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {allPeople.map(({ email, name }) => {
                      const grid = getPersonDayGrid(email);
                      const attended = grid.filter((g) => g.record).length;
                      return (
                        <TableRow key={email}>
                          <TableCell className="text-right pr-4 font-medium">{name}</TableCell>
                          <TableCell className="text-right pr-4 text-sm text-muted-foreground" dir="ltr">
                            {email}
                          </TableCell>
                          <TableCell className="text-center">
                            <span className="font-bold text-green-700">
                              {attended}/{allDayNumbers.length}
                            </span>
                          </TableCell>
                          {grid.map(({ day, record }) => (
                            <TableCell key={day} className="text-center">
                              {record ? (
                                <div className="flex flex-col items-center gap-0.5">
                                  <IconCheck size={16} className="text-green-600" />
                                  {!record.checkOut && (
                                    <span className="text-[10px] text-amber-500">لم ينصرف</span>
                                  )}
                                </div>
                              ) : (
                                <IconX size={16} className="text-gray-300 mx-auto" />
                              )}
                            </TableCell>
                          ))}
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <p className="text-center py-8 text-muted-foreground">
                لا توجد سجلات حضور لهذه الحملة
              </p>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}
