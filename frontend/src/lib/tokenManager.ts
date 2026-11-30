let accessToken: string | null = null;
let refreshPromise: Promise<string | null> | null = null;
const listeners: ((token: string | null) => void)[] = [];

const API_BASE = process.env.NEXT_PUBLIC_BACKEND_API || "";

export const getAccessToken = (): string | null => accessToken;

export const setAccessToken = (token: string | null): void => {
  accessToken = token;
  listeners.forEach((listener) => listener(token));
};

export const subscribe = (
  listener: (token: string | null) => void
): (() => void) => {
  listeners.push(listener);
  return () => {
    const index = listeners.indexOf(listener);
    if (index > -1) {
      listeners.splice(index, 1);
    }
  };
};

export const refreshAccessToken = async (): Promise<string | null> => {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: "POST",
        credentials: "include",
      });

      if (!res.ok) {
        throw new Error("Refresh failed");
      }

      const data = await res.json();
      if (data.success && data.accessToken) {
        setAccessToken(data.accessToken);
        return data.accessToken;
      } else {
        setAccessToken(null);
        return null;
      }
    } catch (error) {
      // Only log error if not on public attendance page
      if (typeof window !== "undefined" && !window.location.pathname.startsWith("/attendance/check-")) {
        console.error("Error refreshing access token:", error);
      }
      setAccessToken(null);
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
};
