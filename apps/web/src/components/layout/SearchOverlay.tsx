"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Search, X } from "lucide-react";
import { filterMovies, SAMPLE_MOVIES } from "@/lib/catalog/fixtures";

interface SearchOverlayProps {
  open: boolean;
  onClose: () => void;
}

export function SearchOverlay({ open, onClose }: SearchOverlayProps) {
  const [query, setQuery] = useState("");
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

  const results = useMemo(() => {
    return filterMovies(SAMPLE_MOVIES, { query }).slice(0, 6);
  }, [query]);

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
            <Search
              className="h-5 w-5 shrink-0 text-[var(--vc-champagne)]"
              aria-hidden="true"
            />
            <label htmlFor="global-movie-search" className="sr-only">
              Search sample films by title, language, genre, or format
            </label>
            <input
              ref={inputRef}
              id="global-movie-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search sample films, languages, genres, or formats..."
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
              ? `Matching Sample Fixtures (${results.length})`
              : "Featured Sample Fixtures"}
          </h2>
          <Link
            href="/#now-showing"
            onClick={onClose}
            className="font-mono text-[11px] uppercase tracking-wider text-[var(--vc-champagne)] hover:underline"
          >
            Full discovery grid
          </Link>
        </div>

        {results.length === 0 ? (
          <div className="mt-4 rounded-xl border border-[var(--vc-border-subtle)] bg-[var(--vc-bg)] p-6 text-center">
            <p className="text-sm text-[var(--vc-ivory)]">
              No sample films match &ldquo;{query}&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => setQuery("")}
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
                      {movie.language} · {movie.genres.join(" / ")} ·{" "}
                      {movie.status === "now_showing"
                        ? "Now Showing (Sample)"
                        : "Coming Soon (Sample)"}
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
