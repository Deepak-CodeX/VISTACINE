import { z } from "zod";

const PublicEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_API_BASE_URL: z.string().url().default("http://127.0.0.1:8000"),
  NEXT_PUBLIC_API_DIRECT: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
  NEXT_PUBLIC_ENABLE_3D: z
    .enum(["true", "false"])
    .default("true")
    .transform((value) => value === "true"),
});

const ServerEnvSchema = z.object({
  API_INTERNAL_BASE_URL: z.string().url().optional(),
  VISTACINE_STRICT_API: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
});

export function getPublicEnv() {
  return PublicEnvSchema.parse({
    NEXT_PUBLIC_APP_URL:
      process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
    NEXT_PUBLIC_API_BASE_URL:
      process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000",
    NEXT_PUBLIC_API_DIRECT: process.env.NEXT_PUBLIC_API_DIRECT || "false",
    NEXT_PUBLIC_ENABLE_3D: process.env.NEXT_PUBLIC_ENABLE_3D || "true",
  });
}

export function getServerCatalogConfig() {
  const pub = getPublicEnv();
  const srv = ServerEnvSchema.parse({
    API_INTERNAL_BASE_URL: process.env.API_INTERNAL_BASE_URL || undefined,
    VISTACINE_STRICT_API: process.env.VISTACINE_STRICT_API || "false",
  });

  return {
    apiBaseUrl: srv.API_INTERNAL_BASE_URL ?? pub.NEXT_PUBLIC_API_BASE_URL,
    strictApi: srv.VISTACINE_STRICT_API,
  };
}
