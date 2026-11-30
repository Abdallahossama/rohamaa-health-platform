"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuthContext } from "@/context/AuthContext";

// Define allowed paths for each role
const ADMIN_PATHS = [
  "/dashboard/users",
  "/dashboard/statistics",
  "/dashboard/campaign-statistics",
  "/dashboard/awareness-campaigns",
  "/dashboard/attendance",
  "/dashboard/practitioner-campaigns",
  "/dashboard/reception-campaigns",
];

const DOCTOR_PATHS = [
  "/dashboard/practitioner-campaigns",
  "/dashboard/awareness-campaigns",
];

const RECEPTIONIST_PATHS = ["/dashboard/reception-campaigns"];

const ATTENDANCE_VIEWER_PATHS = ["/dashboard/attendance"];

// Default landing pages for each role
const DEFAULT_ROUTES = {
  admin: "/dashboard/statistics",
  doctor: "/dashboard/practitioner-campaigns",
  receptionist: "/dashboard/reception-campaigns",
  attendance_viewer: "/dashboard/attendance",
};

export default function RouteGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useAuthContext();
  const router = useRouter();
  const pathname = usePathname();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    // Skip during loading to prevent unnecessary redirects
    if (loading) return;

    // Function to check if the current route is allowed
    const checkRouteAccess = () => {
      if (!user) {
        // Not authenticated, redirect to login
        router.push("/");
        setAuthorized(false);
        return;
      }

      const role = user.role;

      // Root dashboard path - redirect to role-specific default
      if (pathname === "/dashboard") {
        const defaultPath =
          DEFAULT_ROUTES[role as keyof typeof DEFAULT_ROUTES] || "/dashboard";
        router.push(defaultPath);
        return;
      }

      // Check if path is allowed for the user's role
      let allowedPaths: string[] = [];
      if (role === "admin") {
        allowedPaths = ADMIN_PATHS;
      } else if (role === "doctor") {
        allowedPaths = DOCTOR_PATHS;
      } else if (role === "receptionist") {
        allowedPaths = RECEPTIONIST_PATHS;
      } else if (role === "attendance_viewer") {
        allowedPaths = ATTENDANCE_VIEWER_PATHS;
      }

      const hasAccess = allowedPaths.some((path) => pathname.startsWith(path));

      if (!hasAccess) {
        // Redirect to default route for this role
        const defaultPath =
          DEFAULT_ROUTES[role as keyof typeof DEFAULT_ROUTES] || "/dashboard";
        router.push(defaultPath);
        setAuthorized(false);
      } else {
        setAuthorized(true);
      }
    };

    checkRouteAccess();
  }, [user, loading, pathname, router]);

  // Show loading or render children based on authorization state
  return authorized ? (
    children
  ) : (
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
