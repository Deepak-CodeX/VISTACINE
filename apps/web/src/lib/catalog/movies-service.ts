import { ApiClientError, type ListMoviesParams } from "@vistacine/api-client";
import type {
  AttributionInfo,
  Genre,
  MovieDetail,
  MovieListResponse,
} from "@vistacine/contracts";
import { getApiClient } from "@/lib/api";
import {
  buildFixtureMovieListResponse,
  FIXTURE_ATTRIBUTION,
  fixtureCatalogRepository,
  SAMPLE_GENRES,
} from "./fixtures";
import type { CatalogFilterParams } from "./types";

export type CatalogConnectionMode = "api" | "fixture-fallback";

export interface InitialCatalogPayload {
  nowShowing: MovieListResponse;
  comingSoon: MovieListResponse;
  genres: Genre[];
  attribution: AttributionInfo;
  connectionMode: CatalogConnectionMode;
}

export interface MovieDetailLoadResult {
  movie: MovieDetail | null;
  connectionMode: CatalogConnectionMode;
  errorMessage: string | null;
}

function toApiParams(params: CatalogFilterParams): ListMoviesParams {
  return {
    status: params.status,
    query: params.query,
    language: params.language,
    genre: params.genre,
    city: params.citySlug,
    page: params.page,
    pageSize: params.pageSize,
  };
}

/**
 * Load initial movies and genres from the FastAPI backend via @vistacine/api-client.
 * Falls back cleanly to canonical development fixtures when the API server is offline
 * (e.g., static Next.js build or standalone frontend preview).
 */
export async function loadInitialMovieCatalog(): Promise<InitialCatalogPayload> {
  const client = getApiClient();

  try {
    const [nowShowing, comingSoon, genresRes] = await Promise.all([
      client.listMovies(
        { status: "now_showing", page: 1, pageSize: 12 },
        { cache: "no-store" }
      ),
      client.listMovies(
        { status: "coming_soon", page: 1, pageSize: 12 },
        { cache: "no-store" }
      ),
      client.listGenres({ cache: "no-store" }),
    ]);

    return {
      nowShowing,
      comingSoon,
      genres: genresRes.items,
      attribution: nowShowing.attribution,
      connectionMode: "api",
    };
  } catch {
    return {
      nowShowing: buildFixtureMovieListResponse({
        status: "now_showing",
        page: 1,
        pageSize: 12,
      }),
      comingSoon: buildFixtureMovieListResponse({
        status: "coming_soon",
        page: 1,
        pageSize: 12,
      }),
      genres: [...SAMPLE_GENRES],
      attribution: FIXTURE_ATTRIBUTION,
      connectionMode: "fixture-fallback",
    };
  }
}

/**
 * Load full movie detail via @vistacine/api-client with deterministic fixture fallback
 * only when the backend server is unreachable. Explicit 404/400 API responses return null.
 */
export async function loadMovieDetailBySlug(
  slug: string
): Promise<MovieDetailLoadResult> {
  const client = getApiClient();

  try {
    const movie = await client.getMovieBySlug(slug, {
      cache: "no-store",
    });
    return {
      movie,
      connectionMode: "api",
      errorMessage: null,
    };
  } catch (error) {
    if (error instanceof ApiClientError) {
      if (error.status === 404 || error.status === 400) {
        return {
          movie: null,
          connectionMode: "api",
          errorMessage: null,
        };
      }
      return {
        movie: fixtureCatalogRepository.getMovieBySlug(slug) ?? null,
        connectionMode: "fixture-fallback",
        errorMessage: error.message,
      };
    }

    return {
      movie: fixtureCatalogRepository.getMovieBySlug(slug) ?? null,
      connectionMode: "fixture-fallback",
      errorMessage: null,
    };
  }
}

/**
 * Query movies directly through @vistacine/api-client (preserving API errors for UI retry).
 */
export async function queryMoviesFromApi(
  params: CatalogFilterParams,
  signal?: AbortSignal
): Promise<MovieListResponse> {
  const client = getApiClient();
  return client.listMovies(toApiParams(params), { signal });
}
