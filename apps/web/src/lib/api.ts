import { createApiClient } from "@vistacine/api-client";
import { getPublicEnv, getServerCatalogConfig } from "./env";

export function getApiClient() {
  if (typeof window !== "undefined") {
    const { NEXT_PUBLIC_API_DIRECT, NEXT_PUBLIC_API_BASE_URL } = getPublicEnv();
    return createApiClient({
      baseUrl: NEXT_PUBLIC_API_DIRECT ? NEXT_PUBLIC_API_BASE_URL : "",
    });
  }
  const { apiBaseUrl } = getServerCatalogConfig();
  return createApiClient({ baseUrl: apiBaseUrl });
}
