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
import { AttendancePopover } from "./components/AttendancePopover";
import { Badge } from "@/components/ui/badge";
import {
  IconCalendar,
  IconMapPin,
  IconScan,
  IconUsers,
  IconSortAscending,
  IconSortDescending,
  IconFlag,
  IconCircleCheck,
  IconChevronLeft,
  IconChevronRight,
} from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { fetchMedicalCampaigns, MedicalCampaign } from "@/api/awareness-campaigns";
import { toast } from "sonner";
import { useAuthContext } from "@/context/AuthContext";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type Campaign = {
  _id: string;
  campaignName: string;
  date: string;
  executionLocation: string;
  region: string;
  city: string;
  status: "لم تبدأ" | "قيد التنفيذ" | "تمت" | "ملغي";
  qrCodeUrl?: string;
  qrCodeUrlRohamaa?: string;
  qrCodeUrlHealth?: string;
  campaignRepetitionCount?: number;
};

type SortField = "campaignName" | "date" | "executionLocation" | "status";

export default function AwarenessCampaigns() {
  const { user } = useAuthContext();
  const isAdmin = user?.role === "admin";
  const [sortField, setSortField] = React.useState<SortField>("status");
  const [sortDirection, setSortDirection] = React.useState<"asc" | "desc">(
    "desc"
  );
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"all" | "قيد التنفيذ" | "تمت">("all");
  const [campaigns, setCampaigns] = React.useState<Campaign[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [currentPage, setCurrentPage] = React.useState(1);
  const [rowsPerPage, setRowsPerPage] = React.useState(10);
  const router = useRouter();

  // Fetch all campaigns (past and current) on mount
  React.useEffect(() => {
    const fetchCampaigns = async () => {
      try {
        setIsLoading(true);
        const data = await fetchMedicalCampaigns();
        
        // Map all campaigns (no filtering by status)
        const allCampaigns = data.map((campaign) => ({
          _id: campaign._id!,
          campaignName: campaign.campaignName,
          date: campaign.date,
          executionLocation: campaign.executionLocation,
          region: campaign.region,
          city: campaign.city,
          status: campaign.status,
          campaignRepetitionCount: campaign.campaignRepetitionCount || 1,
          // Generate QR code URLs for both types
          qrCodeUrlRohamaa: `${window.location.origin}/attendance/${campaign._id}?type=rohamaa`,
          qrCodeUrlHealth: `${window.location.origin}/attendance/${campaign._id}?type=health`,
        }));
        
        setCampaigns(allCampaigns);
      } catch (error: any) {
        toast.error("فشل في تحميل الحملات");
        console.error(error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchCampaigns();
  }, []);

  // Status priority for sorting (higher number = higher priority)
  const getStatusPriority = (status: Campaign["status"]): number => {
    const priorities = {
      "قيد التنفيذ": 4, // In Progress - highest priority
      "لم تبدأ": 3,    // Not Started
      "تمت": 2,        // Completed
      "ملغي": 1,       // Cancelled - lowest priority
    };
    return priorities[status] || 0;
  };

  // Filtered data based on the search query, status filter, and sorting logic
  const filteredData = React.useMemo(() => {
    let filtered = campaigns.filter((campaign) =>
      campaign.campaignName.toLowerCase().includes(searchQuery.toLowerCase())
    );

    // Apply status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter((campaign) => campaign.status === statusFilter);
    }

    return filtered.sort((a, b) => {
      if (sortDirection === "asc") {
        switch (sortField) {
          case "campaignName":
            return a.campaignName.localeCompare(b.campaignName, "ar");
          case "date":
            return new Date(a.date).getTime() - new Date(b.date).getTime();
          case "executionLocation":
            return a.executionLocation.localeCompare(b.executionLocation, "ar");
          case "status":
            return getStatusPriority(a.status) - getStatusPriority(b.status);
          default:
            return 0;
        }
      } else {
        switch (sortField) {
          case "campaignName":
            return b.campaignName.localeCompare(a.campaignName, "ar");
          case "date":
            return new Date(b.date).getTime() - new Date(a.date).getTime();
          case "executionLocation":
            return b.executionLocation.localeCompare(a.executionLocation, "ar");
          case "status":
            return getStatusPriority(b.status) - getStatusPriority(a.status);
          default:
            return 0;
        }
      }
    });
  }, [campaigns, searchQuery, statusFilter, sortField, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(filteredData.length / rowsPerPage));
  const paginatedData = React.useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return filteredData.slice(start, start + rowsPerPage);
  }, [filteredData, currentPage, rowsPerPage]);

  React.useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(1);
  }, [totalPages, currentPage]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const parseDate = (dateString: string): Date | null => {
    if (!dateString || dateString === "Invalid Date" || dateString === "undefined") return null;
    
    try {
      // Try parsing as ISO date first
      let date = new Date(dateString);
      
      // If invalid, try parsing common formats
      if (isNaN(date.getTime())) {
        // Try parsing DD/MM/YYYY or DD-MM-YYYY
        const parts = dateString.split(/[-/]/);
        if (parts.length === 3) {
          // Try DD/MM/YYYY format
          const day = parseInt(parts[0]);
          const month = parseInt(parts[1]) - 1; // Month is 0-indexed
          const year = parseInt(parts[2]);
          
          if (!isNaN(day) && !isNaN(month) && !isNaN(year)) {
            date = new Date(year, month, day);
          }
        }
        
        // Try YYYY-MM-DD format
        if (isNaN(date.getTime())) {
          const parts2 = dateString.split(/[-/]/);
          if (parts2.length === 3) {
            const year = parseInt(parts2[0]);
            const month = parseInt(parts2[1]) - 1;
            const day = parseInt(parts2[2]);
            
            if (!isNaN(day) && !isNaN(month) && !isNaN(year)) {
              date = new Date(year, month, day);
            }
          }
        }
      }
      
      return isNaN(date.getTime()) ? null : date;
    } catch (error) {
      return null;
    }
  };

  const formatDate = (dateString: string) => {
    const date = parseDate(dateString);
    if (!date) {
      // Return the original string if we can't parse it
      return dateString;
    }
    
    return date.toLocaleDateString("ar-SA", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const handleAttendanceView = (
    campaignId: string,
    type: "health" | "rohamaa"
  ) => {
    // Allow viewing attendance for all campaigns (past and current)
    router.push(
      `/dashboard/attendance/attendance-details?id=${campaignId}&type=${type}`
    );
  };

  // Get badge variant based on status
  const getStatusBadge = (status: Campaign["status"]) => {
    const variants: Record<Campaign["status"], "default" | "secondary" | "destructive" | "outline"> = {
      "قيد التنفيذ": "default",
      "تمت": "secondary",
      "لم تبدأ": "outline",
      "ملغي": "destructive",
    };
    return variants[status] || "secondary";
  };

  return (
    <>
      <SiteHeader title="سجل الحضور والانصراف" />
      <div className="mx-auto w-[95%] mt-5">
        <div className="flex flex-wrap justify-between items-center py-4 gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            {/* Search Input */}
            <Input
              dir="rtl"
              placeholder="ابحث عن اسم الحملة..."
              value={searchQuery}
              onChange={(event) => { setSearchQuery(event.target.value); setCurrentPage(1); }}
              className="w-[260px]"
            />
            {/* Status Filter */}
            <Select value={statusFilter} onValueChange={(value: any) => { setStatusFilter(value); setCurrentPage(1); }}>
              <SelectTrigger className="w-[180px]" dir="rtl">
                <SelectValue placeholder="تصفية حسب الحالة" />
              </SelectTrigger>
              <SelectContent dir="rtl">
                <SelectItem value="all">جميع الحملات</SelectItem>
                <SelectItem value="قيد التنفيذ">قيد التنفيذ</SelectItem>
                <SelectItem value="تمت">تمت</SelectItem>
              </SelectContent>
            </Select>
          </div>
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
                <TableHead className="text-center">
                  <Button
                    variant="ghost"
                    onClick={() => handleSort("campaignName")}
                    className="flex items-center justify-center gap-2 mx-auto"
                  >
                    <IconUsers size={18} />
                    اسم المبادرة
                    {sortField === "campaignName" &&
                      (sortDirection === "asc" ? (
                        <IconSortAscending size={18} />
                      ) : (
                        <IconSortDescending size={18} />
                      ))}
                  </Button>
                </TableHead>
                <TableHead className="text-center">
                  <div className="flex items-center justify-center mx-auto">
                    <IconFlag size={18} />
                    التكرار
                  </div>
                </TableHead>
                <TableHead className="text-center">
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
                <TableHead className="text-center">
                  <Button
                    variant="ghost"
                    onClick={() => handleSort("status")}
                    className="flex items-center justify-center gap-2 mx-auto"
                  >
                    <IconCircleCheck size={18} />
                    الحالة
                    {sortField === "status" &&
                      (sortDirection === "asc" ? (
                        <IconSortAscending size={18} />
                      ) : (
                        <IconSortDescending size={18} />
                      ))}
                  </Button>
                </TableHead>
                 <TableHead className="text-center">
                   <Button
                     variant="ghost"
                     onClick={() => handleSort("executionLocation")}
                     className="flex items-center justify-center gap-2 mx-auto"
                   >
                     <IconMapPin size={18} />
                     موقع التنفيذ
                     {sortField === "executionLocation" &&
                       (sortDirection === "asc" ? (
                         <IconSortAscending size={18} />
                       ) : (
                         <IconSortDescending size={18} />
                       ))}
                   </Button>
                 </TableHead>
                <TableHead className="text-center">
                  <div className="flex items-center justify-center gap-2 mx-auto">
                    <IconScan size={18} />
                    تطوع رحماء
                  </div>
                </TableHead>
                <TableHead className="text-center">
                  <div className="flex items-center justify-center gap-2 mx-auto">
                    <IconScan size={18} />
                    التطوع الصحي
                  </div>
                </TableHead>
              </TableRow>
            </TableHeader>
             <TableBody>
               {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center mx-auto py-8">
                    جاري التحميل...
                  </TableCell>
                </TableRow>
              ) : paginatedData.length > 0 ? (
                paginatedData.map((campaign) => (
                  <TableRow key={campaign._id}>
                    <TableCell className="text-center mx-auto">
                      {campaign.campaignName}
                    </TableCell>
                    <TableCell className="text-center mx-auto">
                      <span className="text-md text-white font-bold bg-green-500 px-2 rounded-full mx-auto">
                        {campaign.campaignRepetitionCount}
                      </span>
                    </TableCell>
                    <TableCell className="text-center mx-auto">
                      {formatDate(campaign.date)}
                    </TableCell>
                    <TableCell className="text-center mx-auto">
                      <Badge variant={getStatusBadge(campaign.status)}>
                        {campaign.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center mx-auto">
                      {campaign.executionLocation}
                    </TableCell>
                    <TableCell className="text-center mx-auto">
                      <div className="flex items-center justify-center gap-2">
                        {isAdmin && campaign.status === "قيد التنفيذ" && (
                          <AttendancePopover 
                            campaignId={campaign._id}
                            qrCodeUrl={campaign.qrCodeUrlRohamaa!}
                            campaignName={campaign.campaignName}
                            campaignRepetitionCount={campaign.campaignRepetitionCount}
                            type="rohamaa"
                          />
                        )}
                        <Button
                          className="font-bold"
                          onClick={() =>
                            handleAttendanceView(campaign._id, "rohamaa")
                          }
                        >
                          عرض
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell className="text-center mx-auto">
                      <div className="flex items-center justify-center gap-2">
                        {isAdmin && campaign.status === "قيد التنفيذ" && (
                          <AttendancePopover 
                            campaignId={campaign._id}
                            qrCodeUrl={campaign.qrCodeUrlHealth!}
                            campaignName={campaign.campaignName}
                            campaignRepetitionCount={campaign.campaignRepetitionCount}
                            type="health"
                          />
                        )}
                        <Button
                          className="font-bold"
                          onClick={() =>
                            handleAttendanceView(campaign._id, "health")
                          }
                        >
                          عرض
                        </Button>
                      </div>
                    </TableCell>
                   </TableRow>
                 ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="text-center mx-auto py-8">
                    لا توجد حملات.
                  </TableCell>
                </TableRow>
              )}
             </TableBody>
          </Table>
        </div>
        {/* Pagination footer */}
        <div className="flex flex-col sm:flex-row justify-between items-center mt-4 mb-4 gap-3">
          <div className="text-sm text-muted-foreground order-2 sm:order-1">
            عرض {paginatedData.length} من {filteredData.length} حملة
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
