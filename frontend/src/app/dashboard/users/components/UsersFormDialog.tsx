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
import { IconPlus, IconEye, IconEyeOff, IconRefresh, IconCopy, IconCheck, IconX } from "@tabler/icons-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import * as React from "react";
import { createUser, updateUser } from "@/api/users";
import { toast } from "sonner";

interface User {
  _id?: string;
  personId: string;
  name: string;
  email: string;
  role: string;
  status: string;
  dateAdded: string;
}

interface dialogProps {
  title: string;
  initialData?: User;
  onClose?: () => void;
  isOpen?: boolean;
  onSave?: () => void;
}

// Password generator function
const generateStrongPassword = () => {
  const uppercase = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const lowercase = "abcdefghijklmnopqrstuvwxyz";
  const numbers = "0123456789";
  const special = "!@#$%^&*";
  
  let password = "";
  // Ensure at least one character from each category
  password += uppercase[Math.floor(Math.random() * uppercase.length)];
  password += lowercase[Math.floor(Math.random() * lowercase.length)];
  password += numbers[Math.floor(Math.random() * numbers.length)];
  password += special[Math.floor(Math.random() * special.length)];
  
  // Fill the rest with random characters (total 12 characters)
  const allChars = uppercase + lowercase + numbers + special;
  for (let i = 4; i < 12; i++) {
    password += allChars[Math.floor(Math.random() * allChars.length)];
  }
  
  // Shuffle the password
  return password.split('').sort(() => Math.random() - 0.5).join('');
};

// Password validation function
const validatePassword = (password: string) => {
  const requirements = {
    minLength: password.length >= 8,
    hasUppercase: /[A-Z]/.test(password),
    hasLowercase: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecial: /[!@#$%^&*]/.test(password),
  };
  
  const isValid = Object.values(requirements).every(Boolean);
  
  return { requirements, isValid };
};

export default function UsersFormBtn({
  title,
  initialData,
  onClose,
  isOpen,
  onSave,
}: dialogProps) {
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [showPassword, setShowPassword] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const [formData, setFormData] = React.useState({
    personId: "",
    name: "",
    email: "",
    password: "",
    role: "",
    status: "",
    dateAdded: new Date().toISOString().split("T")[0],
  });
  const [errorMsg, setErrorMsg] = React.useState<string>("");
  const [passwordValidation, setPasswordValidation] = React.useState({
    requirements: {
      minLength: false,
      hasUppercase: false,
      hasLowercase: false,
      hasNumber: false,
      hasSpecial: false,
    },
    isValid: false,
  });

  // Validate password whenever it changes
  React.useEffect(() => {
    if (formData.password) {
      setPasswordValidation(validatePassword(formData.password));
    }
  }, [formData.password]);

  React.useEffect(() => {
    if (initialData) {
      setFormData({
        personId: initialData.personId,
        name: initialData.name,
        email: initialData.email,
        password: "",
        role: initialData.role,
        status: initialData.status,
        dateAdded: initialData.dateAdded,
      });
    } else {
      resetForm();
    }
  }, [initialData]);

  const resetForm = () => {
    setFormData({
      personId: "",
      name: "",
      email: "",
      password: "",
      role: "",
      status: "",
      dateAdded: new Date().toISOString().split("T")[0],
    });
  };

  const handleDialogClose = () => {
    setIsDialogOpen(false);
    if (!initialData) resetForm();
    if (onClose) onClose();
  };

  const handleGeneratePassword = () => {
    const newPassword = generateStrongPassword();
    setFormData((prev) => ({ ...prev, password: newPassword }));
    setShowPassword(true); // Show the generated password
    toast.success("تم إنشاء كلمة مرور قوية");
  };

  const handleCopyPassword = async () => {
    if (formData.password) {
      try {
        await navigator.clipboard.writeText(formData.password);
        setCopied(true);
        toast.success("تم نسخ كلمة المرور");
        setTimeout(() => setCopied(false), 2000);
      } catch (err) {
        toast.error("فشل في نسخ كلمة المرور");
      }
    }
  };

  const handleSubmit = async () => {
    setErrorMsg("");
    try {
      if (
        !formData.personId ||
        !formData.name ||
        !formData.email ||
        !formData.role ||
        !formData.status ||
        (!initialData && !formData.password)
      ) {
        toast.warning("يرجى ملء جميع الحقول المطلوبة");
        return;
      }

      // Validate password strength for new users or when password is being changed
      if (formData.password && !passwordValidation.isValid) {
        toast.error("كلمة المرور لا تستوفي متطلبات الأمان");
        return;
      }

      if (initialData && initialData._id) {
        // Update user
        await updateUser(initialData._id, {
          personId: formData.personId,
          name: formData.name,
          email: formData.email,
          ...(formData.password ? { password: formData.password } : {}),
          role: formData.role,
          status: formData.status,
          dateAdded: formData.dateAdded,
        });
        toast.success("تم تعديل المستخدم بنجاح");
        handleDialogClose();
        if (onSave) onSave();
      } else {
        // Create user
        try {
          await createUser({
            personId: formData.personId,
            name: formData.name,
            email: formData.email,
            password: formData.password,
            role: formData.role,
            status: formData.status,
            dateAdded: formData.dateAdded,
          });
          toast.success("تم إضافة المستخدم بنجاح");
          handleDialogClose();
          if (onSave) onSave();
        } catch (error: any) {
          if (error?.message?.includes("البريد الإلكتروني أو رقم الهوية مستخدم بالفعل")) {
            setErrorMsg("البريد الإلكتروني أو رقم الهوية مستخدم بالفعل");
            return;
          }
          toast.error("البريد الإلكتروني أو رقم الهوية مستخدم بالفعل");
        }
      }
    } catch (error) {
      console.error("Error saving user:", error);
      toast.error("فشل في حفظ المستخدم");
    }
  };

  return (
    <Dialog
      open={isDialogOpen || isOpen}
      onOpenChange={(open) =>
        open ? setIsDialogOpen(true) : handleDialogClose()
      }
    >
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setIsDialogOpen(true);
            if (!initialData) resetForm();
          }}
        >
          <IconPlus />
          <span className="hidden lg:inline">{title}</span>
        </Button>
      </DialogTrigger>

      <DialogContent dir="rtl" className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="text-center">
            {initialData ? "تعديل مستخدم" : "إضافة مستخدم"}
          </DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          {/* ID */}
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="personId" className="text-right">
              id
            </Label>
            <Input
              id="personId"
              placeholder="أدخل ال id"
              className="col-span-3"
              value={formData.personId}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, personId: e.target.value }))
              }
            />
          </div>

          {/* Name */}
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="name" className="text-right">
              الاسم
            </Label>
            <Input
              id="name"
              placeholder="أدخل الاسم"
              className="col-span-3"
              value={formData.name}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, name: e.target.value }))
              }
            />
          </div>

          {/* Email */}
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="email" className="text-right">
              البريد الإلكتروني
            </Label>
            <Input
              id="email"
              type="email"
              placeholder="أدخل البريد الإلكتروني"
              className="col-span-3"
              value={formData.email}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, email: e.target.value }))
              }
            />
          </div>

          {/* Password */}
          <div className="grid grid-cols-4 items-start gap-4">
            <Label htmlFor="password" className="text-right mt-2">
              كلمة المرور
            </Label>
            <div className="col-span-3 space-y-2">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    className="pl-20"
                    value={formData.password}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        password: e.target.value,
                      }))
                    }
                    placeholder={
                      initialData
                        ? "اتركه فارغًا للإبقاء على كلمة المرور الحالية"
                        : "أدخل كلمة المرور"
                    }
                    required={!initialData}
                  />
                  <div className="absolute inset-y-0 left-0 flex items-center gap-1 pl-2">
                    <button
                      type="button"
                      onClick={handleCopyPassword}
                      className="p-1 text-gray-500 hover:text-gray-700 transition-colors"
                      title="نسخ كلمة المرور"
                    >
                      {copied ? (
                        <IconCheck size={18} className="text-green-500" />
                      ) : (
                        <IconCopy size={18} />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="p-1 text-gray-500 hover:text-gray-700 transition-colors"
                    >
                      {showPassword ? (
                        <IconEyeOff size={18} />
                      ) : (
                        <IconEye size={18} />
                      )}
                    </button>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleGeneratePassword}
                  className="whitespace-nowrap"
                  title="إنشاء كلمة مرور قوية"
                >
                  <IconRefresh size={18} />
                  <span className="hidden sm:inline mr-1">إنشاء</span>
                </Button>
              </div>
              
              {/* Password Requirements */}
              {formData.password && (
                <div className="text-xs space-y-1 bg-gray-50 p-2 rounded border">
                  <p className="font-semibold mb-1">متطلبات كلمة المرور:</p>
                  <div className="flex items-center gap-1">
                    {passwordValidation.requirements.minLength ? (
                      <IconCheck size={14} className="text-green-500" />
                    ) : (
                      <IconX size={14} className="text-red-500" />
                    )}
                    <span className={passwordValidation.requirements.minLength ? "text-green-600" : "text-gray-600"}>
                      8 أحرف على الأقل
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    {passwordValidation.requirements.hasUppercase ? (
                      <IconCheck size={14} className="text-green-500" />
                    ) : (
                      <IconX size={14} className="text-red-500" />
                    )}
                    <span className={passwordValidation.requirements.hasUppercase ? "text-green-600" : "text-gray-600"}>
                      حرف كبير واحد على الأقل (A-Z)
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    {passwordValidation.requirements.hasLowercase ? (
                      <IconCheck size={14} className="text-green-500" />
                    ) : (
                      <IconX size={14} className="text-red-500" />
                    )}
                    <span className={passwordValidation.requirements.hasLowercase ? "text-green-600" : "text-gray-600"}>
                      حرف صغير واحد على الأقل (a-z)
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    {passwordValidation.requirements.hasNumber ? (
                      <IconCheck size={14} className="text-green-500" />
                    ) : (
                      <IconX size={14} className="text-red-500" />
                    )}
                    <span className={passwordValidation.requirements.hasNumber ? "text-green-600" : "text-gray-600"}>
                      رقم واحد على الأقل (0-9)
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    {passwordValidation.requirements.hasSpecial ? (
                      <IconCheck size={14} className="text-green-500" />
                    ) : (
                      <IconX size={14} className="text-red-500" />
                    )}
                    <span className={passwordValidation.requirements.hasSpecial ? "text-green-600" : "text-gray-600"}>
                      رمز خاص واحد على الأقل (!@#$%^&*)
                    </span>
                  </div>
                  {passwordValidation.isValid && (
                    <div className="mt-2 pt-2 border-t">
                      <p className="text-green-600 font-semibold flex items-center gap-1">
                        <IconCheck size={16} />
                        كلمة مرور قوية! ✓
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Role */}
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="role" className="text-right">
              الدور
            </Label>
            <Select
              value={formData.role}
              onValueChange={(value) =>
                setFormData((prev) => ({ ...prev, role: value }))
              }
            >
              <SelectTrigger id="role" className="col-span-3">
                <SelectValue placeholder="اختر الدور" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="doctor">ممارس صحي</SelectItem>
                <SelectItem value="receptionist">موظف استقبال</SelectItem>
                <SelectItem value="admin">إداري</SelectItem>
                <SelectItem value="attendance_viewer">مشرف الحضور</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Status */}
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="status" className="text-right">
              الحالة
            </Label>
            <Select
              value={formData.status}
              onValueChange={(value) =>
                setFormData((prev) => ({ ...prev, status: value }))
              }
            >
              <SelectTrigger id="status" className="col-span-3">
                <SelectValue placeholder="اختر الحالة" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">نشط</SelectItem>
                <SelectItem value="inactive">غير نشط</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Date Added */}
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="dateAdded" className="text-right">
              تاريخ الإضافة
            </Label>
            <Input
              id="dateAdded"
              type="text"
              value={formData.dateAdded}
              readOnly
              className="col-span-3 bg-gray-100 cursor-not-allowed"
            />
          </div>
        </div>
        <DialogFooter>
          <Button className="font-bold text-white" onClick={handleSubmit}>
            {initialData ? "تعديل" : "حفظ"}
          </Button>
          {errorMsg && (
            <div className="text-red-500 text-center w-full mt-2 font-bold">
              {errorMsg}
            </div>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
