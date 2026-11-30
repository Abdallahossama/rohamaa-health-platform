"use client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { IconPlus } from "@tabler/icons-react";
import * as React from "react";
import { toast, Toaster } from "sonner";

import { DateRange } from "react-day-picker";
import { Campaign } from "../../page";
import  { Person } from "./components/PersonMultiSelect";
import DatePickerWithRange from "./components/DatePickerWithRange";
import  {
  Supporter,
} from "./components/SupportersMultiSelect";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import SupportersSection from "./components/SupportersSection";
import InitiativeLeadersSection from "./components/InitiativeLeadersSection";
import TeamLeadersSection from "./components/TeamLeadersSection";
import SupervisorsSection from "./components/SupervisorsSection";
import PersonDialog from "./components/PersonDialog";
import {
  fetchMembersByRole,
  createMember,
  updateMember,
  deleteMember,
} from "@/api/campaignTeamMembers";
import { fetchSupporters } from "@/api/supporters";
import {
  createMedicalCampaign,
  updateMedicalCampaign,
} from "@/api/awareness-campaigns";

interface dialogProps {
  title: string;
  initialData?: Campaign & {
    participantsData: {
      initiativeLeaders: string[];
      teamLeader: string[];
      supervisors: string[];
    };
    supporters: Supporter[];
  };
  onClose?: () => void;
  isOpen?: boolean;
}

const roleLabels: Record<string, string> = {
  initiative_leader: "مسؤولين المبادرة",
  team_leader: "قائد الفريق",
  supervisor: "المشرفين",
};

export default function CampaignsFormBtn({
  title,
  initialData,
  onClose,
}: dialogProps) {
  // State for form fields
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const [formData, setFormData] = React.useState({
    initiativeName: "",
    executionLocation: "",
    region: "",
    city: "",
    status: "لم تبدأ",
    expectedPatients: "",
  });
  const [date, setDate] = React.useState<DateRange | undefined>(undefined);

  // State for participants and supporters
  const [supportersList, setSupportersList] = React.useState<string[]>([]);
  const [selectedLeaders, setSelectedLeaders] = React.useState<string[]>([]);
  const [selectedTeamLeader, setSelectedTeamLeader] = React.useState<string[]>(
    []
  );
  const [selectedSupervisors, setSelectedSupervisors] = React.useState<
    string[]
  >([]);

  // Data lists
  const [supportersListData, setSupportersListData] = React.useState<
    Supporter[]
  >([]);
  const [initiativeLeadersList, setInitiativeLeadersList] = React.useState<
    Person[]
  >([]);
  const [teamLeadersList, setTeamLeadersList] = React.useState<Person[]>([]);
  const [supervisorsList, setSupervisorsList] = React.useState<Person[]>([]);

  // Person dialog state
  const [isPersonDialogOpen, setIsPersonDialogOpen] = React.useState(false);
  const [editingPerson, setEditingPerson] = React.useState<Person | null>(null);
  const [activeList, setActiveList] = React.useState<
    "initiative_leader" | "team_leader" | "supervisor" | null
  >(null);
  const [newPersonName, setNewPersonName] = React.useState("");

  // Fetch data from API when dialog opens
  React.useEffect(() => {
    if (isDialogOpen || initialData) {
      fetchSupporters()
        .then((data) => {
          // Map API supporters to the expected Supporter type for this component
          setSupportersListData(
            Array.isArray(data)
              ? data.map((s: any) => ({
                  id: s.id,
                  supporterName: s.supporterName ?? s.name ?? "",
                  supporterLogo: s.supporterLogo ?? s.logo ?? "",
                }))
              : []
          );
        })
        .catch((err) => {
          console.error("Failed to fetch supporters:", err);
          toast.error("فشل في جلب بيانات الداعمين");
          setSupportersListData([]); // Ensure it's an array on error
        });
    }
  }, [isDialogOpen, initialData]);

  React.useEffect(() => {
    async function fetchAll() {
      try {
        const supervisorsData = await fetchMembersByRole("supervisor");
        setSupervisorsList(
          Array.isArray(supervisorsData)
            ? supervisorsData.map((p: any) => ({ _id: p._id, name: p.name }))
            : []
        );
      } catch (err) {
        console.error("Failed to fetch supervisors:", err);
        toast.error("فشل في جلب بيانات المشرفين");
        setSupervisorsList([]); // Ensure it's an array on error
      }

      try {
        const initiativeLeadersData = await fetchMembersByRole(
          "initiative_leader"
        );
        setInitiativeLeadersList(
          Array.isArray(initiativeLeadersData)
            ? initiativeLeadersData.map((p: any) => ({
                _id: p._id,
                name: p.name,
              }))
            : []
        );
      } catch (err) {
        console.error("Failed to fetch initiative leaders:", err);
        toast.error("فشل في جلب بيانات مسؤولي المبادرة");
        setInitiativeLeadersList([]); // Ensure it's an array on error
      }

      try {
        const teamLeadersData = await fetchMembersByRole("team_leader");
        setTeamLeadersList(
          Array.isArray(teamLeadersData)
            ? teamLeadersData.map((p: any) => ({ _id: p._id, name: p.name }))
            : []
        );
      } catch (err) {
        console.error("Failed to fetch team leaders:", err);
        toast.error("فشل في جلب بيانات قادة الفرق");
        setTeamLeadersList([]); // Ensure it's an array on error
      }
    }

    if (isDialogOpen || initialData) {
      fetchAll();
    }
  }, [isDialogOpen, initialData]);

  // Populate form if editing
  React.useEffect(() => {
    if (initialData) {
      setFormData({
        initiativeName: initialData.campaignName,
        executionLocation: initialData.executionLocation,
        region: initialData.region,
        city: initialData.city,
        status: initialData.status,
        expectedPatients:
          initialData.expectedPatients != null
            ? String(initialData.expectedPatients)
            : "",
      });

      // Parse date range safely
      const { from, to } = parseDateRange(initialData.date);
      setDate({ from, to });

      // Use participantsData if present, otherwise use root properties
      const initiativeLeaders =
        initialData.participantsData?.initiativeLeaders ??
        initialData.initiativeLeaders ??
        [];
      const teamLeader =
        initialData.participantsData?.teamLeader ??
        initialData.teamLeader ??
        [];
      const supervisors =
        initialData.participantsData?.supervisors ??
        initialData.Moderators ??
        [];

      setSelectedLeaders(initiativeLeaders);
      setSelectedTeamLeader(teamLeader);
      setSelectedSupervisors(supervisors);
      setSupportersList(
        initialData.supporters
          ? initialData.supporters.map((s) => s.id)
          : initialData.Supporters ?? []
      );
    }
  }, [initialData]);

  // Handlers for person dialog
  const handleAdd = (
    listType: "initiative_leader" | "team_leader" | "supervisor"
  ) => {
    setActiveList(listType);
    setEditingPerson(null);
    setNewPersonName("");
    setIsPersonDialogOpen(true);
  };
  const handleEdit = (
    id: string,
    listType: "initiative_leader" | "team_leader" | "supervisor"
  ) => {
    setActiveList(listType);
    let person: Person | undefined;
    if (listType === "initiative_leader")
      person = initiativeLeadersList.find((p) => p._id === id);
    if (listType === "team_leader")
      person = teamLeadersList.find((p) => p._id === id);
    if (listType === "supervisor")
      person = supervisorsList.find((p) => p._id === id);
    if (person) {
      setEditingPerson(person);
      setNewPersonName(person.name);
      setIsPersonDialogOpen(true);
    }
  };
  const handleDelete = async (
    id: string,
    listType: "initiative_leader" | "team_leader" | "supervisor"
  ) => {
    try {
      await deleteMember(id);

      if (listType === "initiative_leader")
        await fetchAndSetInitiativeLeaders();
      if (listType === "team_leader") await fetchAndSetTeamLeaders();
      if (listType === "supervisor") await fetchAndSetSupervisors();
      toast.success("تم حذف الشخص بنجاح");
    } catch (err) {
      toast.error("حدث خطأ أثناء حذف الشخص");
    }
  };

  const handleDeleteSupporter = (id: string) => {
    setSupportersListData((prev) => prev.filter((s) => s.id !== id));
    setSupportersList((prev) => prev.filter((selectedId) => selectedId !== id));
  };
  const handleSavePerson = async () => {
    if (!activeList || !newPersonName.trim()) return;
    const roleEn:any = activeList;

    try {
      if (editingPerson) {
        await updateMember(editingPerson._id, { name: newPersonName.trim() });
        toast.success("تم تعديل الشخص بنجاح");
      } else {
        await createMember({ name: newPersonName.trim(), role: roleEn });
        toast.success("تم إضافة الشخص بنجاح");
      }

      if (activeList === "initiative_leader")
        await fetchAndSetInitiativeLeaders();
      if (activeList === "team_leader") await fetchAndSetTeamLeaders();
      if (activeList === "supervisor") await fetchAndSetSupervisors();

      setIsPersonDialogOpen(false);
      setEditingPerson(null);
      setNewPersonName("");
    } catch (err) {
      toast.error("حدث خطأ أثناء حفظ الشخص");
    }
  };
  const handleDialogClose = () => {
    setIsDialogOpen(false);

    // Always reset form data when closing dialog
    setFormData({
      initiativeName: "",
      executionLocation: "",
      region: "",
      city: "",
      status: "لم تبدأ",
      expectedPatients: "",
    });
    setDate(undefined);
    setSelectedLeaders([]);
    setSelectedTeamLeader([]);
    setSelectedSupervisors([]);
    setSupportersList([]);

    if (onClose) onClose();
  };

  // Reset form when initialData changes to null (dialog closes)
  React.useEffect(() => {
    if (!initialData && !isDialogOpen) {
      setFormData({
        initiativeName: "",
        executionLocation: "",
        region: "",
        city: "",
        status: "لم تبدأ",
        expectedPatients: "",
      });
      setDate(undefined);
      setSelectedLeaders([]);
      setSelectedTeamLeader([]);
      setSelectedSupervisors([]);
      setSupportersList([]);
    }
  }, [initialData, isDialogOpen]);

  const fetchAndSetInitiativeLeaders = async () => {
    const data = await fetchMembersByRole("initiative_leader");
    setInitiativeLeadersList(
      data && data.length > 0
        ? data.map((p: any) => ({ _id: p._id, name: p.name }))
        : []
    );
  };
  const fetchAndSetTeamLeaders = async () => {
    const data = await fetchMembersByRole("team_leader");
    setTeamLeadersList(
      data && data.length > 0
        ? data.map((p: any) => ({ _id: p._id, name: p.name }))
        : []
    );
  };
  const fetchAndSetSupervisors = async () => {
    const data = await fetchMembersByRole("supervisor");
    setSupervisorsList(
      data && data.length > 0
        ? data.map((p: any) => ({ _id: p._id, name: p.name }))
        : []
    );
  };

  // Save handler for create or update
  const handleSaveCampaign = async () => {
    // Prevent multiple submissions
    if (isSaving) {
      return;
    }
    const formatYMD = (d?: Date) => {
      if (!d) return "";
    
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
    
      return `${y}-${m}-${day}`;
    };
    
    const dateString = date?.from
      ? date?.to
        ? `${formatYMD(date.from)} - ${formatYMD(date.to)}`
        : formatYMD(date.from)
      : "";
    
   

    // Validate required fields
    if (
      !formData.initiativeName.trim() ||
      !formData.executionLocation.trim() ||
      !formData.region.trim() ||
      !formData.city.trim() ||
      !dateString
    ) {
      toast.warning("يرجى تعبئة جميع الحقول المطلوبة");
      return;
    }

    setIsSaving(true);

    const parsedExpected = formData.expectedPatients.trim()
      ? Number(formData.expectedPatients)
      : undefined;

    const payload: Record<string, any> = {
      campaignName: formData.initiativeName,
      executionLocation: formData.executionLocation,
      region: formData.region,
      city: formData.city,
      status: formData.status as "لم تبدأ" | "قيد التنفيذ" | "تمت" | "ملغي",
      date: dateString,
      initiativeLeaders: selectedLeaders,
      teamLeader: selectedTeamLeader,
      Moderators: selectedSupervisors,
      Supporters: supportersList,
    };

    if (parsedExpected !== undefined && !isNaN(parsedExpected)) {
      payload.expectedPatients = parsedExpected;
    }

    try {
      if (initialData && initialData._id) {
        // Update

        const result = await updateMedicalCampaign(initialData._id, payload);
      } else {
        // Create
        const result = await createMedicalCampaign(payload);
      }

      if (onClose) onClose();
      setIsDialogOpen(false);
      toast.success(
        initialData
          ? "تم تعديل الحملة الصحية بنجاح"
          : "تم إضافة الحملة الصحية بنجاح"
      );

      // Reset form data
      setFormData({
        initiativeName: "",
        executionLocation: "",
        region: "",
        city: "",
        status: "لم تبدأ",
        expectedPatients: "",
      });
      setDate(undefined);
      setSelectedLeaders([]);
      setSelectedTeamLeader([]);
      setSelectedSupervisors([]);
      setSupportersList([]);
    } catch (err: any) {
      console.error("=== SAVE CAMPAIGN ERROR ===");
      console.error("Error:", err);
      console.error("Error message:", err.message);

      // Enhanced error handling with specific messages
      let errorMessage = "حدث خطأ أثناء حفظ الحملة";

      if (
        err.message?.includes("Failed to fetch") ||
        err.message?.includes("fetch")
      ) {
        errorMessage =
          "فشل في الاتصال بالخادم الخلفي. تأكد من:\n• تشغيل الخادم على المنفذ 3003\n• اتصال الإنترنت\n• إعدادات الجدار الناري";
      } else if (err.message?.includes("404")) {
        errorMessage = "الحملة غير موجودة أو تم حذفها";
      } else if (err.message?.includes("400")) {
        errorMessage = "بيانات غير صحيحة. تأكد من تعبئة جميع الحقول المطلوبة";
      } else if (
        err.message?.includes("timeout") ||
        err.message?.includes("انتهت مهلته")
      ) {
        errorMessage = "انتهت مهلة الطلب. حاول مرة أخرى";
      } else if (
        err.message?.includes("Network") ||
        err.message?.includes("الشبكة")
      ) {
        errorMessage = "خطأ في الشبكة. تأكد من اتصال الإنترنت";
      } else if (err.message) {
        errorMessage = err.message;
      }

      toast.error(errorMessage);
    } finally {
      setIsSaving(false);
    }
  };

  // Helper to parse date range string
  function parseDateRange(dateStr: string): { from: Date; to: Date } {
    if (!dateStr) {
      return { from: new Date(), to: new Date() };
    }
    let fromStr = dateStr;
    let toStr = dateStr;
    if (dateStr.includes(" - ")) {
      [fromStr, toStr] = dateStr.split(" - ").map((s) => s.trim());
    } else if (dateStr.includes("to")) {
      [fromStr, toStr] = dateStr.split("to").map((s) => s.trim());
    }
    const from = new Date(fromStr);
    const to = new Date(toStr);
    // Fallback to today if invalid
    return {
      from: isNaN(from.getTime()) ? new Date() : from,
      to: isNaN(to.getTime()) ? new Date() : to,
    };
  }

  return (
    <Dialog
      open={isDialogOpen || initialData !== undefined}
      onOpenChange={(open) => {
        if (!open) {
          // Reset form data when dialog is closed
          setFormData({
            initiativeName: "",
            executionLocation: "",
            region: "",
            city: "",
            status: "لم تبدأ",
            expectedPatients: "",
          });
          setDate(undefined);
          setSelectedLeaders([]);
          setSelectedTeamLeader([]);
          setSelectedSupervisors([]);
          setSupportersList([]);

          if (onClose) onClose();
          setIsDialogOpen(false);
        } else {
          setIsDialogOpen(true);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <IconPlus />
          <span className="hidden lg:inline">{title}</span>
        </Button>
      </DialogTrigger>
      <DialogContent
        dir="rtl"
        className="sm:max-w-[95vw] md:max-w-[900px] overflow-y-auto"
      >
        <DialogHeader>
          <DialogTitle className="text-center">
            {initialData ? "تعديل حملة صحية" : "إضافة حملة صحية"}
          </DialogTitle>
        </DialogHeader>
        <div className="flex flex-col lg:flex-row gap-4 lg:gap-8">
          <div className="flex-1 space-y-4 sm:space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-4 items-center gap-2 sm:gap-4">
              <Label htmlFor="initiative-name" className="text-right">
                اسم المبادرة
              </Label>
              <Input
                id="initiative-name"
                placeholder="أدخل اسم المبادرة"
                className="col-span-1 sm:col-span-3"
                value={formData.initiativeName}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    initiativeName: e.target.value,
                  }))
                }
                disabled={isSaving}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 items-center gap-2 sm:gap-4">
              <Label htmlFor="date" className="text-right">
                التاريخ
              </Label>
              <div className="col-span-1 sm:col-span-3 w-full">
                <DatePickerWithRange date={date} setDate={setDate} disabled={isSaving} />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 items-center gap-2 sm:gap-4">
              <Label htmlFor="execution-location" className="text-right">
                موقع التنفيذ
              </Label>
              <Input
                id="execution-location"
                placeholder="أدخل موقع التنفيذ"
                className="col-span-1 sm:col-span-3"
                value={formData.executionLocation}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    executionLocation: e.target.value,
                  }))
                }
                disabled={isSaving}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 items-center gap-2 sm:gap-4">
              <Label htmlFor="region" className="text-right">
                المنطقة
              </Label>
              <Input
                id="region"
                placeholder="أدخل المنطقة"
                className="col-span-1 sm:col-span-3"
                value={formData.region}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, region: e.target.value }))
                }
                disabled={isSaving}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 items-center gap-2 sm:gap-4">
              <Label htmlFor="city" className="text-right">
                المدينة
              </Label>
              <Input
                id="city"
                placeholder="أدخل المدينة"
                className="col-span-1 sm:col-span-3"
                value={formData.city}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, city: e.target.value }))
                }
                disabled={isSaving}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 items-center gap-2 sm:gap-4">
              <Label htmlFor="status" className="text-right">
                الحالة
              </Label>
              <Select
                value={formData.status}
                onValueChange={(value) =>
                  setFormData((prev) => ({ ...prev, status: value }))
                }
                disabled={isSaving}
              >
                <SelectTrigger className="col-span-1 sm:col-span-3">
                  <SelectValue placeholder="اختر الحالة" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="لم تبدأ">لم تبدأ</SelectItem>
                  <SelectItem value="قيد التنفيذ">قيد التنفيذ</SelectItem>
                  <SelectItem value="تمت">تمت</SelectItem>
                  <SelectItem value="ملغي">ملغي</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 items-center gap-2 sm:gap-4">
              <Label htmlFor="expected-patients" className="text-right">
                العدد المتوقع من المرضى
                <span className="block text-xs text-muted-foreground font-normal">
                  اختياري
                </span>
              </Label>
              <Input
                id="expected-patients"
                type="number"
                min={0}
                placeholder="مثال: 100"
                className="col-span-1 sm:col-span-3"
                value={formData.expectedPatients}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    expectedPatients: e.target.value,
                  }))
                }
                disabled={isSaving}
              />
            </div>
          </div>
          <div className="flex-1 space-y-4 sm:space-y-6">
            <SupportersSection
              selectedItems={supportersList}
              onSelectionChange={setSupportersList}
            />

            <InitiativeLeadersSection
              title={roleLabels["initiative_leader"]}
              items={initiativeLeadersList}
              selectedItems={selectedLeaders}
              onSelectionChange={setSelectedLeaders}
              onAdd={() => handleAdd("initiative_leader")}
              onEdit={(id) => handleEdit(id, "initiative_leader")}
              onDelete={(id) => handleDelete(id, "initiative_leader")}
            />
            <TeamLeadersSection
              title={roleLabels["team_leader"]}
              items={teamLeadersList}
              selectedItems={selectedTeamLeader}
              onSelectionChange={setSelectedTeamLeader}
              onAdd={() => handleAdd("team_leader")}
              onEdit={(id) => handleEdit(id, "team_leader")}
              onDelete={(id) => handleDelete(id, "team_leader")}
            />
            <SupervisorsSection
              title={roleLabels["supervisor"]}
              items={supervisorsList}
              selectedItems={selectedSupervisors}
              onSelectionChange={setSelectedSupervisors}
              onAdd={() => handleAdd("supervisor")}
              onEdit={(id) => handleEdit(id, "supervisor")}
              onDelete={(id) => handleDelete(id, "supervisor")}
            />
          </div>
        </div>
        <PersonDialog
          isOpen={isPersonDialogOpen}
          onOpenChange={setIsPersonDialogOpen}
          editingPerson={editingPerson}
          newPersonName={newPersonName}
          setNewPersonName={setNewPersonName}
          onSave={handleSavePerson}
        />
        <DialogFooter className="mt-6">
          {isSaving && (
            <p className="text-sm text-muted-foreground mb-2 text-center w-full">
              جاري حفظ الحملة... يرجى الانتظار ولا تغلق النافذة
            </p>
          )}
          <Button
            className="w-full sm:w-auto font-bold text-white"
            type="button"
            onClick={handleSaveCampaign}
            disabled={isSaving}
          >
            {isSaving
              ? "جاري الحفظ..."
              : initialData
              ? "تعديل"
              : "حفظ"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
