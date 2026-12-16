import {
  ApiErrorSchema,
  CanonicalSlugSchema,
  CityListResponseSchema,
  CitySchema,
  GenreListResponseSchema,
  HealthResponseSchema,
  IsoCountryCodeSchema,
  MovieDetailSchema,
  MovieListResponseSchema,
  MovieStatusSchema,
  type City,
  type CityListResponse,
  type GenreListResponse,
  type HealthResponse,
  type MovieDetail,
  type MovieListResponse,
  type MovieStatus,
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
}

export function createApiClient(options: ApiClientOptions): VistacineApiClient {
  return new VistacineApiClient(options);
}
