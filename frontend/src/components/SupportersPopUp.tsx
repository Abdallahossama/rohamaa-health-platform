"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { fetchSupportersByIds, Supporter } from "@/api/supporters";
import { useTranslation } from "react-i18next";

interface SupportersPopUpProps {
  supporterIds: string[] | string | null | undefined;
}

export default function Supporters({ supporterIds }: SupportersPopUpProps) {
  const { t, i18n } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [supporters, setSupporters] = useState<Supporter[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Memoize supporterIds array to prevent unnecessary re-renders
  const supporterIdsArray = useMemo(() => {
    if (!supporterIds) return [];
    return Array.isArray(supporterIds)
      ? supporterIds.filter(Boolean).map(String)
      : [String(supporterIds)];
  }, [supporterIds]);

  // Memoize fetch function
  const fetchSupporters = useCallback(async () => {
    if (!supporterIdsArray.length) return;
    try {
      setIsLoading(true);
      const data = await fetchSupportersByIds(supporterIdsArray);
      setSupporters(data);
    } catch (error) {
      console.error("Failed to fetch supporters:", error);
    } finally {
      setIsLoading(false);
    }
  }, [supporterIdsArray]);

  // Handle popover open/close
  useEffect(() => {
    let mounted = true;
    if (isOpen && supporterIdsArray.length > 0) {
      fetchSupporters().then(() => {
        if (!mounted) return;
      });
    }
    if (!isOpen) {
      setSupporters([]);
    }
    return () => {
      mounted = false;
    };
  }, [isOpen, fetchSupporters, supporterIdsArray.length]);

  // Preload images without triggering re-renders
  const preloadImages = useCallback(() => {
    supporters.forEach((item) => {
      const img = new window.Image();
      img.src = item.imageBase64 || item.imageUrl;
    });
  }, [supporters]);

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant={"default"}
          className="font-bold"
          onMouseEnter={preloadImages}
        >
          {t("practitioner.supporters_show")}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-54 overflow-y-auto">
        <h4 className="font-semibold text-center mb-1 overflow-y-auto">
          {t("practitioner.supporters")}
        </h4>
        <div className="flex flex-col gap-4 text-right min-h-[150px] max-h-[250px]">
          {isLoading ? (
            <div className="flex justify-center items-center py-8">
              ... {t("practitioner.supporters")} {t("common.loading")}
            </div>
          ) : supporters.length === 0 ? (
            <div className="text-center text-muted-foreground text-sm py-4">
              {t("practitioner.no_supporters")}
            </div>
          ) : (
            supporters.map((item) => (
              <div
                key={item.id}
                className="relative w-full border-b border-muted py-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <Image
                    src={item.imageBase64 || item.imageUrl}
                    alt={item.name}
                    className="object-contain rounded-lg"
                    width={45}
                    height={45}
                  />
                  <p className="w-auto">{item.name}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
