"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MapPin, Menu, Search, User, X } from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import { useCityPreference } from "@/hooks/use-city-preference";
import { CitySelectorDialog } from "./CitySelectorDialog";
import { SearchOverlay } from "./SearchOverlay";

const primaryNavLinks = [
  { href: "/", label: "Home" },
  { href: "/#now-showing", label: "Movies" },
  { href: "/cinemas", label: "Cinemas" },
  { href: "/offers", label: "Offers" },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const { activeCity } = useCityPreference();
  const [cityDialogOpen, setCityDialogOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [mobileMenuOpen]);

  useEffect(() => {
    const handleGlobalShortcut = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        target?.isContentEditable
      ) {
        return;
      }
      event.preventDefault();
      setSearchOpen(true);
    };
    window.addEventListener("keydown", handleGlobalShortcut);
    return () => window.removeEventListener("keydown", handleGlobalShortcut);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[var(--vc-border-subtle)] bg-[var(--vc-bg)]/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[var(--vc-container-max)] items-center justify-between gap-4 px-4 sm:h-20 sm:px-8 lg:px-12">
          <div className="flex items-center gap-8">
            <BrandMark />

            <nav aria-label="Primary" className="hidden items-center gap-6 lg:flex">
              {primaryNavLinks.map((item) => {
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`text-sm font-medium tracking-wide transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--vc-focus-ring)] rounded ${
                      isActive
                        ? "text-[var(--vc-champagne)]"
                        : "text-[var(--vc-text-secondary)] hover:text-[var(--vc-ivory)]"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Desktop actions */}
          <div className="hidden items-center gap-3 md:flex">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Open movie search"
              className="inline-flex items-center gap-2 rounded-full border border-[var(--vc-border-subtle)] bg-[var(--vc-surface)] px-3.5 py-2 text-xs text-[var(--vc-text-secondary)] transition-colors hover:border-[var(--vc-border-strong)] hover:text-[var(--vc-ivory)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--vc-focus-ring)]"
            >
              <Search className="h-3.5 w-3.5 text-[var(--vc-champagne)]" aria-hidden="true" />
              <span>Search</span>
              <kbd className="rounded border border-[var(--vc-border-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--vc-text-muted)]">
                /
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setCityDialogOpen(true)}
              aria-label={`Select city (current: ${activeCity.name})`}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--vc-border-strong)] bg-[var(--vc-surface)] px-3.5 py-2 text-xs font-medium text-[var(--vc-ivory)] transition-colors hover:bg-[var(--vc-surface-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--vc-focus-ring)]"
            >
              <MapPin className="h-3.5 w-3.5 text-[var(--vc-champagne)]" aria-hidden="true" />
              <span>{activeCity.name}</span>
            </button>

            <Link
              href="/account"
              className="inline-flex items-center gap-2 rounded-full border border-[var(--vc-border-subtle)] px-3.5 py-2 text-xs font-medium text-[var(--vc-text-secondary)] transition-colors hover:border-[var(--vc-border-strong)] hover:text-[var(--vc-ivory)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--vc-focus-ring)]"
            >
              <User className="h-3.5 w-3.5 text-[var(--vc-champagne)]" aria-hidden="true" />
              <span>Account</span>
            </Link>
          </div>

          {/* Mobile compact controls */}
          <div className="flex items-center gap-2 md:hidden">
            <button
              type="button"
              onClick={() => setCityDialogOpen(true)}
              aria-label={`Select city (current: ${activeCity.name})`}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--vc-border-strong)] bg-[var(--vc-surface)] px-3 py-1.5 text-xs font-medium text-[var(--vc-ivory)]"
            >
              <MapPin className="h-3.5 w-3.5 text-[var(--vc-champagne)]" aria-hidden="true" />
              <span>{activeCity.name}</span>
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Open search"
              className="rounded-full border border-[var(--vc-border-subtle)] bg-[var(--vc-surface)] p-2 text-[var(--vc-ivory)]"
            >
              <Search className="h-4 w-4 text-[var(--vc-champagne)]" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
              className="rounded-full border border-[var(--vc-border-subtle)] bg-[var(--vc-surface)] p-2 text-[var(--vc-ivory)]"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Deliberately designed mobile slide-over sheet */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs md:hidden"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setMobileMenuOpen(false);
            }
          }}
        >
          <nav
            aria-label="Mobile Navigation"
            className="ml-auto flex h-full w-full max-w-sm flex-col justify-between border-l border-[var(--vc-border-strong)] bg-[var(--vc-bg)] p-6"
          >
            <div>
              <div className="flex items-center justify-between border-b border-[var(--vc-border-subtle)] pb-4">
                <BrandMark compact href="/" />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="rounded-full border border-[var(--vc-border-subtle)] p-2 text-[var(--vc-text-secondary)]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.24em] text-[var(--vc-text-muted)]">
                Explore VISTACINÉ
              </p>
              <ul className="mt-3 space-y-2">
                {primaryNavLinks.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center justify-between rounded-xl border border-[var(--vc-border-subtle)] bg-[var(--vc-surface)] px-4 py-3.5 text-base font-medium text-[var(--vc-ivory)]"
                    >
                      <span>{item.label}</span>
                      <span className="font-mono text-xs text-[var(--vc-champagne)]">
                        →
                      </span>
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    href="/account"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-between rounded-xl border border-[var(--vc-border-subtle)] bg-[var(--vc-surface)] px-4 py-3.5 text-base font-medium text-[var(--vc-ivory)]"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <User className="h-4 w-4 text-[var(--vc-champagne)]" aria-hidden="true" />
                      Account
                    </span>
                    <span className="font-mono text-xs text-[var(--vc-text-muted)]">
                      Preview
                    </span>
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3 border-t border-[var(--vc-border-subtle)] pt-5">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setCityDialogOpen(true);
                }}
                className="flex w-full items-center justify-between rounded-xl border border-[var(--vc-border-strong)] bg-[var(--vc-surface)] px-4 py-3 text-left"
              >
                <span className="flex items-center gap-2.5 text-sm text-[var(--vc-ivory)]">
                  <MapPin className="h-4 w-4 text-[var(--vc-champagne)]" aria-hidden="true" />
                  City: {activeCity.name}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--vc-champagne)]">
                  Change
                </span>
              </button>
              <p className="font-mono text-[10px] leading-relaxed text-[var(--vc-text-muted)]">
                Phase 1 discovery preview using labelled sample fixture data.
              </p>
            </div>
          </nav>
        </div>
      )}

      <CitySelectorDialog
        open={cityDialogOpen}
        onClose={() => setCityDialogOpen(false)}
      />
      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
