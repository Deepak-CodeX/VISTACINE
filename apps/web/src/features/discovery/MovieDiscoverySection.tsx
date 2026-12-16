"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ApiClientError } from "@vistacine/api-client";
import type { Genre, MovieListResponse } from "@vistacine/contracts";
import {
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { MovieAttributionBanner } from "@/components/movies/MovieAttributionBanner";
import { MovieCard, MovieCardSkeleton } from "@/components/movies/MovieCard";
import { DiscoveryErrorState, ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { useCityPreference } from "@/hooks/use-city-preference";
import { filterMovies } from "@/lib/catalog/fixtures";
import {
  queryMoviesFromApi,
  type CatalogConnectionMode,
} from "@/lib/catalog/movies-service";

const LazyFeaturedPanorama = dynamic(
  () =>
    import("@/features/panorama/FeaturedPanorama").then(
      (mod) => mod.FeaturedPanorama
    ),
  {
    ssr: false,
    loading: () => (
      <div className="grid gap-4 rounded-2xl border border-[var(--vc-border-subtle)] bg-[var(--vc-surface)] p-6 sm:grid-cols-3">
        <MovieCardSkeleton />
        <MovieCardSkeleton />
        <MovieCardSkeleton />
      </div>
    ),
  }
);

interface MovieDiscoverySectionProps {
  initialNowShowing: MovieListResponse;
  initialComingSoon: MovieListResponse;
  genres: readonly Genre[];
  initialConnectionMode?: CatalogConnectionMode;
}

export function MovieDiscoverySection({
  initialNowShowing,
  initialComingSoon,
  genres,
  initialConnectionMode = "fixture-fallback",
}: MovieDiscoverySectionProps) {
  const { activeCity, citySlug } = useCityPreference();
  const [query, setQuery] = useState("");
  const [languageFilter, setLanguageFilter] = useState("all");
  const [genreFilter, setGenreFilter] = useState("all");
  const [cityFilterEnabled, setCityFilterEnabled] = useState(false);
  const [page, setPage] = useState(1);
  const [showPanorama, setShowPanorama] = useState(false);

  const [connectionMode, setConnectionMode] =
    useState<CatalogConnectionMode>(initialConnectionMode);
  const [apiResponse, setApiResponse] =
    useState<MovieListResponse>(initialNowShowing);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retryCounter, setRetryCounter] = useState(0);
  const hasInteractedRef = useRef(false);

  const availableLanguages = useMemo(() => {
    const tokens = new Set<string>();
    for (const movie of initialNowShowing.items) {
      for (const part of movie.language.split("/")) {
        const trimmed = part.trim();
        if (trimmed) tokens.add(trimmed);
      }
    }
    return ["all", ...Array.from(tokens)];
  }, [initialNowShowing.items]);

  const availableGenres = useMemo(() => {
    if (genres.length > 0) {
      return genres;
    }
    const map = new Map<string, Genre>();
    for (const movie of initialNowShowing.items) {
      for (const genre of movie.genres) {
        map.set(genre.slug, genre);
      }
    }
    return Array.from(map.values());
  }, [genres, initialNowShowing.items]);

  const runApiQuery = useCallback(
    async (signal: AbortSignal) => {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const response = await queryMoviesFromApi(
          {
            status: "now_showing",
            query: query.trim() || undefined,
            language: languageFilter,
            genre: genreFilter,
            citySlug: cityFilterEnabled ? citySlug : undefined,
            page,
            pageSize: initialNowShowing.pagination.page_size || 12,
          },
          signal
        );
        if (!signal.aborted) {
          setApiResponse(response);
          setIsLoading(false);
        }
      } catch (error) {
        if (signal.aborted) return;
        const message =
          error instanceof ApiClientError
            ? error.message
            : error instanceof Error
              ? `Unable to reach the movie discovery API (${error.name}: ${error.message}).`
              : "Unable to reach the movie discovery API. Check that the backend server is running.";
        setErrorMessage(message);
        setIsLoading(false);
      }
    },
    [
      query,
      languageFilter,
      genreFilter,
      cityFilterEnabled,
      citySlug,
      page,
      initialNowShowing.pagination.page_size,
    ]
  );

  useEffect(() => {
    if (connectionMode !== "api") {
      return;
    }
    if (!hasInteractedRef.current && retryCounter === 0) {
      return;
    }

    const controller = new AbortController();
    const delayMs = query.trim() ? 180 : 0;
    const timer = window.setTimeout(() => {
      void runApiQuery(controller.signal);
    }, delayMs);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [connectionMode, query, runApiQuery, retryCounter]);

  const activeData = useMemo<MovieListResponse>(() => {
    if (connectionMode === "api") {
      return apiResponse;
    }
    const pageSize = initialNowShowing.pagination.page_size || 12;
    const filtered = filterMovies(initialNowShowing.items, {
      query,
      language: languageFilter,
      genre: genreFilter,
      citySlug: cityFilterEnabled ? citySlug : undefined,
      status: "now_showing",
    });
    const totalItems = filtered.length;
    const totalPages = totalItems > 0 ? Math.ceil(totalItems / pageSize) : 0;
    const safePage = totalPages > 0 ? Math.min(page, totalPages) : 1;
    const start = (safePage - 1) * pageSize;

    return {
      items: filtered.slice(start, start + pageSize),
      pagination: {
        page: safePage,
        page_size: pageSize,
        total_items: totalItems,
        total_pages: totalPages,
        has_next: safePage < totalPages,
        has_previous: safePage > 1 && totalPages > 0,
      },
      data_source: initialNowShowing.data_source,
      attribution: initialNowShowing.attribution,
    };
  }, [
    connectionMode,
    apiResponse,
    initialNowShowing,
    query,
    languageFilter,
    genreFilter,
    cityFilterEnabled,
    citySlug,
    page,
  ]);

  const hasActiveFilters =
    query.trim() !== "" ||
    languageFilter !== "all" ||
    genreFilter !== "all" ||
    cityFilterEnabled;

  const markInteracted = () => {
    hasInteractedRef.current = true;
  };

  const resetFilters = () => {
    markInteracted();
    setQuery("");
    setLanguageFilter("all");
    setGenreFilter("all");
    setCityFilterEnabled(false);
    setPage(1);
    setErrorMessage(null);
  };

  const handleRetryApi = () => {
    hasInteractedRef.current = true;
    setConnectionMode("api");
    setRetryCounter((count) => count + 1);
  };

  const sourceLabel =
    activeData.data_source === "tmdb"
      ? "TMDB Catalogue · Licensed Feed"
      : connectionMode === "api"
        ? "API Fixture Feed · Live Endpoint"
        : "Curated Slate · Offline Fixtures";

  return (
    <ErrorBoundary
      fallbackTitle="Movie discovery unavailable"
      fallbackMessage="The movie discovery section encountered a rendering error."
    >
      {/* Now Showing */}
      <section
        id="now-showing"
        aria-labelledby="now-showing-heading"
        className="mx-auto max-w-[var(--vc-container-max)] px-4 py-16 sm:px-8 lg:px-12"
      >
        <div className="flex flex-col gap-6 border-b border-[var(--vc-border-subtle)] pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-[var(--vc-champagne)]">
              {sourceLabel}
            </p>
            <h2
              id="now-showing-heading"
              className="mt-2 text-3xl font-semibold tracking-tight text-[var(--vc-ivory)] sm:text-4xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Now Showing
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--vc-text-secondary)]">
              Filter releases by title, language, genre, or active sample city (
              <span suppressHydrationWarning>{activeCity.name}</span>).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {connectionMode === "fixture-fallback" && (
              <button
                type="button"
                onClick={handleRetryApi}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--vc-border-subtle)] bg-[var(--vc-surface)] px-4 py-2 text-xs font-medium text-[var(--vc-text-secondary)] transition-colors hover:border-[var(--vc-border-strong)] hover:text-[var(--vc-ivory)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--vc-focus-ring)]"
              >
                <RefreshCw className="h-3.5 w-3.5 text-[var(--vc-champagne)]" aria-hidden="true" />
                <span>Connect to API</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowPanorama((prev) => !prev)}
              aria-expanded={showPanorama}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--vc-border-strong)] bg-[var(--vc-surface)] px-4 py-2 text-xs font-medium uppercase tracking-wider text-[var(--vc-champagne)] transition-colors hover:bg-[var(--vc-surface-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--vc-focus-ring)]"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {showPanorama ? "Hide 3D Panorama" : "Launch 3D Panorama"}
              </span>
            </button>
          </div>
        </div>

        {/* Optional isolated 3D perspective panorama */}
        {showPanorama && (
          <div className="mt-8">
            <LazyFeaturedPanorama movies={activeData.items} />
          </div>
        )}

        {/* Filter & Search Toolbar */}
        <div className="mt-8 grid gap-4 rounded-2xl border border-[var(--vc-border-subtle)] bg-[var(--vc-surface)] p-4 sm:p-5 lg:grid-cols-[1.4fr_1fr_auto]">
          <div className="relative flex min-w-0 items-center">
            <Search
              className="pointer-events-none absolute left-3.5 h-4 w-4 text-[var(--vc-champagne)]"
              aria-hidden="true"
            />
            <label htmlFor="discovery-search-input" className="sr-only">
              Search sample movies
            </label>
            <input
              id="discovery-search-input"
              type="search"
              value={query}
              onChange={(event) => {
                markInteracted();
                setQuery(event.target.value);
                setPage(1);
              }}
              placeholder="Search title, genre, language, format..."
              className="w-full rounded-xl border border-[var(--vc-border-subtle)] bg-[var(--vc-bg)] py-2.5 pr-4 pl-10 text-sm text-[var(--vc-ivory)] placeholder:text-[var(--vc-text-muted)] focus:border-[var(--vc-champagne)] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2">
              <SlidersHorizontal
                className="h-4 w-4 text-[var(--vc-champagne)]"
                aria-hidden="true"
              />
              <label htmlFor="language-filter" className="sr-only">
                Filter by language
              </label>
              <select
                id="language-filter"
                value={languageFilter}
                onChange={(event) => {
                  markInteracted();
                  setLanguageFilter(event.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-[var(--vc-border-subtle)] bg-[var(--vc-bg)] px-3 py-2 text-xs text-[var(--vc-ivory)] focus:border-[var(--vc-champagne)] focus:outline-none"
              >
                {availableLanguages.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang === "all" ? "All Languages" : lang}
                  </option>
                ))}
              </select>
            </div>

            <label htmlFor="genre-filter" className="sr-only">
              Filter by genre
            </label>
            <select
              id="genre-filter"
              value={genreFilter}
              onChange={(event) => {
                markInteracted();
                setGenreFilter(event.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-[var(--vc-border-subtle)] bg-[var(--vc-bg)] px-3 py-2 text-xs text-[var(--vc-ivory)] focus:border-[var(--vc-champagne)] focus:outline-none"
            >
              <option value="all">All Genres</option>
              {availableGenres.map((genre) => (
                <option key={genre.id} value={genre.slug}>
                  {genre.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                markInteracted();
                setCityFilterEnabled((prev) => !prev);
                setPage(1);
              }}
              aria-pressed={cityFilterEnabled}
              className={`rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--vc-focus-ring)] ${
                cityFilterEnabled
                  ? "border-[var(--vc-champagne)] bg-[var(--vc-surface-elevated)] text-[var(--vc-champagne)]"
                  : "border-[var(--vc-border-subtle)] bg-[var(--vc-bg)] text-[var(--vc-text-secondary)] hover:border-[var(--vc-border-strong)]"
              }`}
            >
              In <span suppressHydrationWarning>{activeCity.name}</span> Only
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--vc-border-subtle)] px-3 py-2 text-xs text-[var(--vc-text-secondary)] transition-colors hover:border-[var(--vc-border-strong)] hover:text-[var(--vc-ivory)]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Loading / Error / Empty / Results */}
        {isLoading ? (
          <div
            aria-busy="true"
            aria-label="Loading movies"
            className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4"
          >
            <MovieCardSkeleton />
            <MovieCardSkeleton />
            <MovieCardSkeleton />
            <MovieCardSkeleton />
          </div>
        ) : errorMessage ? (
          <div className="mt-8 space-y-4">
            <DiscoveryErrorState
              title="Unable to load movie catalogue"
              message={errorMessage}
              onRetry={handleRetryApi}
            />
            <button
              type="button"
              onClick={() => {
                setErrorMessage(null);
                setConnectionMode("fixture-fallback");
              }}
              className="font-mono text-xs uppercase tracking-wider text-[var(--vc-champagne)] hover:underline"
            >
              Continue in offline sample fixture mode
            </button>
          </div>
        ) : activeData.items.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-[var(--vc-border-subtle)] bg-[var(--vc-surface)] p-10 text-center">
            <p
              className="text-2xl font-semibold text-[var(--vc-ivory)]"
              style={{ fontFamily: "var(--font-display)" }}
            >
              No matching sample films found
            </p>
            <p className="mt-2 text-sm text-[var(--vc-text-secondary)]">
              Try broadening your search terms or clearing the city/genre filters.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 inline-flex items-center gap-2 rounded-full border border-[var(--vc-champagne)] px-5 py-2 text-xs font-semibold uppercase tracking-wider text-[var(--vc-champagne)] transition-colors hover:bg-[var(--vc-surface-elevated)]"
            >
              Clear All Filters
            </button>
          </div>
        ) : (
          <>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {activeData.items.map((movie) => (
                <MovieCard key={movie.id} movie={movie} />
              ))}
            </div>

            {activeData.pagination.total_pages > 1 && (
              <nav
                aria-label="Movie pagination"
                className="mt-8 flex items-center justify-between border-t border-[var(--vc-border-subtle)] pt-6"
              >
                <p className="font-mono text-xs text-[var(--vc-text-muted)] tabular-nums">
                  Page {activeData.pagination.page} of{" "}
                  {activeData.pagination.total_pages} ·{" "}
                  {activeData.pagination.total_items} titles
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!activeData.pagination.has_previous}
                    onClick={() => {
                      markInteracted();
                      setPage((current) => Math.max(1, current - 1));
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--vc-border-subtle)] bg-[var(--vc-surface)] px-3.5 py-2 text-xs font-medium text-[var(--vc-ivory)] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Previous</span>
                  </button>
                  <button
                    type="button"
                    disabled={!activeData.pagination.has_next}
                    onClick={() => {
                      markInteracted();
                      setPage((current) => current + 1);
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--vc-border-strong)] bg-[var(--vc-surface)] px-3.5 py-2 text-xs font-medium text-[var(--vc-champagne)] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </nav>
            )}
          </>
        )}

        {activeData.attribution.required && (
          <div className="mt-8">
            <MovieAttributionBanner
              attribution={activeData.attribution}
              connectionMode={connectionMode}
            />
          </div>
        )}
      </section>

      {/* Coming Soon */}
      <section
        id="coming-soon"
        aria-labelledby="coming-soon-heading"
        className="border-t border-[var(--vc-border-subtle)] bg-[var(--vc-surface)]/45"
      >
        <div className="mx-auto max-w-[var(--vc-container-max)] px-4 py-16 sm:px-8 lg:px-12">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.24em] text-[var(--vc-champagne)]">
                Upcoming Programming ·{" "}
                {initialComingSoon.data_source === "tmdb"
                  ? "TMDB Catalogue"
                  : "Sample Fixtures"}
              </p>
              <h2
                id="coming-soon-heading"
                className="mt-2 text-3xl font-semibold tracking-tight text-[var(--vc-ivory)] sm:text-4xl"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Coming Soon
              </h2>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-[var(--vc-text-muted)]">
              Showtimes and notifications activate once venue schedules and user
              accounts are connected in Phases 3 and 6.
            </p>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {initialComingSoon.items.map((movie) => (
              <MovieCard key={movie.id} movie={movie} />
            ))}
          </div>
        </div>
      </section>
    </ErrorBoundary>
  );
}
