export type {
  AttributionInfo,
  DataSourceMode,
  Genre,
  GenreListResponse,
  MovieDetail,
  MovieListResponse,
  MovieMedia,
  MovieRecord,
  MovieStatus,
  MovieSummary,
  PaginationMeta,
  PersonCredit,
} from "@vistacine/contracts";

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
  status?: "now_showing" | "coming_soon";
  page?: number;
  pageSize?: number;
}
