import React from "react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Person } from "./PersonMultiSelect";

interface PersonDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  editingPerson: Person | null;
  newPersonName: string;
  setNewPersonName: (name: string) => void;
  onSave: () => void;
}

export default function PersonDialog({
  isOpen,
  onOpenChange,
  editingPerson,
  newPersonName,
  setNewPersonName,
  onSave,
}: PersonDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent dir="rtl" className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="text-center">
            {editingPerson ? "تعديل شخص" : "إضافة شخص جديد"}
          </DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="person-name" className="text-right">
              الاسم
            </Label>
            <Input
              id="person-name"
              value={newPersonName}
              onChange={(e) => setNewPersonName(e.target.value)}
              className="col-span-3"
            />
          </div>
        </div>
        <DialogFooter>
          <Button onClick={onSave}>{editingPerson ? "تعديل" : "إضافة"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
