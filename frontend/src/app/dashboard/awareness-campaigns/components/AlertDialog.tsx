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
  _id: string;
  onDelete?: (_id: string) => void; // Optional callback to update parent UI
}

export default function AlertDialogDemo({
  _id,
  onDelete,
}: AlertDialogDemoProps) {
  const handleDelete = async () => {
    if (onDelete) onDelete(_id);
  };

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
            هل أنت متأكد أنك تريد حذف هذه الحملة ؟
          </AlertDialogTitle>
          <AlertDialogDescription className="text-right">
            هذا سيقوم بحذف الحملة من النظام. هل تريد الاستمرار في حذفها؟
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="font-semibold">
            إلغاء
          </AlertDialogCancel>
          <AlertDialogAction className="font-semibold" onClick={handleDelete}>
            متأكد
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
