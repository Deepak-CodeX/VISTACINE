import {
  ApiErrorSchema,
  AuditoriumDetailSchema,
  AuditoriumListResponseSchema,
  CanonicalSlugSchema,
  CinemaChainListResponseSchema,
  CinemaChainSchema,
  CityListResponseSchema,
  CitySchema,
  ExhibitionFormatCodeSchema,
  GenreListResponseSchema,
  HealthResponseSchema,
  IsoCountryCodeSchema,
  MovieDetailSchema,
  MovieListResponseSchema,
  MovieStatusSchema,
  VenueDetailSchema,
  VenueFacilityCodeSchema,
  VenueListResponseSchema,
  VenueOperatingStatusSchema,
  type AuditoriumDetail,
  type AuditoriumListResponse,
  type CinemaChain,
  type CinemaChainListResponse,
  type City,
  type CityListResponse,
  type ExhibitionFormatCode,
  type GenreListResponse,
  type HealthResponse,
  type MovieDetail,
  type MovieListResponse,
  type MovieStatus,
  type VenueDetail,
  type VenueFacilityCode,
  type VenueListResponse,
  type VenueOperatingStatus,
} from "@vistacine/contracts";
import { z } from "zod";

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly requestId?: string;

  constructor(
    message: string,
    status: number,
    code = "API_ERROR",
    requestId?: string
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.requestId = requestId;
  }
}

export interface ApiClientOptions {
  baseUrl: string;
  fetchImpl?: typeof fetch;
}

export interface ListMoviesParams {
  status?: MovieStatus;
  query?: string;
  language?: string;
  genre?: string;
  city?: string;
  page?: number;
  pageSize?: number;
}

export interface ListCitiesParams {
  query?: string;
  country?: string;
  state?: string;
  timezone?: string;
  activeOnly?: boolean;
  page?: number;
  pageSize?: number;
}

export interface ListChainsParams {
  query?: string;
  country?: string;
  activeOnly?: boolean;
  page?: number;
  pageSize?: number;
}

export interface ListVenuesParams {
  query?: string;
  city?: string;
  country?: string;
  chain?: string;
  independentOnly?: boolean;
  format?: ExhibitionFormatCode;
  facility?: VenueFacilityCode;
  accessibleOnly?: boolean;
  status?: VenueOperatingStatus;
  activeOnly?: boolean;
  page?: number;
  pageSize?: number;
}

export interface ListVenueAuditoriumsParams {
  format?: ExhibitionFormatCode;
  status?: VenueOperatingStatus;
  activeOnly?: boolean;
  hasBalcony?: boolean;
  accessibleOnly?: boolean;
  page?: number;
  pageSize?: number;
}

const ListVenueAuditoriumsParamsSchema = z.object({
  format: ExhibitionFormatCodeSchema.optional(),
  status: VenueOperatingStatusSchema.optional(),
  activeOnly: z.boolean().optional(),
  hasBalcony: z.boolean().optional(),
  accessibleOnly: z.boolean().optional(),
  page: z.number().int().min(1).optional(),
  pageSize: z.number().int().min(1).max(100).optional(),
});

const ListMoviesParamsSchema = z.object({
  status: MovieStatusSchema.optional(),
  query: z.string().optional(),
  language: z.string().optional(),
  genre: z.string().optional(),
  city: z.string().optional(),
  page: z.number().int().min(1).optional(),
  pageSize: z.number().int().min(1).max(100).optional(),
});

const ListCitiesParamsSchema = z.object({
  query: z.string().optional(),
  country: IsoCountryCodeSchema.optional(),
  state: z.string().optional(),
  timezone: z.string().optional(),
  activeOnly: z.boolean().optional(),
  page: z.number().int().min(1).optional(),
  pageSize: z.number().int().min(1).max(100).optional(),
});

const ListChainsParamsSchema = z.object({
  query: z.string().optional(),
  country: IsoCountryCodeSchema.optional(),
  activeOnly: z.boolean().optional(),
  page: z.number().int().min(1).optional(),
  pageSize: z.number().int().min(1).max(100).optional(),
});

const ListVenuesParamsSchema = z
  .object({
    query: z.string().optional(),
    city: CanonicalSlugSchema.optional(),
    country: IsoCountryCodeSchema.optional(),
    chain: CanonicalSlugSchema.optional(),
    independentOnly: z.boolean().optional(),
    format: ExhibitionFormatCodeSchema.optional(),
    facility: VenueFacilityCodeSchema.optional(),
    accessibleOnly: z.boolean().optional(),
    status: VenueOperatingStatusSchema.optional(),
    activeOnly: z.boolean().optional(),
    page: z.number().int().min(1).optional(),
    pageSize: z.number().int().min(1).max(100).optional(),
  })
  .refine((val) => !(val.independentOnly && val.chain), {
    message: "Cannot combine chain filter with independentOnly=true",
  });

function buildMoviesQueryString(params?: ListMoviesParams): string {
  if (!params) {
    return "";
  }

  const parsed = ListMoviesParamsSchema.safeParse(params);
  if (!parsed.success) {
    throw new ApiClientError(
      parsed.error.issues[0]?.message ?? "Invalid movie filter parameters",
      400,
      "INVALID_QUERY_PARAMS"
    );
  }

  const searchParams = new URLSearchParams();
  const { status, query, language, genre, city, page, pageSize } = parsed.data;

  if (status) searchParams.set("status", status);
  if (query && query.trim()) searchParams.set("q", query.trim());
  if (language && language.trim() && language !== "all") {
    searchParams.set("language", language.trim());
  }
  if (genre && genre.trim() && genre !== "all") {
    searchParams.set("genre", genre.trim());
  }
  if (city && city.trim() && city !== "all") {
    searchParams.set("city", city.trim());
  }
  if (page !== undefined) searchParams.set("page", String(page));
  if (pageSize !== undefined) searchParams.set("page_size", String(pageSize));

  const serialized = searchParams.toString();
  return serialized ? `?${serialized}` : "";
}

function buildCitiesQueryString(params?: ListCitiesParams): string {
  if (!params) {
    return "";
  }

  const normalizedParams = {
    ...params,
    country: params.country ? params.country.trim().toUpperCase() : undefined,
  };
  const parsed = ListCitiesParamsSchema.safeParse(normalizedParams);
  if (!parsed.success) {
    throw new ApiClientError(
      parsed.error.issues[0]?.message ?? "Invalid city filter parameters",
      400,
      "INVALID_QUERY_PARAMS"
    );
  }

  const searchParams = new URLSearchParams();
  const { query, country, state, timezone, activeOnly, page, pageSize } =
    parsed.data;

  if (query && query.trim()) searchParams.set("q", query.trim());
  if (country) searchParams.set("country", country);
  if (state && state.trim()) searchParams.set("state", state.trim());
  if (timezone && timezone.trim()) searchParams.set("timezone", timezone.trim());
  if (activeOnly !== undefined) {
    searchParams.set("active_only", String(activeOnly));
  }
  if (page !== undefined) searchParams.set("page", String(page));
  if (pageSize !== undefined) searchParams.set("page_size", String(pageSize));

  const serialized = searchParams.toString();
  return serialized ? `?${serialized}` : "";
}

function buildChainsQueryString(params?: ListChainsParams): string {
  if (!params) {
    return "";
  }

  const normalizedParams = {
    ...params,
    country: params.country ? params.country.trim().toUpperCase() : undefined,
  };
  const parsed = ListChainsParamsSchema.safeParse(normalizedParams);
  if (!parsed.success) {
    throw new ApiClientError(
      parsed.error.issues[0]?.message ?? "Invalid cinema chain filter parameters",
      400,
      "INVALID_QUERY_PARAMS"
    );
  }

  const searchParams = new URLSearchParams();
  const { query, country, activeOnly, page, pageSize } = parsed.data;
  if (query && query.trim()) searchParams.set("q", query.trim());
  if (country) searchParams.set("country", country);
  if (activeOnly !== undefined) searchParams.set("active_only", String(activeOnly));
  if (page !== undefined) searchParams.set("page", String(page));
  if (pageSize !== undefined) searchParams.set("page_size", String(pageSize));

  const serialized = searchParams.toString();
  return serialized ? `?${serialized}` : "";
}

function buildVenuesQueryString(params?: ListVenuesParams): string {
  if (!params) {
    return "";
  }

  const normalizedParams = {
    ...params,
    city: params.city && params.city.trim() ? params.city.trim().toLowerCase() : undefined,
    country: params.country ? params.country.trim().toUpperCase() : undefined,
    chain: params.chain && params.chain.trim() ? params.chain.trim().toLowerCase() : undefined,
  };
  const parsed = ListVenuesParamsSchema.safeParse(normalizedParams);
  if (!parsed.success) {
    throw new ApiClientError(
      parsed.error.issues[0]?.message ?? "Invalid venue filter parameters",
      400,
      "INVALID_QUERY_PARAMS"
    );
  }

  const searchParams = new URLSearchParams();
  const {
    query,
    city,
    country,
    chain,
    independentOnly,
    format,
    facility,
    accessibleOnly,
    status,
    activeOnly,
    page,
    pageSize,
  } = parsed.data;

  if (query && query.trim()) searchParams.set("q", query.trim());
  if (city) searchParams.set("city", city);
  if (country) searchParams.set("country", country);
  if (chain) searchParams.set("chain", chain);
  if (independentOnly !== undefined) {
    searchParams.set("independent_only", String(independentOnly));
  }
  if (format) searchParams.set("format", format);
  if (facility) searchParams.set("facility", facility);
  if (accessibleOnly !== undefined) {
    searchParams.set("accessible_only", String(accessibleOnly));
  }
  if (status) searchParams.set("status", status);
  if (activeOnly !== undefined) searchParams.set("active_only", String(activeOnly));
  if (page !== undefined) searchParams.set("page", String(page));
  if (pageSize !== undefined) searchParams.set("page_size", String(pageSize));

  const serialized = searchParams.toString();
  return serialized ? `?${serialized}` : "";
}

function buildAuditoriumsQueryString(
  params?: ListVenueAuditoriumsParams
): string {
  if (!params) {
    return "";
  }

  const parsed = ListVenueAuditoriumsParamsSchema.safeParse(params);
  if (!parsed.success) {
    throw new ApiClientError(
      parsed.error.issues[0]?.message ?? "Invalid auditorium filter parameters",
      400,
      "INVALID_QUERY_PARAMS"
    );
  }

  const searchParams = new URLSearchParams();
  const { format, status, activeOnly, hasBalcony, accessibleOnly, page, pageSize } =
    parsed.data;

  if (format) searchParams.set("format", format);
  if (status) searchParams.set("status", status);
  if (activeOnly !== undefined) searchParams.set("active_only", String(activeOnly));
  if (hasBalcony !== undefined) searchParams.set("has_balcony", String(hasBalcony));
  if (accessibleOnly !== undefined) {
    searchParams.set("accessible_only", String(accessibleOnly));
  }
  if (page !== undefined) searchParams.set("page", String(page));
  if (pageSize !== undefined) searchParams.set("page_size", String(pageSize));

  const serialized = searchParams.toString();
  return serialized ? `?${serialized}` : "";
}

export class VistacineApiClient {
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;

  constructor(options: ApiClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, "");
    this.fetchImpl =
      options.fetchImpl ??
      ((input: RequestInfo | URL, init?: RequestInit) =>
        globalThis.fetch(input, init));
  }

  async request<T>(
    path: string,
    schema: z.ZodType<T>,
    init?: RequestInit
  ): Promise<T> {
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    const fetchFn = this.fetchImpl;
    const response = await fetchFn(`${this.baseUrl}${normalizedPath}`, {
      ...init,
      headers: {
        Accept: "application/json",
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...init?.headers,
      },
    });

    const payload: unknown = await response.json().catch(() => null);

    if (!response.ok) {
      const parsedError = ApiErrorSchema.safeParse(payload);
      if (parsedError.success) {
        throw new ApiClientError(
          parsedError.data.message,
          response.status,
          parsedError.data.code,
          parsedError.data.request_id
        );
      }
      throw new ApiClientError(
        `Request failed with status ${response.status}`,
        response.status
      );
    }

    return schema.parse(payload);
  }

  async getHealth(init?: RequestInit): Promise<HealthResponse> {
    return this.request("/health", HealthResponseSchema, init);
  }

  async listMovies(
    params?: ListMoviesParams,
    init?: RequestInit
  ): Promise<MovieListResponse> {
    const qs = buildMoviesQueryString(params);
    return this.request(`/api/v1/movies${qs}`, MovieListResponseSchema, init);
  }

  async getMovieBySlug(slug: string, init?: RequestInit): Promise<MovieDetail> {
    const parsedSlug = CanonicalSlugSchema.safeParse(slug);
    if (!parsedSlug.success) {
      throw new ApiClientError(
        parsedSlug.error.issues[0]?.message ?? "Invalid movie slug",
        400,
        "INVALID_SLUG"
      );
    }
    return this.request(
      `/api/v1/movies/${encodeURIComponent(parsedSlug.data)}`,
      MovieDetailSchema,
      init
    );
  }

  async listGenres(init?: RequestInit): Promise<GenreListResponse> {
    return this.request("/api/v1/genres", GenreListResponseSchema, init);
  }

  async listCities(
    params?: ListCitiesParams,
    init?: RequestInit
  ): Promise<CityListResponse> {
    const qs = buildCitiesQueryString(params);
    return this.request(`/api/v1/cities${qs}`, CityListResponseSchema, init);
  }

  async getCityBySlug(slug: string, init?: RequestInit): Promise<City> {
    const parsedSlug = CanonicalSlugSchema.safeParse(slug);
    if (!parsedSlug.success) {
      throw new ApiClientError(
        parsedSlug.error.issues[0]?.message ?? "Invalid city slug",
        400,
        "INVALID_SLUG"
      );
    }
    return this.request(
      `/api/v1/cities/${encodeURIComponent(parsedSlug.data)}`,
      CitySchema,
      init
    );
  }

  async listChains(
    params?: ListChainsParams,
    init?: RequestInit
  ): Promise<CinemaChainListResponse> {
    const qs = buildChainsQueryString(params);
    return this.request(
      `/api/v1/chains${qs}`,
      CinemaChainListResponseSchema,
      init
    );
  }

  async getChainBySlug(slug: string, init?: RequestInit): Promise<CinemaChain> {
    const parsedSlug = CanonicalSlugSchema.safeParse(slug);
    if (!parsedSlug.success) {
      throw new ApiClientError(
        parsedSlug.error.issues[0]?.message ?? "Invalid cinema chain slug",
        400,
        "INVALID_SLUG"
      );
    }
    return this.request(
      `/api/v1/chains/${encodeURIComponent(parsedSlug.data)}`,
      CinemaChainSchema,
      init
    );
  }

  async listVenues(
    params?: ListVenuesParams,
    init?: RequestInit
  ): Promise<VenueListResponse> {
    const qs = buildVenuesQueryString(params);
    return this.request(`/api/v1/venues${qs}`, VenueListResponseSchema, init);
  }

  async getVenueBySlug(slug: string, init?: RequestInit): Promise<VenueDetail> {
    const parsedSlug = CanonicalSlugSchema.safeParse(slug);
    if (!parsedSlug.success) {
      throw new ApiClientError(
        parsedSlug.error.issues[0]?.message ?? "Invalid venue slug",
        400,
        "INVALID_SLUG"
      );
    }
    return this.request(
      `/api/v1/venues/${encodeURIComponent(parsedSlug.data)}`,
      VenueDetailSchema,
      init
    );
  }

  async listVenueAuditoriums(
    venueSlug: string,
    params?: ListVenueAuditoriumsParams,
    init?: RequestInit
  ): Promise<AuditoriumListResponse> {
    const parsedVenueSlug = CanonicalSlugSchema.safeParse(venueSlug);
    if (!parsedVenueSlug.success) {
      throw new ApiClientError(
        parsedVenueSlug.error.issues[0]?.message ?? "Invalid venue slug",
        400,
        "INVALID_SLUG"
      );
    }
    const qs = buildAuditoriumsQueryString(params);
    return this.request(
      `/api/v1/venues/${encodeURIComponent(parsedVenueSlug.data)}/auditoriums${qs}`,
      AuditoriumListResponseSchema,
      init
    );
  }

  async getVenueAuditorium(
    venueSlug: string,
    auditoriumSlug: string,
    init?: RequestInit
  ): Promise<AuditoriumDetail> {
    const parsedVenueSlug = CanonicalSlugSchema.safeParse(venueSlug);
    if (!parsedVenueSlug.success) {
      throw new ApiClientError(
        parsedVenueSlug.error.issues[0]?.message ?? "Invalid venue slug",
        400,
        "INVALID_SLUG"
      );
    }
    const parsedAudiSlug = CanonicalSlugSchema.safeParse(auditoriumSlug);
    if (!parsedAudiSlug.success) {
      throw new ApiClientError(
        parsedAudiSlug.error.issues[0]?.message ?? "Invalid auditorium slug",
        400,
        "INVALID_SLUG"
      );
    }
    return this.request(
      `/api/v1/venues/${encodeURIComponent(parsedVenueSlug.data)}/auditoriums/${encodeURIComponent(parsedAudiSlug.data)}`,
      AuditoriumDetailSchema,
      init
    );
  }
}

export function createApiClient(options: ApiClientOptions): VistacineApiClient {
  return new VistacineApiClient(options);
}
