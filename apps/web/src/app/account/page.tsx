"use client";

import Link from "next/link";
import { ArrowLeft, MapPin, ShieldCheck, Ticket } from "lucide-react";
import { useCityPreference } from "@/hooks/use-city-preference";

export default function AccountPreviewPage() {
  const { activeCity, cities, setCitySlug } = useCityPreference();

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
          Account Entry Point · Phase 1 Preference Preview
        </p>
        <h1
          className="text-4xl font-semibold text-[var(--vc-ivory)] sm:text-5xl"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Patron Account &amp; Preferences
        </h1>
        <p className="text-sm leading-relaxed text-[var(--vc-text-secondary)]">
          Full sign-in, session management, booking history, and digital QR
          tickets are scheduled for Phase 6. No authentication credentials are
          collected in Phase 1.
        </p>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-[var(--vc-border-subtle)] bg-[var(--vc-surface)] p-6">
          <div className="flex items-center gap-2.5 text-[var(--vc-champagne)]">
            <MapPin className="h-4 w-4" aria-hidden="true" />
            <h2 className="font-mono text-xs uppercase tracking-wider">
              Saved Discovery City (Local Fixture Preference)
            </h2>
          </div>
          <p className="mt-3 text-sm text-[var(--vc-text-secondary)]">
            Currently viewing sample programming for{" "}
            <strong className="text-[var(--vc-ivory)]">{activeCity.name}</strong>.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {cities.map((city) => (
              <button
                key={city.slug}
                type="button"
                onClick={() => setCitySlug(city.slug)}
                aria-pressed={city.slug === activeCity.slug}
                className={`rounded-full border px-3.5 py-1.5 text-xs transition-colors ${
                  city.slug === activeCity.slug
                    ? "border-[var(--vc-champagne)] bg-[var(--vc-surface-elevated)] text-[var(--vc-champagne)]"
                    : "border-[var(--vc-border-subtle)] text-[var(--vc-text-secondary)] hover:border-[var(--vc-border-strong)]"
                }`}
              >
                {city.name}
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-4 rounded-2xl border border-[var(--vc-border-subtle)] bg-[var(--vc-surface)] p-6">
          <div className="flex items-center gap-2.5 text-[var(--vc-champagne)]">
            <Ticket className="h-4 w-4" aria-hidden="true" />
            <h2 className="font-mono text-xs uppercase tracking-wider">
              Planned Patron Capabilities (Phase 6)
            </h2>
          </div>
          <ul className="space-y-2 text-sm text-[var(--vc-text-secondary)]">
            <li className="flex items-start gap-2">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--vc-champagne)]"
                aria-hidden="true"
              />
              <span>
                Server-validated authentication with role-based access control
                for patrons, venue operators, and administrators.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--vc-champagne)]"
                aria-hidden="true"
              />
              <span>
                Booking history and signed opaque QR-code digital tickets.
              </span>
            </li>
          </ul>
        </section>
      </div>
    </main>
  );
}
