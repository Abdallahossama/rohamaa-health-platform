"use client";

import * as React from "react";
import { MoreHorizontal } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import { SiteHeader } from "@/components/site-header";
import {
  IconCalendar,
  IconCircleCheck,
  IconEdit,
  IconFileText,
  IconMapPin,
  IconScan,
  IconUsers,
  IconSortAscending,
  IconSortDescending,
  IconHeart,
  IconArchive,
  IconFlag,
  IconClipboardCheck,
  IconTrash,
  IconRestore,
} from "@tabler/icons-react";
import CampaignsFormBtn from "./components/CampaignsFormDialog/CampaignsFormDialog";
import AlertDialogDemo from "./components/AlertDialog";
import { QrCodePopUp } from "./components/QrCodePopUp";
import Supporters from "../../../components/SupportersPopUp";
import { Supporter } from "./components/CampaignsFormDialog/components/SupportersMultiSelect";
import { ParticipantsPopover } from "./components/ParticipantsPopover";
import { useRowsPerPage } from "@/hooks/useRowsPerPage";

import {
  fetchMedicalCampaigns,
  createMedicalCampaign,
  deleteMedicalCampaign,
  fetchRecycleBinCampaigns,
  restoreMedicalCampaign,
} from "@/api/awareness-campaigns";
import { toast } from "sonner";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";

interface ParticipantsData {
  initiativeLeaders: string[];
  teamLeader: string[];
  supervisors: string[];
}
export type Campaign = {
  _id: string;
  campaignName: string;
  campaignRepetitionCount?: number; // Add repetition count
  date: string;
  executionLocation: string;
  region: string;
  city: string;
  status: "لم تبدأ" | "قيد التنفيذ" | "تمت" | "ملغي";
  Supporters?: string[]; // or Supporter[] if you populate
  initiativeLeaders: string[];
  teamLeader: string[];
  Moderators: string[];
  startReport?: string;
  endReport?: string;
  participants?: string | string[]; // <-- add this to match usage
  qrCode?: string; // <-- add if needed
  // Soft delete fields
  isDeleted?: boolean;
  deletedAt?: string | null;
  deletedBy?: string;
  scheduledForDeletion?: string | null;
  // Add other fields as needed
};

type StatusFilter = {
  "لم تبدأ": boolean;
  "قيد التنفيذ": boolean;
  تمت: boolean;
  ملغي: boolean;
};

export default function AwarenessCampaigns() {
  const [campaignsData, setCampaignsData] = React.useState<Campaign[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [sortField, setSortField] = React.useState<keyof Campaign>("date");
  const [sortDirection, setSortDirection] = React.useState<"asc" | "desc">(
    "asc"
  );
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedYear, setSelectedYear] = React.useState<string>("all");
  const [showRecycleBin, setShowRecycleBin] = React.useState(false);
  const [statusFilters, setStatusFilters] = React.useState<StatusFilter>({
    "لم تبدأ": true,
    "قيد التنفيذ": true,
    تمت: true,
    ملغي: true,
  });
  const [editingCampaign, setEditingCampaign] = React.useState<
    | (Campaign & { participantsData: ParticipantsData } & {
        supporters: Supporter[];
      })
    | null
  >(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
  const { rowsPerPage, setRowsPerPage, isLoaded } = useRowsPerPage();
  const [currentPage, setCurrentPage] = React.useState(1);

  // Generate years array starting from 2024 up to current year (exclude 2026)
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

  // Fetch all campaigns (regular or recycle bin)
  const fetchAllCampaigns = React.useCallback(() => {
    setError(null);
    const fetchFunction = showRecycleBin
      ? fetchRecycleBinCampaigns
      : fetchMedicalCampaigns;

    fetchFunction()
      .then((data) => {
        setCampaignsData(
          data
            .filter((item: any) => typeof item._id === "string")
            .map((item: any) => ({
              ...item,
              _id: item._id as string,
            }))
        );
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message || "حدث خطأ أثناء جلب البيانات");
        setLoading(false);
      });
  }, [showRecycleBin]);

  React.useEffect(() => {
    setLoading(true);
    fetchAllCampaigns();
  }, [fetchAllCampaigns]);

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

  // Filtration logic: always filter by year and search query
  const filteredData: Campaign[] = React.useMemo(() => {
    return campaignsData
      .filter((campaign: Campaign) => {
        const nameMatch = campaign.campaignName
          .toLowerCase()
          .includes(searchQuery.toLowerCase());
        const statusMatch =
          statusFilters[campaign.status as keyof StatusFilter];
        const yearMatch =
          selectedYear === "all" || campaign.date.startsWith(selectedYear);
        return nameMatch && statusMatch && yearMatch;
      })
      .sort((a: Campaign, b: Campaign) => {
        if (sortField === "date") {
          // Sort by start date (first date in the range)
          const dateA = getStartDate(a.date).getTime();
          const dateB = getStartDate(b.date).getTime();
          return sortDirection === "asc" ? dateA - dateB : dateB - dateA;
        }
        return 0;
      });
  }, [
    campaignsData,
    searchQuery,
    statusFilters,
    selectedYear,
    sortField,
    sortDirection,
  ]);

  // Pagination logic
  const totalRows = filteredData.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / rowsPerPage));
  const paginatedData = React.useMemo(() => {
    const startIdx = (currentPage - 1) * rowsPerPage;
    return filteredData.slice(startIdx, startIdx + rowsPerPage);
  }, [filteredData, currentPage, rowsPerPage]);

  // Reset page if filter changes and currentPage is out of range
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

  const handleStatusFilterChange = (status: keyof StatusFilter) => {
    setStatusFilters((prev) => ({
      ...prev,
      [status]: !prev[status],
    }));
  };

  const handleEdit = (campaign: any) => {
    setEditingCampaign(campaign);
    setIsEditDialogOpen(true);
  };

  const handleEditDialogClose = () => {
    setIsEditDialogOpen(false);
    setEditingCampaign(null);
    // Force a small delay to ensure state is reset
    setTimeout(() => {
      fetchAllCampaigns();
    }, 100);
  };

  // Handler to move campaign to recycle bin (soft delete)
  const handleDeleteCampaign = async (id: string) => {
    try {
      const response = await deleteMedicalCampaign(id);
      setCampaignsData((prev) => prev.filter((c) => c._id !== id));
      toast.success("تم نقل الحملة إلى سلة المحذوفات (سيتم الحذف النهائي بعد 30 يوم)");
    } catch (err) {
      toast.error("فشل نقل الحملة إلى سلة المحذوفات");
      console.error("Failed to delete campaign", err);
    }
  };

  // Handler to restore campaign from recycle bin
  const handleRestoreCampaign = async (id: string) => {
    try {
      await restoreMedicalCampaign(id);
      setCampaignsData((prev) => prev.filter((c) => c._id !== id));
      toast.success("تم استعادة الحملة بنجاح");
    } catch (err) {
      toast.error("فشل استعادة الحملة");
      console.error("Failed to restore campaign", err);
    }
  };

  // Helper function to calculate days remaining before permanent deletion
  const getDaysRemaining = (scheduledForDeletion: string | null) => {
    if (!scheduledForDeletion) return 0;
    const now = new Date();
    const deletionDate = new Date(scheduledForDeletion);
    const diff = deletionDate.getTime() - now.getTime();
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    return days > 0 ? days : 0;
  };

  if (loading) {
    return (
      <>
        <SiteHeader title="الحملات التوعوية" />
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
        <SiteHeader title="الحملات التوعوية" />
        <div className="flex flex-col items-center justify-center min-h-[60vh]">
          <div className="flex flex-col items-center gap-4  rounded-xl ">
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
              onClick={fetchAllCampaigns}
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
      <SiteHeader 
        title={showRecycleBin ? "سلة المحذوفات - الحملات التوعوية" : "الحملات التوعوية"} 
      />
      <div className="mx-auto w-full px-4 sm:w-[95%] mt-5">
        <div className="flex flex-col sm:flex-row justify-between items-center py-4 gap-4">
        <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
        <CampaignsFormBtn
              title={editingCampaign ? "تعديل حملة صحية" : "إضافة حمله صحيه"}
              initialData={editingCampaign || undefined}
              onClose={handleEditDialogClose}
              isOpen={isEditDialogOpen}
            />
            <div className="flex items-center gap-2">
            <label className="text-sm mr-2 font-[500]"> عدد الصفوف :</label>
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
          </div>
          <div className="flex items-center gap-4 w-full sm:w-auto">
          {/* Recycle Bin Toggle */}
          <Button
            variant={showRecycleBin ? "default" : "outline"}
            className="flex items-center gap-2 whitespace-nowrap"
            onClick={() => {
              setShowRecycleBin(!showRecycleBin);
              setLoading(true);
            }}
          >
            <IconTrash size={18} />
            {showRecycleBin ? "عرض الحملات" : "سلة المحذوفات"}
          </Button>
          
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
                <TableHead className="text-right p-0 w-0"></TableHead>
                <TableHead className="text-right p-0 w-0"></TableHead>

                <TableHead className="text-right">
                  <div className="flex items-center justify-center gap-2">
                    <IconUsers size={18} />
                    اسم المبادرة
                  </div>
                </TableHead>
                <TableHead className="text-right">
                  <div className="flex items-center justify-center ">
                    <IconFlag size={18} />
                    التكرار
                  </div>
                </TableHead>
                <TableHead className="text-right">
                  <Button
                    variant="ghost"
                    onClick={() => handleSort("date")}
                    className="flex items-center justify-center gap-2 mx-auto"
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
                <TableHead className="text-right">
                  <div className="flex items-center justify-center gap-2">
                    <IconMapPin size={18} />
                    موقع التنفيذ
                  </div>
                </TableHead>
                <TableHead className="text-right">
                  <div className="flex items-center justify-center gap-2">
                    <IconMapPin size={18} />
                    المنطقة
                  </div>
                </TableHead>
                <TableHead className="text-right">
                  <div className="flex items-center justify-center gap-2">
                    <IconMapPin size={18} />
                    المدينة
                  </div>
                </TableHead>
                <TableHead className="text-right">
                  <div className="flex items-center justify-center gap-2">
                    <IconUsers size={18} />
                    المشاركين
                  </div>
                </TableHead>
                <TableHead className="text-right">
                  <div className="flex items-center justify-center gap-2">
                    <IconHeart size={18} />
                    الداعمين
                  </div>
                </TableHead>
                <TableHead className="text-right">
                  <div className="flex items-center justify-center gap-2">
                    <IconFileText size={18} />
                    التقارير
                  </div>
                </TableHead>
                <TableHead className="text-right">
                  <div className="flex items-center justify-center gap-2">
                    <IconScan size={18} />
                    رمز الاستجابة
                  </div>
                </TableHead>
                <TableHead className="text-center ">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        className="flex items-center mx-auto justify-center gap-2"
                      >
                        <IconCircleCheck size={18} />
                        الحالة
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-28">
                      <div className="p-2">
                        {Object.keys(statusFilters).map((status) => (
                          <div
                            key={status}
                            className="flex items-center gap-2 py-1"
                          >
                            <Checkbox
                              id={`filter-${status}`}
                              checked={
                                statusFilters[status as keyof StatusFilter]
                              }
                              onCheckedChange={() =>
                                handleStatusFilterChange(
                                  status as keyof StatusFilter
                                )
                              }
                            />
                            <label
                              htmlFor={`filter-${status}`}
                              className="text-sm text-right flex-1 cursor-pointer"
                            >
                              {status}
                            </label>
                          </div>
                        ))}
                      </div>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedData.length > 0 ? (
                paginatedData.map((campaign: Campaign, index) => (
                  <TableRow
                    key={campaign._id}
                    className={
                      index % 2 === 0 ? "" : "bg-green-200/50 dark:bg-green-900/30"
                    }
                  >
                    <TableCell className="text-center p-0 w-0">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button className="flex items-center justify-center w-full h-full p-2 text-muted-foreground hover:bg-muted hover:text-primary rounded-md">
                            <MoreHorizontal size={18} />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          className="flex flex-col !justify-center w-32"
                          align="end"
                        >
                          {showRecycleBin ? (
                            <>
                              {/* Recycle bin actions - Only restore option */}
                              <div
                                className="flex items-center justify-between gap-2 text-right text-[12px] font-semibold py-1 cursor-pointer hover:bg-secoundry rounded-md px-2"
                                onClick={() => handleRestoreCampaign(campaign._id)}
                              >
                                <IconRestore size={15} className="text-green-500" />
                                استعادة
                              </div>
                            </>
                          ) : (
                            <>
                              {/* Normal campaign actions */}
                              <div className="flex items-center justify-between gap-2 text-right text-[12px] font-semibold py-1 cursor-pointer hover:bg-secoundry rounded-md px-2">
                                <AlertDialogDemo
                                  _id={campaign._id}
                                  onDelete={handleDeleteCampaign}
                                />
                              </div>
                              <DropdownMenuSeparator />
                              <div
                                className="flex items-center justify-between gap-2 text-right text-[12px] font-semibold py-1 cursor-pointer hover:bg-secoundry rounded-md px-2"
                                onClick={() => handleEdit(campaign)}
                              >
                                <IconEdit size={15} className="text-blue-500" />
                                تعديل
                              </div>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex justify-center p-0 items-center gap-2">
                        <span className="text-[17px] font-bold  px-2 rounded-full ">
                          {(currentPage - 1) * rowsPerPage + index + 1}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex justify-center items-center gap-2 flex-col">
                        <Link
                          href={`/dashboard/statistics/campaign/${campaign._id}`}
                          className="font-medium hover:text-primary hover:underline underline-offset-4 transition-colors cursor-pointer"
                        >
                          {campaign.campaignName}
                        </Link>
                        {showRecycleBin && campaign.scheduledForDeletion && (
                          <span className="text-xs bg-orange-100 dark:bg-orange-900 text-orange-800 dark:text-orange-200 px-2 py-0.5 rounded-full">
                            {getDaysRemaining(campaign.scheduledForDeletion)} يوم متبقي
                          </span>
                        )}
                      </div>
                    </TableCell>
                     <TableCell className="text-center">
                       <span className="text-md text-white font-bold bg-green-500 px-2 rounded-full ">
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
                      {campaign.region}
                    </TableCell>
                    <TableCell className="text-center">
                      {campaign.city}
                    </TableCell>
                    <TableCell className="text-center">
                      <ParticipantsPopover
                        participants={{
                          initiativeLeaders: campaign.initiativeLeaders || [],
                          teamLeader: campaign.teamLeader || [],
                          supervisors: campaign.Moderators || [],
                        }}
                      />
                    </TableCell>
                    <TableCell className="text-center">
                      <Supporters supporterIds={campaign.Supporters} />
                    </TableCell>
                    <TableCell className="text-center w-fit mx-auto flex items-center  justify-center gap-2">
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button variant={"default"} className="font-bold">
                            عرض
                          </Button>
                        </PopoverTrigger>

                        <PopoverContent className="w-fit mx-auto flex items-center  justify-center gap-3">
                          <Link
                            href={`/dashboard/awareness-campaigns/end-report/${
                              campaign.endReport
                            }?repetitionCount=${
                              campaign.campaignRepetitionCount || ""
                            }`}
                            passHref
                          >
                            <Button
                              variant="default"
                              className="font-bold flex items-center gap-2"
                            >
                              <IconClipboardCheck size={16} />
                              تقرير النهاية
                            </Button>
                          </Link>
                          <Link
                            href={`/dashboard/awareness-campaigns/start-report/${
                              campaign.startReport
                            }?repetitionCount=${
                              campaign.campaignRepetitionCount || ""
                            }`}
                            passHref
                          >
                            <Button
                              variant="default"
                              className="font-bold flex items-center gap-2"
                            >
                              <IconFlag size={16} />
                              تقرير البداية
                            </Button>
                          </Link>
                        </PopoverContent>
                      </Popover>
                    </TableCell>
                    <TableCell className="text-center">
                      <QrCodePopUp
                        campaignName={campaign.campaignName}
                        campaignId={campaign._id}
                        campaignRepetitionCount={
                          campaign.campaignRepetitionCount || 1
                        }
                      />
                    </TableCell>
                    <TableCell className="text-center">
                      {campaign.status}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={12} className="text-center">
                    لا يوجد حملات مسجله بعد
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
