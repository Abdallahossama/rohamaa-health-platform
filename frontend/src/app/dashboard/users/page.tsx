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
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SiteHeader } from "@/components/site-header";
import UsersFormBtn from "./components/UsersFormDialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { DropdownMenuTrigger } from "@radix-ui/react-dropdown-menu";
import { MoreHorizontal, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { IconEdit } from "@tabler/icons-react";
import AlertDialogDemo from "./components/AlertDialog";
import {
  IconId,
  IconUser,
  IconMail,
  IconUserCircle,
  IconCalendar,
  IconCircleCheck,
} from "@tabler/icons-react";
import { getUsers, deleteUser } from "@/api/users";
import { toast } from "sonner";
import { useRowsPerPage } from "@/hooks/useRowsPerPage";

export type User = {
  _id: string;
  personId: string;
  name: string;
  email: string;
  role: string;
  dateAdded: string;
  status: string;
};

// Convert English role to Arabic
const translateRole = (role: string) => {
  switch (role) {
    case "admin":
      return "إداري";
    case "doctor":
      return "ممارس صحي";
    case "receptionist":
      return "موظف استقبال";
    default:
      return role;
  }
};

// Convert English status to Arabic
const translateStatus = (status: string) => {
  switch (status) {
    case "active":
      return "نشط";
    case "inactive":
      return "غير نشط";
    default:
      return status;
  }
};

export default function AwarenessCampaigns() {
  const [searchQuery, setSearchQuery] = React.useState("");
  const [editingUser, setEditingUser] = React.useState<User | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
  const [users, setUsers] = React.useState<User[]>([]);
  const [roleFilter, setRoleFilter] = React.useState<"all" | "admin" | "doctor" | "receptionist">("all");
  const [statusFilter, setStatusFilter] = React.useState<"all" | "active" | "inactive">("all");
  const { rowsPerPage, setRowsPerPage, isLoaded } = useRowsPerPage();
  const [currentPage, setCurrentPage] = React.useState(1);

  const fetchUsers = async () => {
    try {
      const data = await getUsers();
      setUsers(data as User[]);
    } catch (error) {
      console.error("Error fetching users:", error);
      toast.error("فشل في جلب المستخدمين");
    }
  };

  React.useEffect(() => {
    fetchUsers();
  }, []);

  const filteredData = React.useMemo(() => {
    return users.filter((user) => {
      const matchesName = user.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesRole = roleFilter === "all" || user.role === roleFilter;
      const matchesStatus = statusFilter === "all" || user.status === statusFilter;
      return matchesName && matchesRole && matchesStatus;
    });
  }, [searchQuery, users, roleFilter, statusFilter]);

  const totalRows = filteredData.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / rowsPerPage));

  const paginatedData = React.useMemo(() => {
    const startIdx = (currentPage - 1) * rowsPerPage;
    return filteredData.slice(startIdx, startIdx + rowsPerPage);
  }, [filteredData, currentPage, rowsPerPage]);

  React.useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(1);
  }, [totalPages, currentPage]);

  const handleEdit = (user: User) => {
    setEditingUser(user);
    setIsEditDialogOpen(true);
  };

  const handleEditDialogClose = () => {
    setIsEditDialogOpen(false);
    setEditingUser(null);
  };

  const handleDelete = async (_id: string) => {
    try {
      await deleteUser(_id);
      toast.success("تم حذف المستخدم بنجاح");
      fetchUsers();
    } catch (error) {
      console.error("Error deleting user:", error);
      toast.error("فشل في حذف المستخدم");
    }
  };

  return (
    <>
      <SiteHeader title="إدارة المستخدمين" />
      <div className="mx-auto w-[95%] mt-5">
        <div className="flex flex-col sm:flex-row justify-between items-center py-4 gap-4">
          <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
            <UsersFormBtn
              title="إضافة مستخدم"
              initialData={editingUser || undefined}
              isOpen={isEditDialogOpen}
              onClose={handleEditDialogClose}
              onSave={fetchUsers}
            />
            <div className="flex items-center gap-2">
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
          </div>
          <Input
            dir="rtl"
            placeholder="ابحث عن اسم مستخدم..."
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            className="max-w-sm w-full sm:w-auto"
          />       
        </div>
        <div className="rounded-md border">
          <Table dir="rtl">
            <TableHeader>
              <TableRow>
                <TableHead className="text-center p-0 m-0"></TableHead>
                <TableHead className="text-center">
                  <div className="flex items-center justify-center gap-2">
                    #
                  </div>
                </TableHead>
                <TableHead className="text-center">
                  <div className="flex items-center justify-center gap-2">
                    <IconId size={18} />
                    id
                  </div>
                </TableHead>
                <TableHead className="text-center">
                  <div className="flex items-center justify-center gap-2">
                    <IconUser size={18} />
                    الاسم
                  </div>
                </TableHead>
                <TableHead className="text-center">
                  <div className="flex items-center justify-center gap-2">
                    <IconMail size={18} />
                    البريد الإلكتروني
                  </div>
                </TableHead>
                <TableHead className="text-center">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className="flex items-center justify-center gap-2 w-full py-1 hover:bg-muted rounded-md">
                        <IconUserCircle size={18} />
                        <span>الدور</span>
                        <ChevronDown className="w-4 h-4" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setRoleFilter("all")}>كل الأدوار</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setRoleFilter("admin")}>إداري</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setRoleFilter("doctor")}>ممارس صحي</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setRoleFilter("receptionist")}>موظف استقبال</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableHead>
                <TableHead className="text-center">
                  <div className="flex items-center justify-center gap-2">
                    <IconCalendar size={18} />
                    تاريخ الإضافة
                  </div>
                </TableHead>
                <TableHead className="text-center">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className="flex items-center justify-center gap-2 w-full py-1 hover:bg-muted rounded-md">
                        <IconCircleCheck size={18} />
                        <span>الحالة</span>
                        <ChevronDown className="w-4 h-4" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setStatusFilter("all")}>كل الحالات</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setStatusFilter("active")}>نشط</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setStatusFilter("inactive")}>غير نشط</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedData.length > 0 ? (
                paginatedData.map((user, index) => (
                  <TableRow
                    key={user._id}
                    className={
                      index % 2 === 0
                        ? ""
                        : "bg-green-200/50 dark:bg-green-900/30"
                    }
                  >
                      <TableCell className="text-center m-0 p-0">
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
                          <AlertDialogDemo
                            handleDelete={() => handleDelete(user._id)}
                          />
                          <DropdownMenuSeparator />
                          <div
                            onClick={() => handleEdit(user)}
                            className="flex items-center justify-between gap-2 text-right text-[12px] font-semibold py-1 cursor-pointer hover:bg-secoundry rounded-md px-2"
                          >
                            <IconEdit size={15} className="text-blue-500" />
                            تعديل
                          </div>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                    <TableCell className="text-center">
                      <span className="text-[17px] font-bold px-2 rounded-full">
                        {(currentPage - 1) * rowsPerPage + index + 1}
                      </span>
                    </TableCell>
                  
                    <TableCell className="text-center">
                      {user.personId}
                    </TableCell>
                    <TableCell className="text-center">{user.name}</TableCell>
                    <TableCell className="text-center">{user.email}</TableCell>
                    <TableCell className="text-center">
                      {translateRole(user.role)}
                    </TableCell>
                    <TableCell className="text-center">
                      {user.dateAdded}
                    </TableCell>
                    <TableCell className="text-center">
                      {translateStatus(user.status)}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="text-center">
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
            عرض {paginatedData.length} من {totalRows} مستخدم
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
