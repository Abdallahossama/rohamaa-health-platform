"use client";

import * as React from "react";
import { Input } from "@/components/ui/input";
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
  IconDeviceMobile,
  IconHeart,
  IconMapPin,
  IconUsers,
  IconSortAscending,
  IconSortDescending,
  IconChevronLeft,
  IconChevronRight,
} from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import Supporters from "@/components/SupportersPopUp";
import { fetchActiveMedicalCampaigns } from "@/api/awareness-campaigns"; // Assuming this API fetches only active campaigns
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface MedicalCampaign {
  _id?: string;
  campaignName: string;
  campaignRepetitionCount?: number; // Add repetition count
  date: string;
  executionLocation: string;
  region: string;
  city: string;
  status: "لم تبدأ" | "قيد التنفيذ" | "تمت" | "ملغي";
  Supporters?: string[]; // or Supporter[] if you populate
  initiativeLeaders?: string[];
  teamLeader?: string[];
  Moderators?: string[];
  startReport?: string;
  endReport?: string;
  participants?: string | string[];
  qrCode?: string;
  // Add other fields as needed
}

// Define SortDirection and SortColumn types for clarity
type SortDirection = "asc" | "desc" | null;
type SortColumn = keyof MedicalCampaign | null;

export default function ReceptionCampaigns() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = React.useState("");
  const [campaignsData, setCampaignsData] = React.useState<MedicalCampaign[]>(
    []
  );
  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [error, setError] = React.useState<string | null>(null); // State to store error messages

  const [sortColumn, setSortColumn] = React.useState<SortColumn>(null);
  const [sortDirection, setSortDirection] = React.useState<SortDirection>(null);
  const [currentPage, setCurrentPage] = React.useState(1);
  const [rowsPerPage, setRowsPerPage] = React.useState(10);

  // Use useCallback for the data fetching function to prevent unnecessary re-renders of useEffect
  const getActiveCampaigns = React.useCallback(async () => {
    setIsLoading(true); // Set loading true before fetch
    setError(null); // Clear previous errors
    try {
      const data = await fetchActiveMedicalCampaigns();
      setCampaignsData(data);
    } catch (err) {
      console.error("Error fetching active medical campaigns:", err);
      setError("فشل في تحميل الحملات. الرجاء المحاولة لاحقاً."); // User-friendly error message
      setCampaignsData([]); // Clear data on error
    } finally {
      setIsLoading(false); // Set loading false after fetch (success or failure)
    }
  }, []); // Empty dependency array because fetchActiveMedicalCampaigns doesn't change

  // Fetch data on component mount
  React.useEffect(() => {
    getActiveCampaigns();
  }, [getActiveCampaigns]); // getActiveCampaigns is a dependency now because it's wrapped in useCallback

  // Memoize filtered and sorted data
  const processedData = React.useMemo(() => {
    let currentData = campaignsData;

    // Apply search filter
    if (searchQuery) {
      currentData = currentData.filter((campaign) =>
        campaign.campaignName.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Apply sorting if a column and direction are set
    if (sortColumn && sortDirection) {
      currentData = [...currentData].sort((a, b) => {
        // Ensure values are treated as strings for consistent comparison
        const aValue = String(a[sortColumn] || "").toLowerCase();
        const bValue = String(b[sortColumn] || "").toLowerCase();

        if (aValue < bValue) return sortDirection === "asc" ? -1 : 1;
        if (aValue > bValue) return sortDirection === "asc" ? 1 : -1;
        return 0;
      });
    }

    return currentData;
  }, [searchQuery, campaignsData, sortColumn, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(processedData.length / rowsPerPage));
  const paginatedData = React.useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return processedData.slice(start, start + rowsPerPage);
  }, [processedData, currentPage, rowsPerPage]);

  React.useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(1);
  }, [totalPages, currentPage]);

  const handleCallClick = (
    campaignId: string,
    campaignName: string,
    campaignRepetitionCount: any
  ) => {
    router.push(
      `/dashboard/reception-campaigns/queue/${campaignId}?campaignname=${campaignName}&campaignRepetitionCount=${campaignRepetitionCount}`
    );
  };

  // Function to handle sorting logic
  const handleSort = (column: keyof MedicalCampaign) => {
    if (sortColumn === column) {
      // If same column, toggle direction: asc -> desc -> no sort (null)
      setSortDirection(
        sortDirection === "asc"
          ? "desc"
          : sortDirection === "desc"
          ? null
          : "asc"
      );
      if (sortDirection === "desc") setSortColumn(null); // Reset column if going from desc to no sort
    } else {
      // New column, set to ascending
      setSortColumn(column);
      setSortDirection("asc");
    }
  };

  // Helper to render sort icon
  const renderSortIcon = (column: keyof MedicalCampaign) => {
    if (sortColumn === column) {
      if (sortDirection === "asc") {
        return <IconSortAscending size={18} className="ml-1" />;
      } else if (sortDirection === "desc") {
        return <IconSortDescending size={18} className="ml-1" />;
      }
    }
    return null; // No icon if not sorted by this column or no direction
  };

  if (isLoading) {
    return (
      <>
        <SiteHeader title="ادارة الاستقبال" />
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

  // Display error message if there's an error
  if (error) {
    return (
      <>
        <SiteHeader title="ادارة الاستقبال" />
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
              onClick={getActiveCampaigns}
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
      <SiteHeader title="ادارة الاستقبال" />
      <div className="mx-auto w-[95%] mt-5">
        <div className="flex flex-wrap justify-between items-center py-4 gap-3">
          <Input
            dir="rtl"
            placeholder="ابحث عن اسم الحملة..."
            value={searchQuery}
            onChange={(event) => { setSearchQuery(event.target.value); setCurrentPage(1); }}
            className="max-w-sm"
          />
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium">عدد الصفوف:</label>
            <Select value={rowsPerPage.toString()} onValueChange={(v) => { setRowsPerPage(Number(v)); setCurrentPage(1); }}>
              <SelectTrigger className="w-[70px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[5, 10, 15, 20, 50].map((n) => (
                  <SelectItem key={n} value={n.toString()}>{n}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="rounded-md border">
          <Table dir="rtl">
            <TableHeader>
              <TableRow>
                <TableHead className="text-right">
                  <Button
                    variant="ghost"
                    onClick={() => handleSort("campaignName")}
                    className="flex items-center justify-center gap-2 mx-auto"
                  >
                    <IconUsers size={18} />
                    اسم المبادرة
                    {renderSortIcon("campaignName")}
                  </Button>
                </TableHead>
                <TableHead className="text-right">
                  <div className="flex items-center justify-center gap-2"></div>
                </TableHead>
                <TableHead className="text-right">
                  <Button
                    variant="ghost"
                    onClick={() => handleSort("date")}
                    className="flex items-center justify-center gap-2 mx-auto"
                  >
                    <IconCalendar size={18} />
                    التاريخ
                    {renderSortIcon("date")}
                  </Button>
                </TableHead>
                <TableHead className="text-right">
                  <Button
                    variant="ghost"
                    onClick={() => handleSort("executionLocation")}
                    className="flex items-center justify-center gap-2 mx-auto"
                  >
                    <IconMapPin size={18} />
                    موقع التنفيذ
                    {renderSortIcon("executionLocation")}
                  </Button>
                </TableHead>
                <TableHead className="text-right">
                  <div className="flex items-center justify-center gap-2">
                    <IconHeart size={18} />
                    الداعمين
                  </div>
                </TableHead>
                <TableHead className="text-right">
                  <div className="flex items-center justify-center gap-2">
                    <IconDeviceMobile size={18} />
                    تواصل مباشر
                  </div>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedData.length > 0 ? (
                paginatedData.map((campaign, index) => (
                  <TableRow
                    key={campaign._id}
                    className={
                      index % 2 === 0 ? "" : "bg-green-50 dark:bg-green-900/30"
                    }
                  >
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
                      {campaign.executionLocation}
                    </TableCell>
                    <TableCell className="text-center">
                      <Supporters supporterIds={campaign.Supporters} />
                    </TableCell>
                    <TableCell className="text-center">
                      <Button
                        variant={"default"}
                        className="mr-2 font-bold"
                        onClick={() =>
                          handleCallClick(
                            campaign._id!,
                            campaign.campaignName,
                            campaign.campaignRepetitionCount
                          )
                        }
                      >
                        اتصل
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="text-center">
                    لا توجد نتائج مطابقة.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        <div className="flex flex-col sm:flex-row justify-between items-center mt-4 mb-4 gap-3">
          <div className="text-sm text-muted-foreground order-2 sm:order-1">
            عرض {paginatedData.length} من {processedData.length} حملة
          </div>
          <div className="flex items-center gap-1 order-1 sm:order-2">
            <Button variant="outline" size="icon" className="h-8 w-8" disabled={currentPage === 1} onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}>
              <IconChevronRight size={16} />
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
              <IconChevronLeft size={16} />
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
