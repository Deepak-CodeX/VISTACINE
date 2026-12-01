import Link from "next/link";
import { BrandMark } from "@/components/ui/BrandMark";

const footerLinks = [
  { href: "/info/about", label: "About" },
  { href: "/info/contact", label: "Contact" },
  { href: "/info/terms", label: "Terms" },
  { href: "/info/privacy", label: "Privacy" },
  { href: "/info/accessibility", label: "Accessibility" },
] as const;

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--vc-border-subtle)] bg-[var(--vc-bg)]">
      <div className="mx-auto max-w-[var(--vc-container-max)] px-4 py-12 sm:px-8 lg:px-12">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm space-y-3">
            <BrandMark />
            <p className="text-sm leading-relaxed text-[var(--vc-text-secondary)]">
              International multiplex craft paired with accessible cinema
              discovery. Built on transparent engineering and transactional
              reliability.
            </p>
          </div>

          <div className="grid gap-8 sm:grid-cols-2">
            <div>
              <h2 className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--vc-champagne)]">
                Platform &amp; Governance
              </h2>
              <ul className="mt-3 space-y-2.5">
                {footerLinks.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-[var(--vc-text-secondary)] transition-colors hover:text-[var(--vc-ivory)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--vc-focus-ring)] rounded"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--vc-champagne)]">
                Channels
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--vc-text-muted)]">
                Official social channels will be published here once public
                launch destinations are active.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-[var(--vc-border-subtle)] pt-6 text-xs text-[var(--vc-text-muted)] sm:flex-row sm:items-center sm:justify-between">
          <p>
            VISTACINÉ Cinemas &amp; Entertainment · Phase 1 Discovery Foundation
          </p>
          <p className="font-mono">
            Movies &amp; venues shown are labelled sample development fixtures.
          </p>
        </div>
      </div>
    </footer>
  );
}
