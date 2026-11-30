"use client";
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from "react";
import {
  getAccessToken,
  refreshAccessToken,
  setAccessToken as setManagedAccessToken,
  subscribe,
} from "@/lib/tokenManager";
import fetchWithAuth from "@/lib/apiClient";
import i18n from "@/i18n";

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
}

interface AuthContextType {
  user: User | null;
  accessToken: string | null;
  loading: boolean;
  login: (data: {
    email?: string;
    id?: string;
    password: string;
  }) => Promise<boolean>;
  logout: () => Promise<void>;
  refresh: () => Promise<boolean>;
  verify: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);
export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(
    getAccessToken()
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = subscribe(setAccessToken);
    return () => unsubscribe();
  }, []);

  const API_BASE = process.env.NEXT_PUBLIC_BACKEND_API || "";

  // Login function
  const login = useCallback(
    async ({
      email,
      id,
      password,
    }: {
      email?: string;
      id?: string;
      password: string;
    }) => {
      setLoading(true);
      try {
        const res = await fetch(`${API_BASE}/auth`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ email, id, password }),
        });
        const data = await res.json();
        if (data.success) {
          setManagedAccessToken(data.accessToken);
          setUser(data.user);
          
          // Force Arabic for admin and receptionist roles
          if (data.user.role === "admin" || data.user.role === "receptionist") {
            i18n.changeLanguage("ar");
            if (typeof window !== "undefined") {
              localStorage.setItem("lang", "ar");
              document.documentElement.lang = "ar";
              document.documentElement.dir = "rtl";
            }
          } else if (data.user.role === "doctor") {
            // For doctors, use saved preference or default to Arabic
            const savedLang = typeof window !== "undefined" ? localStorage.getItem("lang") : null;
            const lang = savedLang === "en" ? "en" : "ar";
            i18n.changeLanguage(lang);
            if (typeof window !== "undefined") {
              document.documentElement.lang = lang;
              document.documentElement.dir = i18n.dir(lang);
            }
          }
          
          setLoading(false);
          return true;
        }
        setLoading(false);
        return false;
      } catch (err) {
        setLoading(false);
        return false;
      }
    },
    [API_BASE]
  );

  // Logout function
  const logout = useCallback(async () => {
    setLoading(true);
    try {
      await fetchWithAuth(`${API_BASE}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } catch {}
    
    // Reset language to Arabic on logout
    i18n.changeLanguage("ar");
    if (typeof window !== "undefined") {
      localStorage.setItem("lang", "ar");
      document.documentElement.lang = "ar";
      document.documentElement.dir = "rtl";
    }
    
    setManagedAccessToken(null);
    setUser(null);
    setLoading(false);
  }, [API_BASE]);

  // Refresh token
  const refresh = useCallback(async () => {
    const newAccessToken = await refreshAccessToken();
    return !!newAccessToken;
  }, []);

  // Verify token and get user
  const verify = useCallback(async () => {
    try {
      const res = await fetchWithAuth(`${API_BASE}/auth/verify`, {
        method: "GET",
        credentials: "include",
      });
      const data = await res.json();
      if (data.success) {
        setUser(data.user);
        
        // Force Arabic for admin and receptionist roles on page refresh
        if (data.user.role === "admin" || data.user.role === "receptionist") {
          i18n.changeLanguage("ar");
          if (typeof window !== "undefined") {
            localStorage.setItem("lang", "ar");
            document.documentElement.lang = "ar";
            document.documentElement.dir = "rtl";
          }
        } else if (data.user.role === "doctor") {
          // For doctors, use saved preference
          const savedLang = typeof window !== "undefined" ? localStorage.getItem("lang") : null;
          const lang = savedLang === "en" ? "en" : "ar";
          i18n.changeLanguage(lang);
          if (typeof window !== "undefined") {
            document.documentElement.lang = lang;
            document.documentElement.dir = i18n.dir(lang);
          }
        }
        
        return true;
      }
      setUser(null);
      return false;
    } catch {
      setUser(null);
      return false;
    }
  }, [API_BASE]);

  // On mount, try to refresh and verify
  useEffect(() => {
    (async () => {
      // Skip auth for public attendance pages
      if (typeof window !== "undefined") {
        const isPublicAttendancePage = window.location.pathname.startsWith("/attendance/check-");
        if (isPublicAttendancePage) {
          setLoading(false);
          return;
        }
      }

      const refreshed = await refresh();
      if (refreshed) {
        await verify();
      }
      setLoading(false);
    })();
  }, [refresh, verify]);

  return (
    <AuthContext.Provider
      value={{ user, accessToken, loading, login, logout, refresh, verify }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuthContext = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuthContext must be used within AuthProvider");
  return ctx;
};
