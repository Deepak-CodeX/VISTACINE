import { describe, expect, it } from "vitest";
import {
  BookingStatusSchema,
  CanonicalSeatIdSchema,
  HealthResponseSchema,
  SeatCategorySchema,
  SeatStatusSchema,
  formatCanonicalSeatId,
} from "../src/index";

describe("VISTACINÉ contracts", () => {
  it("validates canonical seat IDs shared across 2D, 3D, and API", () => {
    expect(formatCanonicalSeatId("a", 1)).toBe("A-01");
    expect(formatCanonicalSeatId("bb", 14)).toBe("BB-14");
    expect(() => CanonicalSeatIdSchema.parse("A-01")).not.toThrow();
    expect(() => CanonicalSeatIdSchema.parse("a1")).toThrow();
    expect(() => formatCanonicalSeatId("1", 1)).toThrow();
  });

  it("includes all blueprint seat categories, states, and booking lifecycle states", () => {
    expect(SeatCategorySchema.options).toEqual([
      "standard",
      "premium",
      "recliner",
      "couple",
      "accessible",
    ]);
    expect(SeatStatusSchema.options).toEqual([
      "available",
      "held",
      "booked",
      "blocked",
      "unavailable",
    ]);
    expect(BookingStatusSchema.options).toContain("seats_held");
    expect(BookingStatusSchema.options).toContain("confirmed");
    expect(BookingStatusSchema.options).toContain("refunded");
  });

  it("validates health response schema", () => {
    const parsed = HealthResponseSchema.parse({
      status: "ok",
      service: "vistacine-api",
      version: "0.1.0",
      environment: "development",
      timestamp: "2026-12-02T00:00:00Z",
    });
    expect(parsed.status).toBe("ok");
  });
});
