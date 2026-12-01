import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PremiumCinemasSection } from "@/features/cinemas/PremiumCinemasSection";
import { fixtureCatalogRepository } from "@/lib/catalog/fixtures";

export default function CinemasPage() {
  const cinemas = fixtureCatalogRepository.listCinemas();

  return (
    <main className="flex flex-1 flex-col">
      <div className="mx-auto w-full max-w-[var(--vc-container-max)] px-4 pt-10 sm:px-8 lg:px-12">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[var(--vc-champagne)] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Home</span>
        </Link>
        <div className="mt-6 max-w-2xl space-y-3">
          <h1
            className="text-4xl font-semibold text-[var(--vc-ivory)] sm:text-5xl"
            style={{ fontFamily: "var(--font-display)" }}
          >
            VISTACINÉ Theatre Directory
          </h1>
          <p className="text-sm leading-relaxed text-[var(--vc-text-secondary)]">
            Browse sample flagship venues across development cities. Live
            auditorium schedules and operator-managed venue feeds arrive in
            Phase 3.
          </p>
        </div>
      </div>

      <PremiumCinemasSection cinemas={cinemas} />

      <section
        aria-label="Detailed accessibility directory"
        className="mx-auto w-full max-w-[var(--vc-container-max)] px-4 pb-16 sm:px-8 lg:px-12"
      >
        <h2
          className="text-2xl font-semibold text-[var(--vc-ivory)]"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Venue Accessibility &amp; Auditorium Notes
        </h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {cinemas.map((venue) => (
            <article
              key={venue.id}
              id={venue.slug}
              className="rounded-2xl border border-[var(--vc-border-subtle)] bg-[var(--vc-surface)] p-5"
            >
              <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--vc-champagne)]">
                {venue.cityName} · {venue.district}
              </p>
              <h3 className="mt-1 text-lg font-semibold text-[var(--vc-ivory)]">
                {venue.name}
              </h3>
              <p className="mt-1 text-xs text-[var(--vc-text-muted)]">
                {venue.addressSample}
              </p>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-[var(--vc-text-secondary)]">
                {venue.accessibilityNotes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
