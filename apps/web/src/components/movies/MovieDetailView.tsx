import Image from "next/image";
import Link from "next/link";
import type { MovieDetail } from "@vistacine/contracts";
import {
  ArrowLeft,
  Calendar,
  Clapperboard,
  Clock,
  ExternalLink,
  Film,
  MapPin,
  Users,
} from "lucide-react";
import { SAMPLE_CITIES } from "@/lib/catalog/fixtures";
import type { CatalogConnectionMode } from "@/lib/catalog/movies-service";
import { MovieAttributionBanner } from "./MovieAttributionBanner";

interface MovieDetailViewProps {
  movie: MovieDetail;
  connectionMode: CatalogConnectionMode;
}

function isSafeHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function MovieDetailView({
  movie,
  connectionMode,
}: MovieDetailViewProps) {
  const cityNames = SAMPLE_CITIES.filter((c) => movie.cities.includes(c.slug)).map(
    (c) => c.name
  );
  const trailers = movie.media.filter(
    (item) =>
      (item.kind === "trailer" || item.kind === "teaser") &&
      isSafeHttpsUrl(item.url)
  );

  return (
    <main className="mx-auto flex w-full max-w-[var(--vc-container-max)] flex-1 flex-col px-4 py-10 sm:px-8 lg:px-12">
      <Link
        href="/movies"
        className="inline-flex w-fit items-center gap-2 text-xs font-medium uppercase tracking-wider text-[var(--vc-champagne)] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Back to Movie Discovery</span>
      </Link>

      {movie.backdrop_url && (
        <div className="relative mt-6 aspect-[16/6] w-full overflow-hidden rounded-2xl border border-[var(--vc-border-subtle)] bg-[var(--vc-surface)]">
          <Image
            src={movie.backdrop_url}
            alt={`${movie.title} backdrop scene`}
            fill
            sizes="100vw"
            className="object-cover opacity-75"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[var(--vc-bg)] via-transparent to-transparent"
          />
        </div>
      )}

      <div className="mt-8 grid gap-10 lg:grid-cols-[320px_1fr]">
        <div className="relative aspect-[2/3] w-full overflow-hidden rounded-2xl border border-[var(--vc-border-strong)] bg-[var(--vc-surface)]">
          <Image
            src={movie.poster_url}
            alt={`${movie.title} poster`}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 320px"
            className="object-cover"
          />
        </div>

        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-full border border-[var(--vc-border-strong)] bg-[var(--vc-surface)] px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-[var(--vc-champagne)]">
              {movie.release_label}
            </span>
            {movie.certification && (
              <span className="rounded border border-[var(--vc-border-subtle)] bg-[var(--vc-surface)] px-2.5 py-1 font-mono text-xs text-[var(--vc-ivory)]">
                Cert: {movie.certification}
              </span>
            )}
          </div>

          <div>
            <h1
              className="text-4xl font-semibold tracking-tight text-[var(--vc-ivory)] sm:text-5xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {movie.title}
            </h1>
            {movie.original_title && movie.original_title !== movie.title && (
              <p className="mt-1 font-mono text-xs text-[var(--vc-text-muted)]">
                Original title: {movie.original_title}
              </p>
            )}
            {movie.tagline && (
              <p className="mt-2 text-lg text-[var(--vc-champagne)]">
                {movie.tagline}
              </p>
            )}
          </div>

          <p className="max-w-2xl text-base leading-relaxed text-[var(--vc-text-secondary)]">
            {movie.synopsis}
          </p>

          <dl className="grid gap-4 rounded-2xl border border-[var(--vc-border-subtle)] bg-[var(--vc-surface)] p-5 sm:grid-cols-4">
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--vc-text-muted)]">
                Language
              </dt>
              <dd className="mt-1 text-sm font-medium text-[var(--vc-ivory)]">
                {movie.language}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--vc-text-muted)]">
                Genres
              </dt>
              <dd className="mt-1 text-sm font-medium text-[var(--vc-ivory)]">
                {movie.genres.map((g) => g.name).join(", ") || "General"}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--vc-text-muted)]">
                Runtime
              </dt>
              <dd className="mt-1 inline-flex items-center gap-1.5 font-mono text-sm text-[var(--vc-ivory)] tabular-nums">
                <Clock
                  className="h-3.5 w-3.5 text-[var(--vc-champagne)]"
                  aria-hidden="true"
                />
                {movie.runtime_minutes != null
                  ? `${movie.runtime_minutes} minutes`
                  : "Pending certification"}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--vc-text-muted)]">
                Release Date
              </dt>
              <dd className="mt-1 inline-flex items-center gap-1.5 font-mono text-sm text-[var(--vc-ivory)] tabular-nums">
                <Calendar
                  className="h-3.5 w-3.5 text-[var(--vc-champagne)]"
                  aria-hidden="true"
                />
                {movie.release_date ?? "Scheduled"}
              </dd>
            </div>
          </dl>

          {(movie.formats.length > 0 || cityNames.length > 0) && (
            <div className="grid gap-4 sm:grid-cols-2">
              {movie.formats.length > 0 && (
                <div className="rounded-xl border border-[var(--vc-border-subtle)] bg-[var(--vc-surface)] p-4">
                  <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[var(--vc-champagne)]">
                    <Film className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Formats</span>
                  </p>
                  <p className="mt-2 text-sm text-[var(--vc-text-secondary)]">
                    {movie.formats.join(" · ")}
                  </p>
                </div>
              )}
              {cityNames.length > 0 && (
                <div className="rounded-xl border border-[var(--vc-border-subtle)] bg-[var(--vc-surface)] p-4">
                  <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[var(--vc-champagne)]">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sample Cities</span>
                  </p>
                  <p className="mt-2 text-sm text-[var(--vc-text-secondary)]">
                    {cityNames.join(" · ")}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Cast & Crew */}
          {(movie.cast.length > 0 || movie.crew.length > 0) && (
            <section
              aria-labelledby="cast-crew-heading"
              className="space-y-4 rounded-2xl border border-[var(--vc-border-subtle)] bg-[var(--vc-surface)] p-5"
            >
              <div className="flex items-center gap-2 text-[var(--vc-champagne)]">
                <Users className="h-4 w-4" aria-hidden="true" />
                <h2
                  id="cast-crew-heading"
                  className="font-mono text-xs uppercase tracking-wider"
                >
                  Cast &amp; Crew
                </h2>
              </div>

              {movie.cast.length > 0 && (
                <div>
                  <h3 className="font-mono text-[10px] uppercase tracking-wider text-[var(--vc-text-muted)]">
                    Cast
                  </h3>
                  <ul className="mt-2 grid gap-2.5 sm:grid-cols-2">
                    {movie.cast.map((person) => (
                      <li
                        key={`${person.id}-${person.character_name ?? ""}`}
                        className="rounded-xl border border-[var(--vc-border-subtle)] bg-[var(--vc-bg)] px-3.5 py-2.5"
                      >
                        <p className="text-sm font-medium text-[var(--vc-ivory)]">
                          {person.name}
                        </p>
                        {person.character_name && (
                          <p className="text-xs text-[var(--vc-text-muted)]">
                            as {person.character_name}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {movie.crew.length > 0 && (
                <div>
                  <h3 className="font-mono text-[10px] uppercase tracking-wider text-[var(--vc-text-muted)]">
                    Crew
                  </h3>
                  <ul className="mt-2 grid gap-2.5 sm:grid-cols-2">
                    {movie.crew.map((person) => (
                      <li
                        key={`${person.id}-${person.job ?? ""}`}
                        className="rounded-xl border border-[var(--vc-border-subtle)] bg-[var(--vc-bg)] px-3.5 py-2.5"
                      >
                        <p className="text-sm font-medium text-[var(--vc-ivory)]">
                          {person.name}
                        </p>
                        <p className="text-xs text-[var(--vc-text-muted)]">
                          {[person.job, person.department]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          {/* Media & Trailers */}
          {trailers.length > 0 && (
            <section
              aria-labelledby="media-heading"
              className="space-y-3 rounded-2xl border border-[var(--vc-border-subtle)] bg-[var(--vc-surface)] p-5"
            >
              <div className="flex items-center gap-2 text-[var(--vc-champagne)]">
                <Clapperboard className="h-4 w-4" aria-hidden="true" />
                <h2
                  id="media-heading"
                  className="font-mono text-xs uppercase tracking-wider"
                >
                  Trailers &amp; Clips
                </h2>
              </div>
              <ul className="space-y-2">
                {trailers.map((media) => (
                  <li key={media.id}>
                    <a
                      href={media.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-sm text-[var(--vc-champagne)] hover:underline"
                    >
                      <span>{media.title ?? "Watch Video"}</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <MovieAttributionBanner
            attribution={movie.attribution}
            connectionMode={connectionMode}
          />
        </div>
      </div>
    </main>
  );
}
