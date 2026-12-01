import { describe, expect, it, vi } from "vitest";
import { ApiClientError, createApiClient } from "../src/index";

describe("VistacineApiClient", () => {
  it("parses valid health check responses", async () => {
    const mockFetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          status: "ok",
          service: "vistacine-api",
          version: "0.1.0",
          environment: "test",
          timestamp: "2026-12-02T00:00:00Z",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    ) as unknown as typeof fetch;

    const client = createApiClient({
      baseUrl: "http://localhost:8000/",
      fetchImpl: mockFetch,
    });

    const health = await client.getHealth();
    expect(health.status).toBe("ok");
    expect(mockFetch).toHaveBeenCalledWith(
      "http://localhost:8000/health",
      expect.objectContaining({ headers: expect.any(Object) })
    );
  });

  it("raises typed ApiClientError on structured error responses", async () => {
    const mockFetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          code: "SEAT_CONFLICT",
          message: "Seat is already held.",
          request_id: "req-123",
        }),
        { status: 409, headers: { "Content-Type": "application/json" } }
      )
    ) as unknown as typeof fetch;

    const client = createApiClient({
      baseUrl: "http://localhost:8000",
      fetchImpl: mockFetch,
    });

    await expect(client.getHealth()).rejects.toMatchObject({
      name: "ApiClientError",
      status: 409,
      code: "SEAT_CONFLICT",
      requestId: "req-123",
    } satisfies Partial<ApiClientError>);
  });
});
