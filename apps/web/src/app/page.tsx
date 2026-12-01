import Image from "next/image";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Compass, Sparkles } from "lucide-react";
import { PremiumCinemasSection } from "@/features/cinemas/PremiumCinemasSection";
import { MovieDiscoverySection } from "@/features/discovery/MovieDiscoverySection";
import { fixtureCatalogRepository } from "@/lib/catalog/fixtures";

export default function HomePage() {
  const nowShowing = fixtureCatalogRepository.listMovies({
    status: "now_showing",
  });
  const comingSoon = fixtureCatalogRepository.listMovies({
    status: "coming_soon",
  });
  const cinemas = fixtureCatalogRepository.listCinemas();
  const formats = fixtureCatalogRepository.listExperienceFormats();

  return (
    <main className="flex flex-1 flex-col">
      {/* A. Hero Section */}
      <section
        aria-label="VISTACINÉ Showcase"
        className="relative overflow-hidden border-b border-[var(--vc-border-subtle)]"
      >
        <div className="mx-auto grid max-w-[var(--vc-container-max)] items-center gap-10 px-4 py-14 sm:px-8 sm:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:px-12 lg:py-24">
          <div className="min-w-0 space-y-7">
            <div className="inline-flex items-center gap-2.5 rounded-full border border-[var(--vc-border-strong)] bg-[var(--vc-surface)] px-3.5 py-1.5">
              <Sparkles
                className="h-3.5 w-3.5 text-[var(--vc-champagne)]"
                aria-hidden="true"
              />
              <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--vc-champagne)]">
                VISTACINÉ · Cinemas &amp; Entertainment
              </span>
            </div>

            <h1
              className="text-4xl font-semibold leading-[1.04] tracking-tight text-[var(--vc-ivory)] sm:text-6xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Where architecture, acoustic craft, and cinema converge.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[var(--vc-text-secondary)] sm:text-lg">
              Discover curated theatrical releases, explore signature multiplex
              halls, and preview formats engineered with restraint and clarity.
            </p>

            <div className="flex flex-col gap-3.5 pt-2 sm:flex-row sm:items-center">
              <a
                href="#now-showing"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[var(--vc-champagne)] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--vc-obsidian)] transition-colors hover:bg-[var(--vc-accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--vc-focus-ring)]"
              >
                <span>Discover Movies</span>
                <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
              </a>

              <Link
                href="/cinemas"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[var(--vc-border-strong)] bg-[var(--vc-surface)] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--vc-ivory)] transition-colors hover:bg-[var(--vc-surface-elevated)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--vc-focus-ring)]"
              >
                <Compass
                  className="h-4 w-4 text-[var(--vc-champagne)]"
                  aria-hidden="true"
                />
                <span>Explore Cinemas</span>
              </Link>
            </div>

            <p className="font-mono text-[11px] text-[var(--vc-text-muted)]">
              Phase 1 Discovery Foundation · Sample fixture catalogue for
              preview &amp; verification.
            </p>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-[var(--vc-border-strong)] bg-[var(--vc-surface)] shadow-[var(--vc-shadow-overlay)]">
            <div className="relative aspect-[16/9] w-full">
              <Image
                src="/cinemas/hero-stage.svg"
                alt="Illustrative VISTACINÉ auditorium stage and projection light"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 45vw"
                className="object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[var(--vc-obsidian)]/90 via-transparent to-transparent"
              />
              <div className="absolute right-5 bottom-5 left-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--vc-champagne)]">
                    Flagship Auditorium Concept
                  </span>
                  <p
                    className="mt-1 text-xl font-semibold text-[var(--vc-ivory)]"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    Obsidian Acoustics · Champagne Sightlines
                  </p>
                </div>
                <Link
                  href="/#formats"
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--vc-border-strong)] bg-[var(--vc-bg)]/80 px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--vc-champagne)] hover:bg-[var(--vc-surface)]"
                >
                  <span>View Formats</span>
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* B & C. Now Showing + Coming Soon */}
      <MovieDiscoverySection nowShowing={nowShowing} comingSoon={comingSoon} />

      {/* D. Premium Cinemas */}
      <PremiumCinemasSection cinemas={cinemas} />

      {/* E. Formats & Experiences */}
      <section
        id="formats"
        aria-labelledby="formats-heading"
        className="border-t border-[var(--vc-border-subtle)] bg-[var(--vc-surface)]/45"
      >
        <div className="mx-auto max-w-[var(--vc-container-max)] px-4 py-16 sm:px-8 lg:px-12">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-[var(--vc-champagne)]">
              Auditorium Craft · Illustrative Categories
            </p>
            <h2
              id="formats-heading"
              className="mt-2 text-3xl font-semibold tracking-tight text-[var(--vc-ivory)] sm:text-4xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Formats &amp; Experiences
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--vc-text-secondary)]">
              Format tiers illustrate planned presentation environments across
              Standard, Premium, Large Format, and Boutique auditoriums.
            </p>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {formats.map((format, index) => (
              <article
                key={format.id}
                className="flex flex-col justify-between gap-5 rounded-2xl border border-[var(--vc-border-subtle)] bg-[var(--vc-surface)] p-6"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-[var(--vc-champagne)] tabular-nums">
                      0{index + 1}
                    </span>
                    <span className="rounded-full border border-[var(--vc-border-subtle)] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[var(--vc-text-muted)]">
                      {format.tier}
                    </span>
                  </div>
                  <h3
                    className="text-2xl font-semibold text-[var(--vc-ivory)]"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    {format.name}
                  </h3>
                  <p className="text-sm leading-relaxed text-[var(--vc-text-secondary)]">
                    {format.summary}
                  </p>
                </div>

                <p className="border-t border-[var(--vc-border-subtle)] pt-3 font-mono text-[11px] leading-relaxed text-[var(--vc-text-muted)]">
                  {format.technicalNote}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* F. Brand Experience Section */}
      <section
        aria-labelledby="brand-experience-heading"
        className="border-t border-[var(--vc-border-subtle)] bg-[var(--vc-bg)]"
      >
        <div className="mx-auto max-w-[var(--vc-container-max)] px-4 py-16 sm:px-8 lg:px-12">
          <div className="grid gap-10 rounded-2xl border border-[var(--vc-border-strong)] bg-gradient-to-br from-[var(--vc-surface)] via-[var(--vc-bg)] to-[var(--vc-deep-burgundy)]/25 p-8 sm:p-12 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
            <div className="space-y-5">
              <p className="font-mono text-xs uppercase tracking-[0.26em] text-[var(--vc-champagne)]">
                The VISTACINÉ Standard
              </p>
              <h2
                id="brand-experience-heading"
                className="text-3xl font-semibold leading-tight text-[var(--vc-ivory)] sm:text-5xl"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Designed like a grand foyer, engineered like a ledger.
              </h2>
              <p className="max-w-2xl text-base leading-relaxed text-[var(--vc-text-secondary)]">
                VISTACINÉ pairs unhurried editorial clarity with strict
                transactional discipline—ensuring every future seat hold,
                spatial preview, and digital ticket respects your time and
                attention.
              </p>
            </div>

            <dl className="grid gap-4 border-t border-[var(--vc-border-subtle)] pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
              <div>
                <dt className="font-mono text-[11px] uppercase tracking-wider text-[var(--vc-champagne)]">
                  Dual-Mode Spatial Future
                </dt>
                <dd className="mt-1 text-sm text-[var(--vc-text-secondary)]">
                  Fast 2D selection first, paired with optional 3D auditorium
                  inspection in Phase 4.
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[11px] uppercase tracking-wider text-[var(--vc-champagne)]">
                  Accessibility First
                </dt>
                <dd className="mt-1 text-sm text-[var(--vc-text-secondary)]">
                  Keyboard-navigable controls, high-contrast typography, and
                  reduced-motion fallbacks throughout.
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>
    </main>
  );
}
