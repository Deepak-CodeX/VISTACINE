import { z } from "zod";

export const SeatCategorySchema = z.enum([
  "standard",
  "premium",
  "recliner",
  "couple",
  "accessible",
]);
export type SeatCategory = z.infer<typeof SeatCategorySchema>;

export const SeatStatusSchema = z.enum([
  "available",
  "held",
  "booked",
  "blocked",
  "unavailable",
]);
export type SeatStatus = z.infer<typeof SeatStatusSchema>;

export const BookingStatusSchema = z.enum([
  "draft",
  "seats_held",
  "payment_pending",
  "confirmed",
  "expired",
  "cancelled",
  "payment_failed",
  "refund_pending",
  "refunded",
]);
export type BookingStatus = z.infer<typeof BookingStatusSchema>;

export const UserRoleSchema = z.enum(["customer", "operator", "admin"]);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const CameraPresetSchema = z.enum([
  "overview",
  "screen_perspective",
  "balcony",
  "birds_eye",
]);
export type CameraPreset = z.infer<typeof CameraPresetSchema>;

/**
 * Canonical seat identifier format shared across the 2D seat map,
 * 3D auditorium scene, and backend seat inventory (e.g. "A-01", "AA-12").
 */
export const CanonicalSeatIdSchema = z
  .string()
  .regex(/^[A-Z]{1,3}-\d{2,3}$/, "Seat ID must follow ROW-NN format (e.g. A-01)");

export function formatCanonicalSeatId(rowLabel: string, seatNumber: number): string {
  const normalizedRow = rowLabel.trim().toUpperCase();
  if (!/^[A-Z]{1,3}$/.test(normalizedRow)) {
    throw new Error(`Invalid row label: "${rowLabel}"`);
  }
  if (!Number.isInteger(seatNumber) || seatNumber < 1 || seatNumber > 999) {
    throw new Error(`Invalid seat number: ${seatNumber}`);
  }
  return `${normalizedRow}-${String(seatNumber).padStart(2, "0")}`;
}

export const HealthResponseSchema = z.object({
  status: z.enum(["ok", "degraded"]),
  service: z.string(),
  version: z.string(),
  environment: z.string(),
  timestamp: z.string(),
});
export type HealthResponse = z.infer<typeof HealthResponseSchema>;

export const ApiErrorSchema = z.object({
  code: z.string(),
  message: z.string(),
  request_id: z.string().optional(),
});
export type ApiError = z.infer<typeof ApiErrorSchema>;

export * from "./movies";
export * from "./geography";
export * from "./venues";
