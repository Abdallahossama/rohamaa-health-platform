import { getAccessToken, refreshAccessToken } from "@/lib/tokenManager";

type FetchOptions = RequestInit & {
  headers?: { [key: string]: string };
};

async function fetchWithAuth(
  url: string,
  options: FetchOptions = {}
): Promise<Response> {
  // Prevent requests to "undefined" URLs
  if (url.includes("undefined")) {
    console.error("Fetch call to an undefined URL was blocked:", url);
    // Return a mock error response
    return new Response(
      JSON.stringify({
        success: false,
        message: "Request blocked due to an undefined parameter in the URL.",
      }),
      {
        status: 400,
        headers: { "Content-Type": "application/json" },
      }
    );
  }

  // 1. Get the current access token
  let token = getAccessToken();

  // 2. Set up headers
  const headers: { [key: string]: string } = {
    ...(options.headers &&
    typeof options.headers === "object" &&
    !Array.isArray(options.headers)
      ? options.headers
      : {}),
  };

  // Do not set Content-Type for FormData, the browser will do it
  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  // 3. Make the initial request
  let response = await fetch(url, { ...options, headers });

  // 4. If token is expired (401), try to refresh it
  if (response.status === 401) {
    const newAccessToken = await refreshAccessToken();

    if (newAccessToken) {
      // 5. Retry the request with the new token
      headers["Authorization"] = `Bearer ${newAccessToken}`;
      response = await fetch(url, { ...options, headers });
    } else {
      // Session is gone: send staff back to the login page.
      if (
        typeof window !== "undefined" &&
        window.location.pathname.startsWith("/dashboard")
      ) {
        window.location.assign("/");
      }
    }
  }

  return response;
}

export default fetchWithAuth;
