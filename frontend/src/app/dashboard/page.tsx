"use client";

import { useAuth } from "@/hooks/useAuth";
import AwarenessCampaigns from "./awareness-campaigns/page";
import PractitionerCampaigns from "./practitioner-campaigns/page";
import ReceptionCampaigns from "./reception-campaigns/page";

export default function Page() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <>
        <div className="flex flex-col items-center justify-center h-[100vh]">
          <div className="ecg-loader-container">
            <div className="ecg-loader">
              <svg viewBox="0 0 120 30" width="240" height="60">
                <polyline
                  className="ecg-polyline"
                  fill="none"
                  strokeWidth="3"
                  points="0,15 10,15 15,25 25,5 35,25 45,15 55,15 65,15 75,25 85,5 95,25 105,15 120,15"
                />
              </svg>
            </div>
          </div>
          <div className="mt-4 text-lg font-semibold tracking-wide">
            ... جاري التحميل
          </div>
        </div>
      </>
    );
  }

  if (!user) {
    // This should ideally not be reached if middleware is working,
    // but it's a good fallback.
    return null;
  }

  switch (user.role) {
    case "admin":
      return <AwarenessCampaigns />;
    case "doctor":
      return <PractitionerCampaigns />;
    case "receptionist":
      return <ReceptionCampaigns />;
    default:
      // Fallback for any other roles or if role is not defined
      return <div>Welcome to your dashboard.</div>;
  }
}
