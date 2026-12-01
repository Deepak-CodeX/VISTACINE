import Image from "next/image";
import Link from "next/link";

interface BrandMarkProps {
  compact?: boolean;
  href?: string;
}

export function BrandMark({ compact = false, href = "/" }: BrandMarkProps) {
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--vc-focus-ring)] rounded-md"
      aria-label="VISTACINÉ — Cinemas and Entertainment Home"
    >
      <Image
        src="/brand/vistacine-mark.svg"
        alt=""
        width={compact ? 32 : 38}
        height={compact ? 32 : 38}
        className="shrink-0 rounded-lg transition-transform duration-200 group-hover:scale-[1.03]"
        priority
      />
      <span className="flex min-w-0 flex-col leading-none">
        <span
          className="text-base font-semibold tracking-[0.16em] text-[var(--vc-champagne)] sm:text-xl sm:tracking-[0.2em]"
          style={{ fontFamily: "var(--font-display)" }}
        >
          VISTACINÉ
        </span>
        {!compact && (
          <span className="mt-1 hidden font-mono text-[10px] uppercase tracking-[0.26em] text-[var(--vc-text-muted)] sm:block">
            Cinemas &amp; Entertainment
          </span>
        )}
      </span>
    </Link>
  );
}
