import { z } from "zod";
import { CitySchema, CountrySchema, IanaTimezoneSchema } from "./geography";
import {
  AttributionInfoSchema,
  CanonicalSlugSchema,
  DataSourceModeSchema,
  PaginationMetaSchema,
} from "./movies";

export const VenueOperatingStatusSchema = z.enum([
  "active",
  "coming_soon",
  "temporarily_closed",
  "inactive",
]);
export type VenueOperatingStatus = z.infer<typeof VenueOperatingStatusSchema>;

export const ExhibitionFormatCodeSchema = z.enum([
  "standard_2d",
  "imax",
  "dolby_cinema",
  "4dx",
  "luxe",
  "directors_salon",
  "laser_projection",
]);
export type ExhibitionFormatCode = z.infer<typeof ExhibitionFormatCodeSchema>;

export const VenueFacilityCodeSchema = z.enum([
  "wheelchair_access",
  "companion_seating",
  "assistive_listening",
  "closed_captioning",
  "elevators",
  "valet_parking",
  "accessible_parking",
  "gourmet_lounge",
  "recliner_seating",
  "fnb_service",
]);
export type VenueFacilityCode = z.infer<typeof VenueFacilityCodeSchema>;

export const CinemaChainSchema = z.object({
  id: z.string().min(1),
  slug: CanonicalSlugSchema,
  name: z.string().min(1),
  legal_name: z.string().nullable().optional(),
  website_url: z.string().nullable().optional(),
  headquarters_country: CountrySchema.nullable().optional(),
  is_active: z.boolean(),
  data_source: DataSourceModeSchema,
  is_sample_fixture: z.boolean(),
  attribution: AttributionInfoSchema.nullable().optional(),
});
export type CinemaChain = z.infer<typeof CinemaChainSchema>;

export const CinemaChainListResponseSchema = z.object({
  items: z.array(CinemaChainSchema),
  pagination: PaginationMetaSchema,
  data_source: DataSourceModeSchema,
  attribution: AttributionInfoSchema,
});
export type CinemaChainListResponse = z.infer<
  typeof CinemaChainListResponseSchema
>;

export const VenueFormatSchema = z.object({
  format_code: ExhibitionFormatCodeSchema,
  display_name: z.string().min(1),
});
export type VenueFormat = z.infer<typeof VenueFormatSchema>;

export const VenueFacilitySchema = z.object({
  facility_code: VenueFacilityCodeSchema,
  display_name: z.string().min(1),
  details: z.string().nullable().optional(),
  is_accessible_feature: z.boolean(),
});
export type VenueFacility = z.infer<typeof VenueFacilitySchema>;

export const VenueSummarySchema = z.object({
  id: z.string().min(1),
  slug: CanonicalSlugSchema,
  name: z.string().min(1),
  operating_status: VenueOperatingStatusSchema,
  city: CitySchema,
  chain: CinemaChainSchema.nullable().optional(),
  is_independent: z.boolean(),
  district: z.string().nullable().optional(),
  address_line1: z.string().min(1),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  iana_timezone: IanaTimezoneSchema,
  image_url: z.string().nullable().optional(),
  signature_feature: z.string().nullable().optional(),
  supported_formats: z.array(VenueFormatSchema),
  facilities: z.array(VenueFacilitySchema),
  data_source: DataSourceModeSchema,
  external_provider: z.string().nullable().optional(),
  is_sample_fixture: z.boolean(),
  last_synced_at: z.string().nullable().optional(),
  attribution: AttributionInfoSchema.nullable().optional(),
});
export type VenueSummary = z.infer<typeof VenueSummarySchema>;

export const VenueDetailSchema = VenueSummarySchema.extend({
  address_line2: z.string().nullable().optional(),
  postal_code: z.string().nullable().optional(),
  phone_number: z.string().nullable().optional(),
  website_url: z.string().nullable().optional(),
});
export type VenueDetail = z.infer<typeof VenueDetailSchema>;

export const VenueListResponseSchema = z.object({
  items: z.array(VenueSummarySchema),
  pagination: PaginationMetaSchema,
  data_source: DataSourceModeSchema,
  attribution: AttributionInfoSchema,
});
export type VenueListResponse = z.infer<typeof VenueListResponseSchema>;
