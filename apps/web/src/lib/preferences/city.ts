import { z } from "zod";
import { SAMPLE_CITIES } from "../catalog/fixtures";

export const DEFAULT_CITY_SLUG = "mumbai";
export const CITY_STORAGE_KEY = "vistacine.sample_city";

const allowedSlugs = SAMPLE_CITIES.map((city) => city.slug);

const CitySlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .refine((value) => allowedSlugs.includes(value));

/**
 * Safely parses a persisted city slug from untrusted browser storage.
 * Rejects invalid or tampered values and falls back to DEFAULT_CITY_SLUG.
 */
export function parseStoredCitySlug(raw: string | null | undefined): string {
  if (!raw) {
    return DEFAULT_CITY_SLUG;
  }
  const result = CitySlugSchema.safeParse(raw);
  return result.success ? result.data : DEFAULT_CITY_SLUG;
}

export function getCityBySlug(slug: string) {
  return (
    SAMPLE_CITIES.find((city) => city.slug === slug) ??
    SAMPLE_CITIES.find((city) => city.slug === DEFAULT_CITY_SLUG)!
  );
}
