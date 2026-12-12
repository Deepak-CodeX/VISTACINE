import { z } from "zod";

export const DataSourceModeSchema = z.enum(["fixture", "tmdb", "operator"]);
export type DataSourceMode = z.infer<typeof DataSourceModeSchema>;

export const MovieStatusSchema = z.enum(["now_showing", "coming_soon"]);
export type MovieStatus = z.infer<typeof MovieStatusSchema>;

export const CanonicalSlugSchema = z
  .string()
  .trim()
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Slug must be lowercase alphanumeric hyphenated (e.g. monsoon-meridian)"
  );
export type CanonicalSlug = z.infer<typeof CanonicalSlugSchema>;

export const IsoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must follow YYYY-MM-DD format");

export const AttributionInfoSchema = z.object({
  provider: DataSourceModeSchema,
  required: z.boolean(),
  notice: z.string().nullable().optional(),
  logo_alt: z.string().nullable().optional(),
  commercial_cleared: z.boolean().default(false),
});
export type AttributionInfo = z.infer<typeof AttributionInfoSchema>;

export const GenreSchema = z.object({
  id: z.string().min(1),
  slug: CanonicalSlugSchema,
  name: z.string().min(1),
  external_id: z.string().nullable().optional(),
});
export type Genre = z.infer<typeof GenreSchema>;

export const CreditRoleTypeSchema = z.enum(["cast", "crew"]);
export type CreditRoleType = z.infer<typeof CreditRoleTypeSchema>;

export const PersonCreditSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  role_type: CreditRoleTypeSchema,
  character_name: z.string().nullable().optional(),
  job: z.string().nullable().optional(),
  department: z.string().nullable().optional(),
  profile_url: z.string().nullable().optional(),
  billing_order: z.number().int().nonnegative().nullable().optional(),
});
export type PersonCredit = z.infer<typeof PersonCreditSchema>;

export const MovieMediaKindSchema = z.enum([
  "poster",
  "backdrop",
  "trailer",
  "teaser",
  "still",
]);
export type MovieMediaKind = z.infer<typeof MovieMediaKindSchema>;

export const MovieMediaSchema = z.object({
  id: z.string().min(1),
  kind: MovieMediaKindSchema,
  url: z.string().min(1),
  title: z.string().nullable().optional(),
  aspect_ratio: z.string().nullable().optional(),
  is_primary: z.boolean().default(false),
  provider_key: z.string().nullable().optional(),
});
export type MovieMedia = z.infer<typeof MovieMediaSchema>;

export const MovieSummarySchema = z.object({
  id: z.string().min(1),
  slug: CanonicalSlugSchema,
  title: z.string().min(1),
  tagline: z.string().nullable().optional(),
  language: z.string().min(1),
  genres: z.array(GenreSchema),
  runtime_minutes: z.number().int().positive().nullable().optional(),
  certification: z.string().nullable().optional(),
  release_date: IsoDateSchema.nullable().optional(),
  release_label: z.string().min(1),
  status: MovieStatusSchema,
  poster_url: z.string().min(1),
  backdrop_url: z.string().nullable().optional(),
  formats: z.array(z.string()).default([]),
  cities: z.array(z.string()).default([]),
  featured_in_hero: z.boolean().default(false),
  data_source: DataSourceModeSchema,
  is_sample_fixture: z.boolean(),
  attribution: AttributionInfoSchema.nullable().optional(),
});
export type MovieSummary = z.infer<typeof MovieSummarySchema>;

export const MovieExternalIdsSchema = z.object({
  tmdb_id: z.number().int().positive().nullable().optional(),
  imdb_id: z.string().nullable().optional(),
});
export type MovieExternalIds = z.infer<typeof MovieExternalIdsSchema>;

export const MovieDetailSchema = MovieSummarySchema.extend({
  synopsis: z.string().min(1),
  original_title: z.string().nullable().optional(),
  cast: z.array(PersonCreditSchema).default([]),
  crew: z.array(PersonCreditSchema).default([]),
  media: z.array(MovieMediaSchema).default([]),
  external_ids: MovieExternalIdsSchema.optional(),
});
export type MovieDetail = z.infer<typeof MovieDetailSchema>;

/**
 * Canonical full movie record shared across providers and services.
 */
export const MovieRecordSchema = MovieDetailSchema;
export type MovieRecord = MovieDetail;

export const PaginationMetaSchema = z.object({
  page: z.number().int().min(1),
  page_size: z.number().int().min(1).max(100),
  total_items: z.number().int().nonnegative(),
  total_pages: z.number().int().nonnegative(),
  has_next: z.boolean(),
  has_previous: z.boolean(),
});
export type PaginationMeta = z.infer<typeof PaginationMetaSchema>;

export const MovieListResponseSchema = z.object({
  items: z.array(MovieSummarySchema),
  pagination: PaginationMetaSchema,
  data_source: DataSourceModeSchema,
  attribution: AttributionInfoSchema,
});
export type MovieListResponse = z.infer<typeof MovieListResponseSchema>;

export const GenreListResponseSchema = z.object({
  items: z.array(GenreSchema),
  data_source: DataSourceModeSchema,
});
export type GenreListResponse = z.infer<typeof GenreListResponseSchema>;
