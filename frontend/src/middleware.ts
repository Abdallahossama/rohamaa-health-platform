import { NextRequest, NextResponse } from "next/server";

const PROTECTED_PATHS = ["/dashboard", "/profile", "/settings"]; // Add your protected routes here
const ADMIN_PATHS = [
  "/dashboard/users",
  "/dashboard/statistics",
  "/dashboard/campaign-statistics",
  "/dashboard/awareness-campaigns",
  "/dashboard/practitioner-campaigns",
  "/dashboard/reception-campaigns",
];
const DOCTOR_PATHS = [
  "/dashboard/practitioner-campaigns",
  "/dashboard/awareness-campaigns",
];
const RECEPTIONIST_PATHS = ["/dashboard/reception-campaigns"];

// Helper to decode JWT (works for non-encrypted tokens)
function decodeJWT(token: string) {
  try {
    // More robust token parsing - handles potential errors better
    const parts = token.split(".");
    if (parts.length !== 3) {
      return null;
    }

    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      Buffer.from(base64, "base64")
        .toString()
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );

    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Patient portal route protection (separate auth from staff)
  if (pathname.startsWith("/patient/history")) {
    const patientToken = request.cookies.get("patientAccessToken");
    if (!patientToken) {
      return NextResponse.redirect(new URL("/patient", request.url));
    }
    const payload = decodeJWT(patientToken.value);
    if (!payload || payload.type !== "patient") {
      return NextResponse.redirect(new URL("/patient", request.url));
    }
    return NextResponse.next();
  }

  // Only protect certain paths
  if (!PROTECTED_PATHS.some((path) => pathname.startsWith(path))) {
    return NextResponse.next();
  }

  // Check for access token in Authorization header
  const authHeader = request.headers.get("authorization");
  let userRole: string | null = null;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.replace("Bearer ", "");
    const payload = decodeJWT(token);
    userRole = payload?.role || null;
  }

  // If no role from auth header, check for access token in cookies
  if (!userRole) {
    const accessTokenCookie = request.cookies.get("accessToken");
    if (accessTokenCookie) {
      const payload = decodeJWT(accessTokenCookie.value);
      userRole = payload?.role || null;
    }
  }

  // If still no role, check for refresh token (let frontend handle refresh)
  if (!userRole) {
    const refreshToken = request.cookies.get("refreshToken");
    if (refreshToken) {
      return NextResponse.next();
    }
    // Not authenticated
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/";
    loginUrl.searchParams.set("from", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Role-based access control.
  // NOTE: This only guards page navigation for UX. Authorization is enforced
  // server-side by the backend requireRole middleware — never rely on this
  // client-visible middleware for security.

  // Allow access to the dashboard root - will be redirected on the client side
  if (pathname === "/dashboard") {
    return NextResponse.next();
  }

  if (userRole === "admin") {
    if (ADMIN_PATHS.some((p) => pathname.startsWith(p))) {
      return NextResponse.next();
    } else {
      return NextResponse.redirect(
        new URL("/dashboard/statistics", request.url)
      );
    }
  } else if (userRole === "doctor") {
    // Update doctor paths to include awareness campaigns
    const doctorPaths = [...DOCTOR_PATHS, "/dashboard/awareness-campaigns"];
    if (doctorPaths.some((p) => pathname.startsWith(p))) {
      return NextResponse.next();
    } else {
      return NextResponse.redirect(
        new URL("/dashboard/practitioner-campaigns", request.url)
      );
    }
  } else if (userRole === "receptionist") {
    if (RECEPTIONIST_PATHS.some((p) => pathname.startsWith(p))) {
      return NextResponse.next();
    } else {
      return NextResponse.redirect(
        new URL("/dashboard/reception-campaigns", request.url)
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/profile/:path*",
    "/settings/:path*",
    "/patient/history/:path*",
  ],
};
