"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ApiClientError } from "@vistacine/api-client";
import type { MovieSummary } from "@vistacine/contracts";
import { ArrowUpRight, Loader2, Search, X } from "lucide-react";
import { filterMovies, SAMPLE_MOVIES } from "@/lib/catalog/fixtures";
import { queryMoviesFromApi } from "@/lib/catalog/movies-service";

interface SearchOverlayProps {
  open: boolean;
  onClose: () => void;
}

export function SearchOverlay({ open, onClose }: SearchOverlayProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<readonly MovieSummary[]>(() =>
    SAMPLE_MOVIES.slice(0, 6)
  );
  const [isSearching, setIsSearching] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 10);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  const handleQueryChange = (nextValue: string) => {
    setQuery(nextValue);
    setErrorMessage(null);
    if (!nextValue.trim()) {
      setResults(SAMPLE_MOVIES.slice(0, 6));
      setIsSearching(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (!trimmed) return;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      setErrorMessage(null);
      try {
        const res = await queryMoviesFromApi(
          { query: trimmed, page: 1, pageSize: 6 },
          controller.signal
        );
        if (!controller.signal.aborted) {
          setResults(res.items);
          setIsSearching(false);
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        if (error instanceof ApiClientError) {
          setErrorMessage(error.message);
          setResults([]);
        } else {
          setResults(filterMovies(SAMPLE_MOVIES, { query: trimmed }).slice(0, 6));
        }
        setIsSearching(false);
      }
    }, 160);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/80 px-4 pt-16 backdrop-blur-xs sm:pt-24"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="search-overlay-title"
        className="w-full max-w-2xl rounded-2xl border border-[var(--vc-border-strong)] bg-[var(--vc-surface)] p-5 shadow-[var(--vc-shadow-overlay)] sm:p-6"
      >
        <div className="flex items-center justify-between gap-3 border-b border-[var(--vc-border-subtle)] pb-4">
          <div className="flex flex-1 items-center gap-3">
            {isSearching ? (
              <Loader2
                className="h-5 w-5 shrink-0 animate-spin text-[var(--vc-champagne)]"
                aria-hidden="true"
              />
            ) : (
              <Search
                className="h-5 w-5 shrink-0 text-[var(--vc-champagne)]"
                aria-hidden="true"
              />
            )}
            <label htmlFor="global-movie-search" className="sr-only">
              Search sample films by title, language, genre, or format
            </label>
            <input
              ref={inputRef}
              id="global-movie-search"
              type="search"
              value={query}
              onChange={(event) => handleQueryChange(event.target.value)}
              placeholder="Search films, languages, genres, or formats..."
              className="w-full bg-transparent text-base text-[var(--vc-ivory)] placeholder:text-[var(--vc-text-muted)] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="rounded-full border border-[var(--vc-border-subtle)] p-2 text-[var(--vc-text-secondary)] transition-colors hover:border-[var(--vc-border-strong)] hover:text-[var(--vc-ivory)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--vc-focus-ring)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 flex items-center justify-between">
          <h2
            id="search-overlay-title"
            className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--vc-text-muted)]"
          >
            {query.trim()
              ? `Matching Releases (${results.length})`
              : "Featured Sample Fixtures"}
          </h2>
          <Link
            href="/movies"
            onClick={onClose}
            className="font-mono text-[11px] uppercase tracking-wider text-[var(--vc-champagne)] hover:underline"
          >
            Full movie catalogue
          </Link>
        </div>

        {errorMessage ? (
          <div className="mt-4 rounded-xl border border-[var(--vc-border-strong)] bg-[var(--vc-bg)] p-6 text-center">
            <p className="text-sm text-[var(--vc-ivory)]">{errorMessage}</p>
            <button
              type="button"
              onClick={() => handleQueryChange("")}
              className="mt-3 font-mono text-xs uppercase tracking-wider text-[var(--vc-champagne)] hover:underline"
            >
              Reset search
            </button>
          </div>
        ) : results.length === 0 ? (
          <div className="mt-4 rounded-xl border border-[var(--vc-border-subtle)] bg-[var(--vc-bg)] p-6 text-center">
            <p className="text-sm text-[var(--vc-ivory)]">
              No films match &ldquo;{query}&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => handleQueryChange("")}
              className="mt-3 font-mono text-xs uppercase tracking-wider text-[var(--vc-champagne)] hover:underline"
            >
              Clear search
            </button>
          </div>
        ) : (
          <ul className="mt-3 divide-y divide-[var(--vc-border-subtle)]">
            {results.map((movie) => (
              <li key={movie.id}>
                <Link
                  href={`/movies/${movie.slug}`}
                  onClick={onClose}
                  className="group flex items-center justify-between gap-4 rounded-lg px-2 py-3 transition-colors hover:bg-[var(--vc-surface-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--vc-focus-ring)]"
                >
                  <div>
                    <p className="text-sm font-medium text-[var(--vc-ivory)] group-hover:text-[var(--vc-champagne)]">
                      {movie.title}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-[var(--vc-text-muted)]">
                      {movie.language} ·{" "}
                      {movie.genres.map((g) => g.name).join(" / ")} ·{" "}
                      {movie.status === "now_showing"
                        ? "Now Showing"
                        : "Coming Soon"}
                    </p>
                  </div>
                  <ArrowUpRight
                    className="h-4 w-4 shrink-0 text-[var(--vc-champagne)] opacity-75 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
