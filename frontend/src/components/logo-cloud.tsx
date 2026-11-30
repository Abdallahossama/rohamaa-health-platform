"use client";

import React, { useEffect, useState } from "react";
import { fetchMedicalCampaignById } from "@/api/awareness-campaigns";
import { fetchSupportersByIds, Supporter } from "@/api/supporters";
import { InfiniteSlider } from "@/components/ui/infinite-slider";
import { ProgressiveBlur } from "@/components/ui/progressive-blur";
import { useWindowSize } from "@/hooks/useWindowSize";
import Image from "next/image";

interface LogoCloudProps {
  campaignId: string;
}

export default function LogoCloud({ campaignId }: LogoCloudProps) {
  const { width } = useWindowSize();
  const gapSize = width && width >= 768 ? 112 : 82;
  const speed = width && width >= 768 ? 40 : 60;

  const [supportersImages, setSupportersImages] = useState<Supporter[]>([]);

  useEffect(() => {
    const fetchSupporters = async () => {
      try {
        const campaign = await fetchMedicalCampaignById(campaignId);
        let supporterIds: string[] = [];

        // Normalize supporter IDs
        if (Array.isArray(campaign.Supporters)) {
          supporterIds = campaign.Supporters.filter(Boolean).map(String);
        } else if (campaign.Supporters) {
          supporterIds = [String(campaign.Supporters)];
        }

        if (supporterIds.length === 0) {
          console.warn("No supporters found for this campaign.");
          return;
        }

        const supporters = await fetchSupportersByIds(supporterIds);
        if (!supporters || supporters.length === 0) {
          console.warn("No supporters data returned from API.");
          return;
        }

        setSupportersImages(supporters);
      } catch (err) {
        console.error("Failed to fetch supporters for campaign:", err);
      }
    };

    if (campaignId) fetchSupporters();
  }, [campaignId]);

  return (
    <section className="bg-background overflow-hidden py-16 mx-auto w-[98%]">
      <div className="group relative m-auto max-w-7xl px-6">
        <div className="flex justify-center flex-col items-center md:flex-row">
          <div className="relative py-6 md:w-[calc(100%-11rem)]">
            <InfiniteSlider speedOnHover={20} speed={speed} gap={gapSize}>
              {supportersImages.map((supporter, index) => (
                <div key={index} className="flex gap-15 items-center justify-center">
                  <Image
                    className="  object-contain "
                    src={supporter.imageBase64 || supporter.imageUrl}
                    alt={supporter.name}
                    height="300"
                    width="100"
                  />
                </div>
              ))}
            </InfiniteSlider>

            {/* Blurs */}
            <div className="bg-linear-to-r from-background absolute inset-y-0 left-0 w-20"></div>
            <div className="bg-linear-to-l from-background absolute inset-y-0 right-0 w-20"></div>
            <ProgressiveBlur
              className="pointer-events-none absolute left-0 top-0 h-full w-20"
              direction="left"
              blurIntensity={1}
            />
            <ProgressiveBlur
              className="pointer-events-none absolute right-0 top-0 h-full w-20"
              direction="right"
              blurIntensity={1}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
