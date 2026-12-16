import type { AttributionInfo } from "@vistacine/contracts";
import { Info } from "lucide-react";
import type { CatalogConnectionMode } from "@/lib/catalog/movies-service";

interface MovieAttributionBannerProps {
  attribution?: AttributionInfo | null;
  connectionMode?: CatalogConnectionMode;
}

export function MovieAttributionBanner({
  attribution,
  connectionMode = "fixture-fallback",
}: MovieAttributionBannerProps) {
  const isTmdb = attribution?.provider === "tmdb";
  const title = isTmdb
    ? "TMDB Metadata Attribution"
    : connectionMode === "api"
      ? "Phase 2 API Fixture Mode — Live Showtimes Deferred"
      : "Offline Sample Fixture Mode — Live Showtimes Deferred";

  const body =
    attribution?.notice ??
    (isTmdb
      ? "This website uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB."
      : "These film records are development fixtures. Live theatre schedules (Phase 3), transactional seat holds (Phase 5), and payments (Phase 6) are not yet active.");

  return (
    <aside
      aria-label="Catalogue source notice"
      className="flex items-start gap-3 rounded-2xl border border-[var(--vc-border-strong)] bg-[var(--vc-surface)] p-5"
    >
      <Info
        className="mt-0.5 h-5 w-5 shrink-0 text-[var(--vc-champagne)]"
        aria-hidden="true"
      />
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-medium text-[var(--vc-ivory)]">{title}</p>
          {isTmdb && attribution?.logo_alt && (
            <span className="rounded border border-[var(--vc-border-strong)] px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-[var(--vc-champagne)]">
              {attribution.logo_alt}
            </span>
          )}
        </div>
        <p className="text-xs leading-relaxed text-[var(--vc-text-secondary)]">
          {body}
        </p>
      </div>
    </aside>
  );
}
