"use client";
import React, { useState, useRef } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { IconUpload, IconX } from "@tabler/icons-react";
import { toast } from "sonner";
import fetchWithAuth from "@/lib/apiClient";

interface UploadedImage {
  imageBase64?: string;
  imageUrl?: string;
  id?: string;
}

interface ImageUploaderProps {
  reportId: string;
  onImagesUploaded: (images: UploadedImage[]) => void;
  existingImages?: UploadedImage[];
  onGoogleDriveLinkUpdated?: (url: string) => void;
  existingGoogleDriveLink?: string;
}

export default function ImageUploader({
  reportId,
  onImagesUploaded,
  existingImages = [],
  onGoogleDriveLinkUpdated,
  existingGoogleDriveLink = "",
}: ImageUploaderProps) {
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);

    if (files.length > 2) {
      toast.warning("يمكن رفع صورتين فقط كحد أقصى");
      return;
    }

    setSelectedImages(files);

    // Create previews
    const previewUrls = files.map((file) => URL.createObjectURL(file));
    setPreviews(previewUrls);
  };

  const handleUpload = async () => {
    if (selectedImages.length === 0) {
      toast.warning("يرجى اختيار الصور أولاً");
      return;
    }

    // Validate file types and sizes
    const validTypes = ["image/jpeg", "image/jpg", "image/png", "image/gif"];
    const maxSize = 25 * 1024 * 1024; // 25MB

    for (const file of selectedImages) {
      if (!validTypes.includes(file.type)) {
        toast.error(`نوع الملف غير مدعوم: ${file.name}`);
        return;
      }
      if (file.size > maxSize) {
        toast.error(`حجم الملف كبير جداً: ${file.name} (الحد الأقصى 25 ميجابايت)`);
        return;
      }
    }

    setUploading(true);

    try {
      const formData = new FormData();
      selectedImages.forEach((image) => {
        formData.append("images", image);
      });

      const uploadUrl = `${process.env.NEXT_PUBLIC_BACKEND_API}/end-report-images/${reportId}/images`;

      const response = await fetchWithAuth(uploadUrl, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        let errorMessage = "فشل في رفع الصور";

        try {
          const errorData = await response.json();
          errorMessage = errorData.message || errorMessage;
        } catch {
          errorMessage = `خطأ HTTP: ${response.status}`;
        }

        throw new Error(errorMessage);
      }

      const result = await response.json();

      if (result.success) {
        toast.success("تم رفع الصور بنجاح!");
        setSelectedImages([]);
        setPreviews([]);
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
        onImagesUploaded(result.images || []);
      } else {
        throw new Error(result.message || "فشل في رفع الصور");
      }
    } catch (error: any) {
      console.error("Upload error:", error);

      let errorMessage = "حدث خطأ أثناء رفع الصور";

      if (error.name === "TypeError" && error.message.includes("fetch")) {
        errorMessage = "فشل في الاتصال بالخادم. تأكد من تشغيل الخادم الخلفي.";
      } else if (error.message?.includes("404")) {
        errorMessage = "الصفحة غير موجودة";
      } else if (error.message?.includes("413")) {
        errorMessage = "حجم الملف كبير جداً";
      } else if (error.message) {
        errorMessage = error.message;
      }

      toast.error(errorMessage);
    } finally {
      setUploading(false);
    }
  };

  const removePreview = (index: number) => {
    const newImages = selectedImages.filter((_, i) => i !== index);
    const newPreviews = previews.filter((_, i) => i !== index);

    setSelectedImages(newImages);
    setPreviews(newPreviews);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Images Section */}
      <div className="grid grid-cols-4 items-center gap-4">
        <Label className="text-right">صور التقرير</Label>
        <div className="col-span-3 space-y-4">
          <Input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleImageSelect}
            className="cursor-pointer"
            disabled={uploading}
          />
          {uploading && (
            <p className="text-sm text-muted-foreground mt-2">
              جاري رفع الصور... يرجى الانتظار (قد يستغرق وقتاً للملفات الكبيرة)
            </p>
          )}

          {/* Show existing images */}
          {existingImages.length > 0 && (
            <div className="space-y-2">
              <Label className="text-sm font-medium">الصور المحفوظة:</Label>
              <div className="flex gap-2">
                {existingImages.map((img, idx) => (
                  <div key={idx} className="relative">
                    <Image
                      src={img.imageBase64 || img.imageUrl || ""}
                      alt={`صورة ${idx + 1}`}
                      className="object-cover rounded border"
                      width={80}
                      height={80}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Show previews */}
          {previews.length > 0 && (
            <div className="space-y-2">
              <Label className="text-sm font-medium">
                معاينة الصور الجديدة:
              </Label>
              <div className="flex gap-2">
                {previews.map((preview, idx) => (
                  <div key={idx} className="relative">
                    <Image
                      src={preview}
                      alt={`معاينة ${idx + 1}`}
                      className="object-cover rounded border"
                      width={80}
                      height={80}
                    />
                    <button
                      onClick={() => removePreview(idx)}
                      className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1"
                    >
                      <IconX size={12} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {selectedImages.length > 0 && (
            <Button
              onClick={handleUpload}
              disabled={uploading}
              className="flex items-center gap-2"
            >
              <IconUpload size={16} />
              {uploading ? "جاري الرفع..." : "رفع الصور"}
            </Button>
          )}
        </div>
      </div>

      {/* Google Drive Link Section */}
      <div className="grid grid-cols-4 items-center gap-4">
        <Label className="text-right">رابط Drive</Label>
        <div className="col-span-3">
          <Input
            placeholder="رابط Google Drive"
            value={existingGoogleDriveLink}
            onChange={(e) => onGoogleDriveLinkUpdated?.(e.target.value)}
          />
        </div>
      </div>
    </div>
  );
}
