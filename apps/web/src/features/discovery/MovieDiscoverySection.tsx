"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { RotateCcw, Search, SlidersHorizontal, Sparkles } from "lucide-react";
import { MovieCard, MovieCardSkeleton } from "@/components/movies/MovieCard";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { useCityPreference } from "@/hooks/use-city-preference";
import { filterMovies } from "@/lib/catalog/fixtures";
import type { MovieRecord } from "@/lib/catalog/types";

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
  nowShowing: readonly MovieRecord[];
  comingSoon: readonly MovieRecord[];
}

export function MovieDiscoverySection({
  nowShowing,
  comingSoon,
}: MovieDiscoverySectionProps) {
  const { activeCity, citySlug } = useCityPreference();
  const [query, setQuery] = useState("");
  const [languageFilter, setLanguageFilter] = useState("all");
  const [genreFilter, setGenreFilter] = useState("all");
  const [cityFilterEnabled, setCityFilterEnabled] = useState(false);
  const [showPanorama, setShowPanorama] = useState(false);

  const availableLanguages = useMemo(() => {
    const tokens = new Set<string>();
    for (const movie of nowShowing) {
      for (const part of movie.language.split("/")) {
        tokens.add(part.trim());
      }
    }
    return ["all", ...Array.from(tokens)];
  }, [nowShowing]);

  const availableGenres = useMemo(() => {
    const tokens = new Set<string>();
    for (const movie of nowShowing) {
      for (const genre of movie.genres) {
        tokens.add(genre);
      }
    }
    return ["all", ...Array.from(tokens)];
  }, [nowShowing]);

  const filteredNowShowing = useMemo(() => {
    return filterMovies(nowShowing, {
      query,
      language: languageFilter,
      genre: genreFilter,
      citySlug: cityFilterEnabled ? citySlug : undefined,
      status: "now_showing",
    });
  }, [nowShowing, query, languageFilter, genreFilter, cityFilterEnabled, citySlug]);

  const hasActiveFilters =
    query.trim() !== "" ||
    languageFilter !== "all" ||
    genreFilter !== "all" ||
    cityFilterEnabled;

  const resetFilters = () => {
    setQuery("");
    setLanguageFilter("all");
    setGenreFilter("all");
    setCityFilterEnabled(false);
  };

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
              Curated Slate · Development Fixtures
            </p>
            <h2
              id="now-showing-heading"
              className="mt-2 text-3xl font-semibold tracking-tight text-[var(--vc-ivory)] sm:text-4xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Now Showing
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--vc-text-secondary)]">
              Filter illustrative sample releases by title, language, genre, or
              active sample city ({activeCity.name}).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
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
            <LazyFeaturedPanorama movies={nowShowing} />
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
              onChange={(event) => setQuery(event.target.value)}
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
                onChange={(event) => setLanguageFilter(event.target.value)}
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
              onChange={(event) => setGenreFilter(event.target.value)}
              className="rounded-xl border border-[var(--vc-border-subtle)] bg-[var(--vc-bg)] px-3 py-2 text-xs text-[var(--vc-ivory)] focus:border-[var(--vc-champagne)] focus:outline-none"
            >
              {availableGenres.map((genre) => (
                <option key={genre} value={genre}>
                  {genre === "all" ? "All Genres" : genre}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCityFilterEnabled((prev) => !prev)}
              aria-pressed={cityFilterEnabled}
              className={`rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--vc-focus-ring)] ${
                cityFilterEnabled
                  ? "border-[var(--vc-champagne)] bg-[var(--vc-surface-elevated)] text-[var(--vc-champagne)]"
                  : "border-[var(--vc-border-subtle)] bg-[var(--vc-bg)] text-[var(--vc-text-secondary)] hover:border-[var(--vc-border-strong)]"
              }`}
            >
              In {activeCity.name} Only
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

        {/* Results Grid or Empty State */}
        {filteredNowShowing.length === 0 ? (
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
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {filteredNowShowing.map((movie) => (
              <MovieCard key={movie.id} movie={movie} />
            ))}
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
                Upcoming Programming · Sample Fixtures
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
              Release dates and notifications activate once authorized
              distributor feeds and user accounts are connected in Phases 2 and 6.
            </p>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {comingSoon.map((movie) => (
              <MovieCard key={movie.id} movie={movie} />
            ))}
          </div>
        </div>
      </section>
    </ErrorBoundary>
  );
}
