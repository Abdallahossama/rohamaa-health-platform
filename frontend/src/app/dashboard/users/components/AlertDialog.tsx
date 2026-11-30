"use client";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { IconTrash } from "@tabler/icons-react";

interface AlertDialogDemoProps {
  handleDelete: () => void;
}

export default function AlertDialogDemo({
  handleDelete,
}: AlertDialogDemoProps) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          variant="ghost"
          className="flex justify-between font-semibold text-right text-[13px] !p-0 !m-0 h-5 w-[100%] hover:bg-transparent"
        >
          <IconTrash size={15} className="text-red-500" />
          حذف
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent dir="rtl">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-right">
            هل أنت متأكد أنك تريد حذف هذا المستخدم؟
          </AlertDialogTitle>
          <AlertDialogDescription className="text-right">
            هذا سيقوم بحذف المستخدم من النظام. هل تريد الاستمرار في حذفها؟
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="font-semibold">إلغاء</AlertDialogCancel>
          <AlertDialogAction className="font-semibold" onClick={handleDelete}>
            متأكد
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
