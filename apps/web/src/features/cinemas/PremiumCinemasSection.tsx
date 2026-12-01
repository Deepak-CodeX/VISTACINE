"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Accessibility, ArrowUpRight, MapPin } from "lucide-react";
import { useCityPreference } from "@/hooks/use-city-preference";
import type { CinemaVenueRecord } from "@/lib/catalog/types";

interface PremiumCinemasSectionProps {
  cinemas: readonly CinemaVenueRecord[];
}

export function PremiumCinemasSection({ cinemas }: PremiumCinemasSectionProps) {
  const { activeCity, citySlug } = useCityPreference();
  const [showAllCities, setShowAllCities] = useState(false);

  const visibleCinemas = useMemo(() => {
    if (showAllCities) return cinemas;
    const matched = cinemas.filter((venue) => venue.citySlug === citySlug);
    return matched.length > 0 ? matched : cinemas;
  }, [cinemas, citySlug, showAllCities]);

  return (
    <section
      id="cinemas"
      aria-labelledby="cinemas-heading"
      className="mx-auto max-w-[var(--vc-container-max)] px-4 py-16 sm:px-8 lg:px-12"
    >
      <div className="flex flex-col gap-5 border-b border-[var(--vc-border-subtle)] pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.24em] text-[var(--vc-champagne)]">
            Architectural Venues · Sample Fixture Directory
          </p>
          <h2
            id="cinemas-heading"
            className="mt-2 text-3xl font-semibold tracking-tight text-[var(--vc-ivory)] sm:text-4xl"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Premium Cinemas in {showAllCities ? "All Cities" : activeCity.name}
          </h2>
          <p className="mt-2 max-w-xl text-sm text-[var(--vc-text-secondary)]">
            Venue cards illustrate flagship architecture and accessibility
            standards using development fixture records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setShowAllCities((prev) => !prev)}
            className="rounded-full border border-[var(--vc-border-subtle)] bg-[var(--vc-surface)] px-4 py-2 text-xs font-medium text-[var(--vc-text-secondary)] transition-colors hover:border-[var(--vc-border-strong)] hover:text-[var(--vc-ivory)]"
          >
            {showAllCities
              ? `Show ${activeCity.name} Only`
              : "View All Sample Cities"}
          </button>

          <Link
            href="/cinemas"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--vc-border-strong)] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[var(--vc-champagne)] transition-colors hover:bg-[var(--vc-surface)]"
          >
            <span>All Venues</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {visibleCinemas.map((venue) => (
          <article
            key={venue.id}
            className="flex flex-col overflow-hidden rounded-2xl border border-[var(--vc-border-subtle)] bg-[var(--vc-surface)] transition-colors hover:border-[var(--vc-border-strong)]"
          >
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-[var(--vc-bg)]">
              <Image
                src={venue.imageUrl}
                alt={`${venue.name} architectural illustration`}
                fill
                sizes="(max-width: 768px) 100vw, 33vw"
                className="object-cover"
              />
              <span className="absolute top-3 left-3 rounded-full border border-[var(--vc-border-strong)] bg-[var(--vc-bg)]/85 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-[var(--vc-champagne)]">
                Sample Venue
              </span>
            </div>

            <div className="flex flex-1 flex-col justify-between gap-4 p-5">
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[var(--vc-champagne)]">
                  <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {venue.district}, {venue.cityName}
                  </span>
                </div>
                <h3
                  className="text-2xl font-semibold text-[var(--vc-ivory)]"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {venue.name}
                </h3>
                <p className="text-sm leading-relaxed text-[var(--vc-text-secondary)]">
                  {venue.signatureFeature}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {venue.formats.map((format) => (
                    <span
                      key={format}
                      className="rounded border border-[var(--vc-border-subtle)] bg-[var(--vc-bg)] px-2 py-0.5 font-mono text-[10px] text-[var(--vc-text-secondary)]"
                    >
                      {format}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[var(--vc-border-subtle)] pt-3.5 text-xs">
                <span className="inline-flex items-center gap-1.5 text-[var(--vc-text-muted)]">
                  <Accessibility
                    className="h-3.5 w-3.5 text-[var(--vc-champagne)]"
                    aria-hidden="true"
                  />
                  <span className="font-mono tabular-nums">
                    {venue.auditoriumCount} Screens · Accessible
                  </span>
                </span>
                <Link
                  href={`/cinemas#${venue.slug}`}
                  className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider text-[var(--vc-champagne)] hover:text-[var(--vc-accent-hover)]"
                >
                  <span>Discover</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
