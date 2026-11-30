"use client";
import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  IconPlus,
  IconSearch,
  IconEdit,
  IconTrash,
  IconChevronDown,
} from "@tabler/icons-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  fetchSupporters,
  createSupporter,
  updateSupporter,
  deleteSupporter,
  fetchSupporterById,
  Supporter,
} from "@/api/supporters";
import { toast } from "sonner";

interface SupportersSectionProps {
  selectedItems: string[];
  onSelectionChange: (ids: string[]) => void;
}

const SupportersSection: React.FC<SupportersSectionProps> = ({
  selectedItems,
  onSelectionChange,
}) => {
  const [supportersListData, setSupportersListData] = useState<Supporter[]>([]);
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingSupporter, setEditingSupporter] = useState<Supporter | null>(
    null
  );
  const [supporterName, setSupporterName] = useState("");
  const [supporterLogo, setSupporterLogo] = useState<string | null>(null);
  const [supporterFile, setSupporterFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // Fetch supporters from backend on mount using the CRUD API
  React.useEffect(() => {
    fetchSupporters()
      .then((data) => {
        setSupportersListData(data);
      })
      .catch(() => setSupportersListData([]));
  }, []);

  const filteredItems = supportersListData.filter(
    (item) =>
      typeof item.name === "string" &&
      item.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAdd = () => {
    setEditingSupporter(null);
    setSupporterName("");
    setSupporterLogo(null);
    setSupporterFile(null);
    setIsDialogOpen(true);
  };

  const handleEdit = (id: string) => {
    const supporter = supportersListData.find((s) => s.id === id);
    if (supporter) {
      setEditingSupporter(supporter);
      setSupporterName(supporter.name);
      setSupporterLogo(supporter.imageBase64 || supporter.imageUrl);
      setSupporterFile(null);
      setIsDialogOpen(true);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteSupporter(id);
      setSupportersListData((prev) => prev.filter((s) => s.id !== id));
      onSelectionChange(selectedItems.filter((sid) => sid !== id));
      toast.success("تم حذف الداعم بنجاح");
    } catch (err) {
      toast.error("حدث خطأ أثناء حذف الداعم");
    }
  };

  const handleToggle = (id: string) => {
    if (selectedItems.includes(id)) {
      onSelectionChange(selectedItems.filter((sid) => sid !== id));
    } else {
      onSelectionChange([...selectedItems, id]);
    }
  };

  const handleSave = async () => {
    if (!supporterName.trim()) {
      toast.error("الرجاء إدخال اسم الداعم");
      return;
    }
    if (!editingSupporter && !supporterFile) {
      toast.error("الرجاء اختيار صورة للداعم");
      return;
    }

    // Validate file size if uploading new image
    if (supporterFile && supporterFile.size > 25 * 1024 * 1024) {
      toast.error("حجم الصورة يجب أن يكون أقل من 25 ميجابايت");
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("name", supporterName);
      if (supporterFile) {
        formData.append("image", supporterFile);
      } else if (editingSupporter?.imageUrl && !supporterFile) {
        // If not changing the image, send back the existing URL
        formData.append("imageUrl", editingSupporter.imageUrl);
      }

      if (editingSupporter) {
        await updateSupporter(editingSupporter.id, formData);
        const supporterWithImage = await fetchSupporterById(
          editingSupporter.id
        );
        setSupportersListData((prev) =>
          prev.map((s) =>
            s.id === editingSupporter.id ? supporterWithImage : s
          )
        );
        toast.success("تم تعديل الداعم بنجاح");
      } else {
        const created = await createSupporter(formData);
        const supporterWithImage = await fetchSupporterById(created.id);
        setSupportersListData((prev) => [...prev, supporterWithImage]);
        onSelectionChange([...selectedItems, supporterWithImage.id]);
        toast.success("تم إضافة الداعم بنجاح");
      }
      setIsDialogOpen(false);
    } catch (err) {
      toast.error("حدث خطأ أثناء حفظ الداعم");
      console.error(err);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="flex flex-col sm:flex-row items-start gap-2 sm:gap-4">
      <Label className="w-full sm:w-1/4 text-right mt-2">الداعمين</Label>
      <div className="w-full sm:w-3/4 relative">
        <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              aria-expanded={isPopoverOpen}
              className="w-full justify-between"
            >
              {selectedItems.length > 0
                ? `تم اختيار ${selectedItems.length}`
                : "اختر..."}
              <IconChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent
            className="w-[300px] p-0 z-50"
            align="start"
            side="bottom"
          >
            <div className="flex items-center gap-2 p-2 border-b">
              <div className="relative flex-1">
                <Input
                  placeholder="بحث..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8"
                />
                <IconSearch className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              </div>
              <Button size="sm" variant="outline" onClick={handleAdd}>
                <IconPlus size={16} />
              </Button>
            </div>
            <div className="max-h-[200px] overflow-y-auto p-2 space-y-2">
              {filteredItems.length === 0 ? (
                <div className="text-center text-muted-foreground text-sm py-4">
                  لا يوجد داعمين بعد
                </div>
              ) : (
                filteredItems.map((item) => (
                  <div
                    dir="rtl"
                    key={item.id}
                    className="flex items-center justify-between p-2 hover:bg-muted rounded-md"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={selectedItems.includes(item.id)}
                        onChange={() => handleToggle(item.id)}
                        className="accent-primary"
                        aria-label={`اختر ${item.name}`}
                      />
                      <img
                        src={item.imageBase64 || item.imageUrl}
                        alt={item.name}
                        className="w-8 h-8 rounded object-cover border"
                      />
                      <label htmlFor={item.id} className="text-sm">
                        {item.name}
                      </label>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(item.id)}
                      >
                        <IconTrash className="text-red-500" size={16} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(item.id)}
                      >
                        <IconEdit className="text-blue-500" size={16} />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </PopoverContent>
        </Popover>
        {/* Add/Edit Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent dir="rtl" className="sm:max-w-[525px]">
            <DialogHeader>
              <DialogTitle className="text-center">
                {editingSupporter ? "تعديل داعم" : "إضافة داعم"}
              </DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="supporter-title" className="text-right">
                  اسم الداعم
                </Label>
                <Input
                  id="supporter-title"
                  value={supporterName}
                  onChange={(e) => setSupporterName(e.target.value)}
                  className="col-span-3"
                  disabled={isUploading}
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="supporter-photo" className="text-right">
                  صورة الداعم
                </Label>
                <Input
                  id="supporter-photo"
                  type="file"
                  accept="image/*"
                  className="col-span-3"
                  disabled={isUploading}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      // Validate file size
                      if (file.size > 25 * 1024 * 1024) {
                        toast.error("حجم الصورة يجب أن يكون أقل من 25 ميجابايت");
                        e.target.value = "";
                        return;
                      }
                      setSupporterFile(file);
                      const reader = new FileReader();
                      reader.onload = (ev) => {
                        setSupporterLogo(ev.target?.result as string);
                      };
                      reader.readAsDataURL(file);
                    }
                  }}
                />
              </div>
              {supporterLogo && (
                <div className="col-span-4 flex justify-center">
                  <img
                    src={supporterLogo}
                    alt="صورة الداعم"
                    style={{ maxWidth: 120, maxHeight: 120 }}
                  />
                </div>
              )}
              {isUploading && (
                <div className="col-span-4 text-center text-sm text-muted-foreground">
                  جاري رفع الصورة... يرجى الانتظار
                </div>
              )}
            </div>
            <DialogFooter>
              <Button onClick={handleSave} disabled={isUploading}>
                {isUploading
                  ? "جاري الرفع..."
                  : editingSupporter
                  ? "تعديل"
                  : "إضافة"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default SupportersSection;
