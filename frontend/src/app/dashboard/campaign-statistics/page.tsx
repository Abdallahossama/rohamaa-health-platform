"use client";

import * as React from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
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
  IconCalendar,
  IconMapPin,
  IconUsers,
  IconSortAscending,
  IconSortDescending,
  IconChartBar,
  IconClipboardCheck,
  IconArchive,
} from "@tabler/icons-react";
import { Supporter } from "../awareness-campaigns/components/CampaignsFormDialog/components/SupportersMultiSelect";
import { useRouter } from "next/navigation";
import { fetchFinishedMedicalCampaigns } from "@/api/awareness-campaigns"; // <-- import API function
import { useRowsPerPage } from "@/hooks/useRowsPerPage";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";
import { MoreHorizontal, ChevronLeft, ChevronRight } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";



export type Campaign = {
  id: string;
  campaignName: string;
  campaignRepetitionCount?: number; // Add repetition count
  date: string;
  location: string;
  region: string;
  participants: string;
  qrCode: string;
  city: string;
  status: string;
  archived?: boolean; // <-- add archived flag
};

export default function AwarenessCampaigns() {
  const [campaignsData, setCampaignsData] = React.useState<
    (Campaign & { supporters: Supporter[] })[]
  >([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [sortField, setSortField] = React.useState<keyof Campaign>("date");
  const [sortDirection, setSortDirection] = React.useState<"asc" | "desc">(
    "asc"
  );
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedYear, setSelectedYear] = React.useState<string>("all");
  const { rowsPerPage, setRowsPerPage, isLoaded } = useRowsPerPage();
  const [currentPage, setCurrentPage] = React.useState(1);
  const router = useRouter();

  // Generate years array starting from 2025 up to current year
  const years = React.useMemo(() => {
    const currentYear = new Date().getFullYear();
    const startYear = 2025;
    const yearsArr = [];
    for (let year = startYear; year <= currentYear + 1; year++) {
      if (year > currentYear) break;
      yearsArr.push(year.toString());
    }
    return yearsArr.reverse(); // Show newest years first
  }, []);

  // Fetch finished campaigns from API
  React.useEffect(() => {
    setLoading(true);
    setError(null);
    fetchFinishedMedicalCampaigns()
      .then((data) => {
        // Map API response to local Campaign structure
        const mapped = data.map((item: any) => ({
          id: item.id ?? item._id ?? "", // fallback for id
          campaignName: item.campaignName ?? "",
          campaignRepetitionCount: item.campaignRepetitionCount ?? 1, // Add repetition count
          date: item.date ?? "",
          location: item.location ?? item.executionLocation ?? "",
          region: item.region ?? "",
          city: item.city ?? "",
          participants: item.participants ?? "",
          qrCode: item.qrCode ?? "",
          status: item.status ?? "",
          supporters: item.supporters ?? [],
        }));
        setCampaignsData(mapped);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message || "حدث خطأ أثناء جلب البيانات");
        setLoading(false);
      });
  }, []);

  // Archive handler
  const handleArchive = (id: string, archived: boolean) => {
    setCampaignsData((prev) =>
      prev.map((c) => (c.id === id ? { ...c, archived } : c))
    );
    // Optionally, send archive/unarchive to backend here
  };

  // Helper to extract the start date from a date string like "2025-05-10 - 2025-05-15" or "2025-05-10 to 2025-05-15"
  function getStartDate(dateStr: string): Date {
    // Support both " - " and " to " as separators
    let start = dateStr;
    if (dateStr.includes(" - ")) {
      start = dateStr.split(" - ")[0].trim();
    } else if (dateStr.includes("to")) {
      start = dateStr.split("to")[0].trim();
    }
    return new Date(start);
  }

  // Filter, search, sort, and year logic
  const filteredData = React.useMemo(() => {
    const completedCampaigns = campaignsData.filter(
      (campaign) =>
        campaign.status === "تمت" &&
        !campaign.archived &&
        (selectedYear === "all" || campaign.date.startsWith(selectedYear))
    );
    const filtered = completedCampaigns.filter((campaign) => {
      const nameMatch = campaign.campaignName
        .toLowerCase()
        .includes(searchQuery.toLowerCase());
      return nameMatch;
    });
    return filtered.sort((a, b) => {
      if (sortField === "date") {
        // Sort by start date (first date in the range)
        const dateA = getStartDate(a.date).getTime();
        const dateB = getStartDate(b.date).getTime();
        return sortDirection === "asc" ? dateA - dateB : dateB - dateA;
      }
      return 0;
    });
  }, [campaignsData, searchQuery, sortField, sortDirection, selectedYear]);

  // Pagination logic
  const totalRows = filteredData.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / rowsPerPage));
  const paginatedData = React.useMemo(() => {
    const startIdx = (currentPage - 1) * rowsPerPage;
    return filteredData.slice(startIdx, startIdx + rowsPerPage);
  }, [filteredData, currentPage, rowsPerPage]);

  React.useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(1);
  }, [totalPages, currentPage]);

  const handleSort = (field: keyof Campaign) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };
  const handleStatistics = (campaignId: any) => {
    router.push(
      `/dashboard/campaign-statistics/statistics-tabel/${campaignId}`
    );
  };
  const handleCampaignNotes = (campaignId: any) => {
    router.push(`/dashboard/campaign-statistics/campaign-notes/${campaignId}`);
  };

  if (loading) {
    return (
      <>
        <SiteHeader title="احصائيات الحملات المنتهية" />
        <div className="flex flex-col items-center justify-center min-h-[60vh]">
          <div className="ecg-loader-container">
            <div className="ecg-loader">
              <svg viewBox="0 0 120 30" width="240" height="60">
                <polyline
                  className="ecg-polyline"
                  fill="none"
                  strokeWidth="3"
                  points="0,15 10,15 15,25 25,5 35,25 45,15 55,15 65,15 75,25 85,5 95,25 105,15 120,15"
                />
              </svg>
            </div>
          </div>
          <div className="mt-4 text-lg font-semibold tracking-wide">
            ... جاري التحميل
          </div>
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <SiteHeader title="احصائيات الحملات المنتهية" />
        <div className="flex flex-col items-center justify-center min-h-[60vh]">
          <div className="flex flex-col items-center gap-4 rounded-xl">
            <svg width="60" height="60" viewBox="0 0 60 60" fill="none">
              <circle
                cx="30"
                cy="30"
                r="28"
                stroke="#ef4444"
                strokeWidth="4"
                fill="#fff"
              />
              <path
                d="M20 20 L40 40 M40 20 L20 40"
                stroke="#ef4444"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>
            <div className="text-xl font-bold text-red-700 dark:text-red-300 text-center">
              حدث خطأ أثناء جلب البيانات
            </div>
            <Button
              variant="outline"
              className="mt-2 border-red-400 font-bold text-red-700 hover:bg-red-100 dark:hover:bg-red-800"
              onClick={() => window.location.reload()}
            >
              إعادة المحاولة
            </Button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <SiteHeader title="احصائيات الحملات المنتهية" />
      <div className="mx-auto w-full px-4 sm:w-[95%] mt-5">
        <div className="flex flex-col sm:flex-row justify-between items-center py-4 gap-4">
          <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
            <label className="text-sm mr-2 font-[500]">عدد الصفوف :</label>
            <Select
              value={rowsPerPage?.toString() || "10"}
              onValueChange={(value) => {
                setRowsPerPage(Number(value));
                setCurrentPage(1);
              }}
              disabled={!isLoaded}
            >
              <SelectTrigger className="w-[70px] font-semibold">
                <SelectValue placeholder="10" />
              </SelectTrigger>
              <SelectContent>
                {[5, 10, 15, 20, 50].map((n) => (
                  <SelectItem key={n} value={n.toString()}>
                    {n}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-4 w-full sm:w-auto">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  className="flex items-center gap-2 whitespace-nowrap"
                >
                  <IconArchive size={18} />
                  {selectedYear === "all"
                    ? "جميع السنوات"
                    : `سنة ${selectedYear}`}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-36">
                <div className="p-2 flex flex-col">
                  <div
                    className="flex items-center gap-2 py-1 px-2 cursor-pointer hover:bg-muted rounded-md"
                    onClick={() => setSelectedYear("all")}
                  >
                    <span className="text-sm">جميع السنوات</span>
                  </div>
                  {years.map((year) => (
                    <div
                      key={year}
                      className={`flex items-center gap-2 py-1 px-2 cursor-pointer hover:bg-muted rounded-md ${
                        selectedYear === year ? "bg-muted" : ""
                      }`}
                      onClick={() => setSelectedYear(year)}
                    >
                      <span className="text-sm">{year}</span>
                    </div>
                  ))}
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
            <Input
              dir="rtl"
              placeholder="ابحث عن اسم المبادرة..."
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              className="w-full sm:w-[300px]"
            />
          </div>
        </div>
        <div className="rounded-md border mb-[30px] overflow-x-auto">
          <Table dir="rtl">
            <TableHeader>
              <TableRow>
                <TableHead className="text-center whitespace-nowrap">
                  <div className="flex items-center justify-center gap-2">
                
                  </div>
                </TableHead>
                <TableHead className="text-right whitespace-nowrap">
                  <div className="flex items-center justify-center gap-2">
                    <IconUsers size={18} />
                    اسم المبادرة
                  </div>
                </TableHead>
                <TableHead className="text-right whitespace-nowrap">
                  <div className="flex items-center justify-center gap-2"></div>
                </TableHead>
                <TableHead className="text-right whitespace-nowrap">
                  <Button
                    variant="ghost"
                    onClick={() => handleSort("date")}
                    className="flex items-center justify-center gap-2 mx-auto whitespace-nowrap"
                  >
                    <IconCalendar size={18} />
                    التاريخ
                    {sortField === "date" &&
                      (sortDirection === "asc" ? (
                        <IconSortAscending size={18} />
                      ) : (
                        <IconSortDescending size={18} />
                      ))}
                  </Button>
                </TableHead>
                <TableHead className="text-right whitespace-nowrap">
                  <div className="flex items-center justify-center gap-2">
                    <IconMapPin size={18} />
                    موقع التنفيذ
                  </div>
                </TableHead>
                <TableHead className="text-right whitespace-nowrap">
                  <div className="flex items-center justify-center gap-2">
                    <IconMapPin size={18} />
                    المنطقة
                  </div>
                </TableHead>
                <TableHead className="text-right whitespace-nowrap">
                  <div className="flex items-center justify-center gap-2">
                    <IconMapPin size={18} />
                    المدينة
                  </div>
                </TableHead>
                <TableHead className="text-right whitespace-nowrap">
                  <div className="flex items-center justify-center gap-2">
                    <IconChartBar size={18} />
                    الإحصائيات
                  </div>
                </TableHead>
                <TableHead className="text-right whitespace-nowrap">
                  <div className="flex items-center justify-center gap-2">
                    <IconClipboardCheck size={18} />
                    التوصيات
                  </div>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedData.length > 0 ? (
                paginatedData.map((campaign, index) => (
                  <TableRow
                    key={campaign.id}
                    className={
                      index % 2 === 0
                        ? ""
                        : "bg-green-200/50 dark:bg-green-900/30"
                    }
                  >
                    <TableCell className="text-center">
                      <span className="text-[17px] font-bold px-2 rounded-full">
                        {(currentPage - 1) * rowsPerPage + index + 1}
                      </span>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex justify-center items-center gap-2">
                        <span className="font-medium">
                          {campaign.campaignName}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <span className="text-md text-primary-foreground font-bold bg-primary px-2 rounded-full ">
                        {campaign.campaignRepetitionCount}
                      </span>
                    </TableCell>
                    <TableCell className="text-center">
                      {campaign.date}
                    </TableCell>
                    <TableCell className="text-center">
                      {campaign.location}
                    </TableCell>
                    <TableCell className="text-center">
                      {campaign.region}
                    </TableCell>
                    <TableCell className="text-center">
                      {campaign.city}
                    </TableCell>
                    <TableCell className="text-center">
                      <Button
                        variant={"default"}
                        className="font-bold w-full sm:w-auto"
                        onClick={() => {
                          handleStatistics(campaign.id);
                        }}
                      >
                        عرض
                      </Button>
                    </TableCell>
                    <TableCell className="text-center">
                      <Button
                        variant={"default"}
                        className="font-bold w-full sm:w-auto"
                        onClick={() => {
                          handleCampaignNotes(campaign.id);
                        }}
                      >
                        عرض
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={8} className="text-center">
                    لا توجد نتائج.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        {/* Pagination Controls */}
        <div className="flex flex-col sm:flex-row justify-between items-center mt-4 mb-4 gap-3">
          <div className="text-sm text-muted-foreground order-2 sm:order-1">
            عرض {paginatedData.length} من {totalRows} حملة
          </div>
          <div className="flex items-center gap-1 order-1 sm:order-2">
            <Button variant="outline" size="icon" className="h-8 w-8" disabled={currentPage === 1} onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}>
              <ChevronRight size={16} />
            </Button>
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter((p) => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
              .reduce<(number | "…")[]>((acc, p, i, arr) => {
                if (i > 0 && (p as number) - (arr[i - 1] as number) > 1) acc.push("…");
                acc.push(p);
                return acc;
              }, [])
              .map((item, i) =>
                item === "…" ? (
                  <span key={`e-${i}`} className="px-1 text-muted-foreground text-sm select-none">…</span>
                ) : (
                  <Button key={item} variant={currentPage === item ? "default" : "outline"} size="icon" className="h-8 w-8 text-sm" onClick={() => setCurrentPage(item as number)}>
                    {item}
                  </Button>
                )
              )}
            <Button variant="outline" size="icon" className="h-8 w-8" disabled={currentPage === totalPages} onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}>
              <ChevronLeft size={16} />
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
