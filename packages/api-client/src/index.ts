import {
  ApiErrorSchema,
  HealthResponseSchema,
  type HealthResponse,
} from "@vistacine/contracts";
import type { z } from "zod";

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly requestId?: string;

  constructor(
    message: string,
    status: number,
    code = "API_ERROR",
    requestId?: string
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.requestId = requestId;
  }
}

export interface ApiClientOptions {
  baseUrl: string;
  fetchImpl?: typeof fetch;
}

export class VistacineApiClient {
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;

  constructor(options: ApiClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, "");
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  async request<T>(
    path: string,
    schema: z.ZodType<T>,
    init?: RequestInit
  ): Promise<T> {
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    const response = await this.fetchImpl(`${this.baseUrl}${normalizedPath}`, {
      ...init,
      headers: {
        Accept: "application/json",
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...init?.headers,
      },
    });

    const payload: unknown = await response.json().catch(() => null);

    if (!response.ok) {
      const parsedError = ApiErrorSchema.safeParse(payload);
      if (parsedError.success) {
        throw new ApiClientError(
          parsedError.data.message,
          response.status,
          parsedError.data.code,
          parsedError.data.request_id
        );
      }
      throw new ApiClientError(
        `Request failed with status ${response.status}`,
        response.status
      );
    }

    return schema.parse(payload);
  }

  async getHealth(): Promise<HealthResponse> {
    return this.request("/health", HealthResponseSchema);
  }
}

export function createApiClient(options: ApiClientOptions): VistacineApiClient {
  return new VistacineApiClient(options);
}
