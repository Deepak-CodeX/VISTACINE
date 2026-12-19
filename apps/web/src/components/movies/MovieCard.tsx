import Image from "next/image";
import Link from "next/link";
import type { MovieSummary } from "@vistacine/contracts";
import { ArrowUpRight, Clock, Film } from "lucide-react";

interface MovieCardProps {
  movie: MovieSummary;
}

export function MovieCard({ movie }: MovieCardProps) {
  const genreLabels = movie.genres.map((genre) => genre.name).join(" · ");
  const sourceBadge = movie.is_sample_fixture
    ? "Sample Fixture"
    : movie.data_source === "tmdb"
      ? "TMDB"
      : "Catalogue";

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--vc-border-subtle)] bg-[var(--vc-surface)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--vc-border-strong)] hover:shadow-[var(--vc-shadow-champagne)]">
      <Link
        href={`/movies/${movie.slug}`}
        className="relative block aspect-[2/3] w-full overflow-hidden bg-[var(--vc-bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--vc-focus-ring)]"
        aria-label={`View details for ${movie.title}`}
      >
        <Image
          src={movie.poster_url}
          alt={`${movie.title} poster artwork`}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[var(--vc-obsidian)] via-transparent to-transparent opacity-85"
        />
        <div className="absolute top-3 right-3 left-3 flex items-center justify-between gap-2">
          <span className="rounded-full border border-[var(--vc-border-strong)] bg-[var(--vc-bg)]/85 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-[var(--vc-champagne)]">
            {sourceBadge}
          </span>
          {movie.certification && (
            <span className="rounded border border-[var(--vc-border-subtle)] bg-[var(--vc-bg)]/85 px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--vc-ivory)]">
              {movie.certification}
            </span>
          )}
        </div>
        <div className="absolute right-4 bottom-4 left-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--vc-champagne)]">
            {movie.language}
          </p>
          <h3
            className="mt-1 text-2xl font-semibold leading-tight text-[var(--vc-ivory)]"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {movie.title}
          </h3>
        </div>
      </Link>

      <div className="flex flex-1 flex-col justify-between gap-4 p-5">
        <div className="space-y-2.5">
          {movie.tagline && (
            <p className="text-sm leading-relaxed text-[var(--vc-text-secondary)]">
              {movie.tagline}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--vc-text-muted)]">
            <span>{genreLabels || movie.release_label}</span>
            {movie.runtime_minutes != null && (
              <>
                <span aria-hidden="true">•</span>
                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                  <Clock
                    className="h-3 w-3 text-[var(--vc-champagne)]"
                    aria-hidden="true"
                  />
                  {movie.runtime_minutes} min
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[var(--vc-border-subtle)] pt-3.5">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--vc-text-muted)]">
            <Film
              className="h-3.5 w-3.5 text-[var(--vc-champagne)]"
              aria-hidden="true"
            />
            {movie.formats[0] ?? movie.release_label}
          </span>
          <Link
            href={`/movies/${movie.slug}`}
            className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-[var(--vc-champagne)] transition-colors hover:text-[var(--vc-accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--vc-focus-ring)] rounded"
          >
            <span>Film details</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function MovieCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col overflow-hidden rounded-2xl border border-[var(--vc-border-subtle)] bg-[var(--vc-surface)]"
    >
      <div className="aspect-[2/3] w-full animate-pulse bg-[var(--vc-surface-elevated)]" />
      <div className="space-y-3 p-5">
        <div className="h-4 w-3/4 rounded bg-[var(--vc-surface-elevated)]" />
        <div className="h-3 w-1/2 rounded bg-[var(--vc-surface-elevated)]" />
      </div>
    </div>
  );
}
