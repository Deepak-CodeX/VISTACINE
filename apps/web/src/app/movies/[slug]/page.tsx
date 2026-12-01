import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, Film, Info, MapPin } from "lucide-react";
import {
  fixtureCatalogRepository,
  SAMPLE_CITIES,
  SAMPLE_MOVIES,
} from "@/lib/catalog/fixtures";

export function generateStaticParams() {
  return SAMPLE_MOVIES.map((movie) => ({ slug: movie.slug }));
}

export default async function MovieDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const movie = fixtureCatalogRepository.getMovieBySlug(slug);

  if (!movie) {
    notFound();
  }

  const cityNames = SAMPLE_CITIES.filter((c) => movie.cities.includes(c.slug)).map(
    (c) => c.name
  );

  return (
    <main className="mx-auto flex w-full max-w-[var(--vc-container-max)] flex-1 flex-col px-4 py-10 sm:px-8 lg:px-12">
      <Link
        href="/#now-showing"
        className="inline-flex w-fit items-center gap-2 text-xs font-medium uppercase tracking-wider text-[var(--vc-champagne)] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Back to Movie Discovery</span>
      </Link>

      <div className="mt-8 grid gap-10 lg:grid-cols-[340px_1fr]">
        <div className="relative aspect-[2/3] w-full overflow-hidden rounded-2xl border border-[var(--vc-border-strong)] bg-[var(--vc-surface)]">
          <Image
            src={movie.posterUrl}
            alt={`${movie.title} illustrative poster`}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 340px"
            className="object-cover"
          />
        </div>

        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-full border border-[var(--vc-border-strong)] bg-[var(--vc-surface)] px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-[var(--vc-champagne)]">
              {movie.releaseLabel}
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
            <p className="mt-2 text-lg text-[var(--vc-champagne)]">
              {movie.tagline}
            </p>
          </div>

          <p className="max-w-2xl text-base leading-relaxed text-[var(--vc-text-secondary)]">
            {movie.synopsis}
          </p>

          <dl className="grid gap-4 rounded-2xl border border-[var(--vc-border-subtle)] bg-[var(--vc-surface)] p-5 sm:grid-cols-3">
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
                {movie.genres.join(", ")}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--vc-text-muted)]">
                Runtime
              </dt>
              <dd className="mt-1 inline-flex items-center gap-1.5 font-mono text-sm text-[var(--vc-ivory)] tabular-nums">
                <Clock className="h-3.5 w-3.5 text-[var(--vc-champagne)]" aria-hidden="true" />
                {movie.runtimeMinutes !== null
                  ? `${movie.runtimeMinutes} minutes`
                  : "Pending final certification"}
              </dd>
            </div>
          </dl>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-[var(--vc-border-subtle)] bg-[var(--vc-surface)] p-4">
              <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[var(--vc-champagne)]">
                <Film className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sample Formats</span>
              </p>
              <p className="mt-2 text-sm text-[var(--vc-text-secondary)]">
                {movie.formats.join(" · ")}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--vc-border-subtle)] bg-[var(--vc-surface)] p-4">
              <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[var(--vc-champagne)]">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sample Cities</span>
              </p>
              <p className="mt-2 text-sm text-[var(--vc-text-secondary)]">
                {cityNames.join(" · ")}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-2xl border border-[var(--vc-border-strong)] bg-[var(--vc-surface)] p-5">
            <Info
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--vc-champagne)]"
              aria-hidden="true"
            />
            <div className="space-y-1.5">
              <p className="text-sm font-medium text-[var(--vc-ivory)]">
                Phase 1 Sample Record — Live Showtimes Deferred
              </p>
              <p className="text-xs leading-relaxed text-[var(--vc-text-secondary)]">
                This film record is an illustrative development fixture. Live
                theatre schedules (Phase 3), transactional seat holds (Phase 5),
                and payment checkout (Phase 6) are intentionally not active in
                Phase 1.
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
