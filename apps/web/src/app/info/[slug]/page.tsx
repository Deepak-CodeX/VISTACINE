import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

const infoPages = {
  about: {
    eyebrow: "About VISTACINÉ",
    title: "Crafted for International Multiplex Luxury",
    body: [
      "VISTACINÉ is a cinema discovery, exhibition, and digital ticketing platform designed around calm luxury, legible typography, and transactional reliability.",
      "Built on a polyglot modular architecture (Next.js App Router, TypeScript, Tailwind CSS, and Python/FastAPI with PostgreSQL), VISTACINÉ prioritizes fast conventional booking while introducing optional spatial 3D auditorium exploration in later phases.",
    ],
  },
  contact: {
    eyebrow: "Contact & Inquiries",
    title: "Venue Partnerships & Support",
    body: [
      "VISTACINÉ is currently in Phase 1 foundation development. Live customer-support channels, box-office phone lines, and operator onboarding portals will be published prior to public launch.",
      "For engineering governance and security disclosures, refer to SECURITY.md and CONTRIBUTING.md in the repository documentation.",
    ],
  },
  terms: {
    eyebrow: "Terms of Preview",
    title: "Development Preview Terms",
    body: [
      "All film titles, schedules, cities, and theatre records currently visible in Phase 1 are illustrative development fixtures provided for UI and architecture verification.",
      "No real ticket inventory, financial transactions, or binding reservations are processed on this preview build.",
    ],
  },
  privacy: {
    eyebrow: "Privacy Notice",
    title: "Minimal Client Storage & Data Discipline",
    body: [
      "In Phase 1, VISTACINÉ does not collect personal account credentials, payment card details, or tracking profiles.",
      "Selecting a sample viewing city stores only the validated city slug locally in your browser's localStorage to preserve your discovery view across reloads.",
    ],
  },
  accessibility: {
    eyebrow: "Accessibility Commitment",
    title: "Inclusive Cinema Discovery",
    body: [
      "VISTACINÉ is engineered for full keyboard navigation, visible focus indicators, semantic landmark structure, high-contrast Ivory-on-Obsidian typography, and automatic reduced-motion fallbacks.",
      "Every venue entry in the directory highlights physical accessibility features including step-free entry, companion seating bays, and assistive listening support.",
    ],
  },
} as const;

type InfoSlug = keyof typeof infoPages;

export function generateStaticParams() {
  return (Object.keys(infoPages) as InfoSlug[]).map((slug) => ({ slug }));
}

export default async function InfoPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const entry = infoPages[slug as InfoSlug];

  if (!entry) {
    notFound();
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-12 sm:px-8">
      <Link
        href="/"
        className="inline-flex w-fit items-center gap-2 text-xs font-medium uppercase tracking-wider text-[var(--vc-champagne)] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Back to Home</span>
      </Link>

      <p className="mt-8 font-mono text-xs uppercase tracking-[0.24em] text-[var(--vc-champagne)]">
        {entry.eyebrow}
      </p>
      <h1
        className="mt-2 text-4xl font-semibold text-[var(--vc-ivory)] sm:text-5xl"
        style={{ fontFamily: "var(--font-display)" }}
      >
        {entry.title}
      </h1>

      <div className="mt-6 space-y-4 rounded-2xl border border-[var(--vc-border-subtle)] bg-[var(--vc-surface)] p-6 sm:p-8">
        {entry.body.map((paragraph) => (
          <p
            key={paragraph}
            className="text-base leading-relaxed text-[var(--vc-text-secondary)]"
          >
            {paragraph}
          </p>
        ))}
      </div>
    </main>
  );
}
