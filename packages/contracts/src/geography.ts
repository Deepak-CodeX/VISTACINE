import { z } from "zod";
import {
  AttributionInfoSchema,
  CanonicalSlugSchema,
  DataSourceModeSchema,
  PaginationMetaSchema,
} from "./movies";

export const IsoCountryCodeSchema = z
  .string()
  .trim()
  .regex(/^[A-Z]{2}$/, "Country code must be 2 uppercase ISO letters (e.g. IN)");

const FIXED_OFFSET_TZ_RE = /^(?:UTC|GMT)?[+-]\d{1,2}(?::?\d{2})?$|^Etc\/GMT/i;
const IANA_TZ_SHAPE_RE = /^(?:UTC|[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+)+)$/;

export const IanaTimezoneSchema = z
  .string()
  .trim()
  .refine(
    (value) => !FIXED_OFFSET_TZ_RE.test(value) && IANA_TZ_SHAPE_RE.test(value),
    "Must be a canonical IANA timezone identifier (e.g. Asia/Kolkata), not a fixed offset"
  );

export const CountrySchema = z.object({
  id: z.string().min(1),
  iso_code: IsoCountryCodeSchema,
  name: z.string().min(1),
});
export type Country = z.infer<typeof CountrySchema>;

export const StateRegionSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(1).max(16),
  name: z.string().min(1),
});
export type StateRegion = z.infer<typeof StateRegionSchema>;

export const CitySchema = z.object({
  id: z.string().min(1),
  slug: CanonicalSlugSchema,
  name: z.string().min(1),
  country: CountrySchema,
  state: StateRegionSchema.nullable().optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  iana_timezone: IanaTimezoneSchema,
  is_active: z.boolean(),
  data_source: DataSourceModeSchema,
  is_sample_fixture: z.boolean(),
  attribution: AttributionInfoSchema.nullable().optional(),
});
export type City = z.infer<typeof CitySchema>;

export const CityListResponseSchema = z.object({
  items: z.array(CitySchema),
  pagination: PaginationMetaSchema,
  data_source: DataSourceModeSchema,
  attribution: AttributionInfoSchema,
});
export type CityListResponse = z.infer<typeof CityListResponseSchema>;
