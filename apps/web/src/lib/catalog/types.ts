export type MovieStatus = "now_showing" | "coming_soon";

export interface MovieRecord {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  synopsis: string;
  language: string;
  genres: readonly string[];
  runtimeMinutes: number | null;
  certification: string | null;
  releaseLabel: string;
  status: MovieStatus;
  posterUrl: string;
  formats: readonly string[];
  cities: readonly string[];
  featuredInHero?: boolean;
  isSampleFixture: true;
}

export interface CityRecord {
  slug: string;
  name: string;
  regionLabel: string;
  isSampleFixture: true;
}

export interface CinemaVenueRecord {
  id: string;
  slug: string;
  name: string;
  citySlug: string;
  cityName: string;
  district: string;
  addressSample: string;
  auditoriumCount: number;
  formats: readonly string[];
  accessibilityNotes: readonly string[];
  signatureFeature: string;
  imageUrl: string;
  isSampleFixture: true;
}

export interface ExperienceFormatRecord {
  id: string;
  name: string;
  tier: "Standard" | "Premium" | "Large Format" | "Boutique";
  summary: string;
  technicalNote: string;
  isIllustrative: true;
}

export interface OfferPreviewRecord {
  id: string;
  title: string;
  category: string;
  summary: string;
  availabilityNote: string;
  isIllustrative: true;
}

export interface CatalogFilterParams {
  query?: string;
  language?: string;
  genre?: string;
  citySlug?: string;
  status?: MovieStatus;
}

/**
 * Typed discovery boundary allowing Phase 2 TMDB / FastAPI adapters
 * to replace Phase 1 fixtures without rewriting UI components.
 */
export interface CatalogRepository {
  listMovies(params?: CatalogFilterParams): MovieRecord[];
  getMovieBySlug(slug: string): MovieRecord | undefined;
  listCities(): CityRecord[];
  listCinemas(citySlug?: string): CinemaVenueRecord[];
  listExperienceFormats(): ExperienceFormatRecord[];
  listOffers(): OfferPreviewRecord[];
}
