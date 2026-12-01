"use client";

import { useEffect, useRef } from "react";
import { Check, MapPin, X } from "lucide-react";
import { useCityPreference } from "@/hooks/use-city-preference";

interface CitySelectorDialogProps {
  open: boolean;
  onClose: () => void;
}

export function CitySelectorDialog({ open, onClose }: CitySelectorDialogProps) {
  const { citySlug, cities, setCitySlug } = useCityPreference();
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="city-selector-title"
        className="w-full max-w-lg rounded-2xl border border-[var(--vc-border-strong)] bg-[var(--vc-surface)] p-6 shadow-[var(--vc-shadow-overlay)]"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--vc-border-subtle)] pb-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--vc-champagne)]">
              Development Fixture Dataset
            </p>
            <h2
              id="city-selector-title"
              className="mt-1 text-2xl font-semibold text-[var(--vc-ivory)]"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Select Viewing City
            </h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close city selector"
            className="rounded-full border border-[var(--vc-border-subtle)] p-2 text-[var(--vc-text-secondary)] transition-colors hover:border-[var(--vc-border-strong)] hover:text-[var(--vc-ivory)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--vc-focus-ring)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-[var(--vc-text-secondary)]">
          Cities below represent Phase 1 sample fixtures to preview city-aware
          cinema and programming filtering. Live location-based venue discovery
          launches in Phase 3.
        </p>

        <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
          {cities.map((city) => {
            const isSelected = city.slug === citySlug;
            return (
              <button
                key={city.slug}
                type="button"
                onClick={() => {
                  setCitySlug(city.slug);
                  onClose();
                }}
                aria-pressed={isSelected}
                className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--vc-focus-ring)] ${
                  isSelected
                    ? "border-[var(--vc-champagne)] bg-[var(--vc-surface-elevated)] text-[var(--vc-ivory)]"
                    : "border-[var(--vc-border-subtle)] bg-[var(--vc-bg)] text-[var(--vc-text-secondary)] hover:border-[var(--vc-border-strong)] hover:text-[var(--vc-ivory)]"
                }`}
              >
                <span className="flex items-center gap-3">
                  <MapPin
                    className="h-4 w-4 shrink-0 text-[var(--vc-champagne)]"
                    aria-hidden="true"
                  />
                  <span>
                    <span className="block text-sm font-medium text-[var(--vc-ivory)]">
                      {city.name}
                    </span>
                    <span className="block font-mono text-[10px] uppercase tracking-wider text-[var(--vc-text-muted)]">
                      {city.regionLabel}
                    </span>
                  </span>
                </span>
                {isSelected && (
                  <Check
                    className="h-4 w-4 shrink-0 text-[var(--vc-champagne)]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
