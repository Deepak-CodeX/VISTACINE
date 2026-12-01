import { createApiClient } from "@vistacine/api-client";
import { getPublicEnv } from "./env";

export function getApiClient() {
  const { NEXT_PUBLIC_API_BASE_URL } = getPublicEnv();
  return createApiClient({ baseUrl: NEXT_PUBLIC_API_BASE_URL });
}
