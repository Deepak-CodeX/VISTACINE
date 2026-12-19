import { z } from "zod";
import {
  CanonicalSeatIdSchema,
  SeatCategorySchema,
} from "./core";
import {
  AttributionInfoSchema,
  CanonicalSlugSchema,
  DataSourceModeSchema,
  PaginationMetaSchema,
} from "./movies";
import {
  ExhibitionFormatCodeSchema,
  VenueOperatingStatusSchema,
} from "./venues";

export const AuditoriumSectionSchema = z.enum([
  "orchestra",
  "mezzanine",
  "balcony",
]);
export type AuditoriumSection = z.infer<typeof AuditoriumSectionSchema>;

export const SeatSchema = z
  .object({
    id: z.string().min(1),
    seat_code: CanonicalSeatIdSchema,
    row_label: z.string().regex(/^[A-Z]{1,3}$/),
    seat_number: z.number().int().min(1).max(999),
    row_index: z.number().int().min(0),
    col_index: z.number().int().min(0),
    section: AuditoriumSectionSchema,
    seat_category: SeatCategorySchema,
    is_accessible: z.boolean(),
    companion_seat_code: CanonicalSeatIdSchema.nullable().optional(),
    is_aisle_left: z.boolean(),
    is_aisle_right: z.boolean(),
    is_active: z.boolean(),
  })
  .refine(
    (seat) => !(seat.seat_category === "accessible" && !seat.is_accessible),
    {
      message: "Accessible seat category requires is_accessible=true",
    }
  );
export type Seat = z.infer<typeof SeatSchema>;

export const AuditoriumCapacitySummarySchema = z.object({
  declared_capacity: z.number().int().positive(),
  total_physical_seats: z.number().int().min(0),
  active_seats: z.number().int().min(0),
  accessible_seats: z.number().int().min(0),
  category_counts: z.record(z.string(), z.number().int().min(0)),
  section_counts: z.record(z.string(), z.number().int().min(0)),
  is_capacity_consistent: z.boolean(),
});
export type AuditoriumCapacitySummary = z.infer<
  typeof AuditoriumCapacitySummarySchema
>;

export const AuditoriumSummarySchema = z.object({
  id: z.string().min(1),
  venue_id: z.string().min(1),
  venue_slug: CanonicalSlugSchema,
  slug: CanonicalSlugSchema,
  screen_number: z.number().int().min(1),
  name: z.string().min(1),
  primary_format: ExhibitionFormatCodeSchema,
  operating_status: VenueOperatingStatusSchema,
  declared_capacity: z.number().int().positive(),
  layout_rows: z.number().int().positive(),
  layout_columns: z.number().int().positive(),
  has_balcony: z.boolean(),
  projection_system: z.string().nullable().optional(),
  audio_system: z.string().nullable().optional(),
  screen_width_meters: z.number().positive().nullable().optional(),
  capacity_summary: AuditoriumCapacitySummarySchema,
  data_source: DataSourceModeSchema,
  is_sample_fixture: z.boolean(),
  last_synced_at: z.string().nullable().optional(),
  attribution: AttributionInfoSchema.nullable().optional(),
});
export type AuditoriumSummary = z.infer<typeof AuditoriumSummarySchema>;

export const AuditoriumDetailSchema = AuditoriumSummarySchema.extend({
  seats: z.array(SeatSchema),
});
export type AuditoriumDetail = z.infer<typeof AuditoriumDetailSchema>;

export const AuditoriumListResponseSchema = z.object({
  items: z.array(AuditoriumSummarySchema),
  pagination: PaginationMetaSchema,
  data_source: DataSourceModeSchema,
  attribution: AttributionInfoSchema,
});
export type AuditoriumListResponse = z.infer<
  typeof AuditoriumListResponseSchema
>;
