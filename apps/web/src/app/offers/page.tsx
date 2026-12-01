import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";
import { fixtureCatalogRepository } from "@/lib/catalog/fixtures";

export default function OffersPage() {
  const offers = fixtureCatalogRepository.listOffers();

  return (
    <main className="mx-auto flex w-full max-w-[var(--vc-container-max)] flex-1 flex-col px-4 py-10 sm:px-8 lg:px-12">
      <Link
        href="/"
        className="inline-flex w-fit items-center gap-2 text-xs font-medium uppercase tracking-wider text-[var(--vc-champagne)] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Back to Home</span>
      </Link>

      <div className="mt-6 max-w-2xl space-y-3">
        <p className="font-mono text-xs uppercase tracking-[0.24em] text-[var(--vc-champagne)]">
          Illustrative Preview · Phase 5/6 Roadmap
        </p>
        <h1
          className="text-4xl font-semibold text-[var(--vc-ivory)] sm:text-5xl"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Privileges &amp; Experiences
        </h1>
        <p className="text-sm leading-relaxed text-[var(--vc-text-secondary)]">
          Planned membership benefits, matinée programming, and dining pairings.
          Promotional redemption activates alongside verified checkout in Phase
          6.
        </p>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {offers.map((offer) => (
          <article
            key={offer.id}
            className="flex flex-col justify-between gap-5 rounded-2xl border border-[var(--vc-border-subtle)] bg-[var(--vc-surface)] p-6"
          >
            <div className="space-y-3">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[var(--vc-champagne)]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {offer.category}
              </span>
              <h2
                className="text-2xl font-semibold text-[var(--vc-ivory)]"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {offer.title}
              </h2>
              <p className="text-sm leading-relaxed text-[var(--vc-text-secondary)]">
                {offer.summary}
              </p>
            </div>
            <p className="border-t border-[var(--vc-border-subtle)] pt-3 font-mono text-[11px] text-[var(--vc-text-muted)]">
              {offer.availabilityNote}
            </p>
          </article>
        ))}
      </div>
    </main>
  );
}
