"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { MovieSummary } from "@vistacine/contracts";
import { ArrowUpRight, ChevronLeft, ChevronRight, MoveHorizontal } from "lucide-react";

interface FeaturedPanoramaProps {
  movies: readonly MovieSummary[];
}

export function FeaturedPanorama({ movies }: FeaturedPanoramaProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const dragStartX = useRef<number | null>(null);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncPreference = () => setReducedMotion(mediaQuery.matches);
    syncPreference();
    mediaQuery.addEventListener("change", syncPreference);
    return () => mediaQuery.removeEventListener("change", syncPreference);
  }, []);

  const count = movies.length;

  const goToIndex = useCallback(
    (next: number) => {
      if (count === 0) return;
      const clamped = ((next % count) + count) % count;
      setActiveIndex(clamped);
    },
    [count]
  );

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    dragStartX.current = event.clientX;
    setIsDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartX.current === null) return;
    setDragOffsetPx(event.clientX - dragStartX.current);
  };

  const handlePointerEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartX.current === null) return;
    const delta = event.clientX - dragStartX.current;
    if (Math.abs(delta) > 48) {
      goToIndex(delta < 0 ? activeIndex + 1 : activeIndex - 1);
    }
    dragStartX.current = null;
    setIsDragging(false);
    setDragOffsetPx(0);
  };

  if (count === 0) return null;
  const safeIndex = Math.min(activeIndex, count - 1);
  const activeMovie = movies[safeIndex] ?? movies[0]!;

  return (
    <section
      aria-label="Interactive Featured Film Panorama"
      className="rounded-2xl border border-[var(--vc-border-strong)] bg-[var(--vc-surface)] p-5 sm:p-8"
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") {
          event.preventDefault();
          goToIndex(safeIndex + 1);
        } else if (event.key === "ArrowLeft") {
          event.preventDefault();
          goToIndex(safeIndex - 1);
        }
      }}
    >
      <div className="flex flex-col gap-3 border-b border-[var(--vc-border-subtle)] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--vc-champagne)]">
            Experimental Showcase · {reducedMotion ? "2D Reduced-Motion Mode" : "3D Perspective Stage"}
          </p>
          <p className="mt-1 text-sm text-[var(--vc-text-secondary)]">
            Drag, swipe, or use the controls below to inspect featured releases.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => goToIndex(safeIndex - 1)}
            aria-label="Previous featured film"
            className="rounded-full border border-[var(--vc-border-subtle)] bg-[var(--vc-bg)] p-2.5 text-[var(--vc-ivory)] transition-colors hover:border-[var(--vc-border-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--vc-focus-ring)]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => goToIndex(safeIndex + 1)}
            aria-label="Next featured film"
            className="rounded-full border border-[var(--vc-border-subtle)] bg-[var(--vc-bg)] p-2.5 text-[var(--vc-ivory)] transition-colors hover:border-[var(--vc-border-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--vc-focus-ring)]"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Interactive Stage */}
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label="Featured films"
        tabIndex={0}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        className="relative mt-6 flex h-[340px] touch-pan-y select-none items-center justify-center overflow-hidden rounded-xl bg-[var(--vc-bg)] px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--vc-focus-ring)] sm:h-[380px]"
        style={{ perspective: reducedMotion ? "none" : "1100px" }}
      >
        {movies.map((movie, index) => {
          let offset = index - safeIndex;
          if (offset > count / 2) offset -= count;
          if (offset < -count / 2) offset += count;

          const dragFraction = isDragging ? dragOffsetPx / 240 : 0;
          const visualOffset = offset + dragFraction;
          const isCenter = index === safeIndex;

          const transform = reducedMotion
            ? `translateX(${visualOffset * 210}px) scale(${isCenter ? 1 : 0.88})`
            : `translateX(${visualOffset * 195}px) translateZ(${
                Math.abs(visualOffset) * -90
              }px) rotateY(${visualOffset * -18}deg) scale(${
                isCenter ? 1 : 0.86
              })`;

          return (
            <button
              key={movie.id}
              type="button"
              onClick={() => goToIndex(index)}
              aria-label={`Select ${movie.title}`}
              aria-pressed={isCenter}
              style={{
                transform,
                zIndex: 20 - Math.round(Math.abs(visualOffset) * 4),
                opacity: Math.abs(visualOffset) > 1.8 ? 0 : isCenter ? 1 : 0.58,
                transition: isDragging || reducedMotion
                  ? "opacity 150ms ease"
                  : "transform 360ms cubic-bezier(0.22, 1, 0.36, 1), opacity 240ms ease",
              }}
              className={`absolute aspect-[2/3] w-44 overflow-hidden rounded-xl border text-left sm:w-52 ${
                isCenter
                  ? "border-[var(--vc-champagne)] shadow-[var(--vc-shadow-champagne)]"
                  : "border-[var(--vc-border-subtle)]"
              }`}
            >
              <Image
                src={movie.poster_url}
                alt={`${movie.title} poster`}
                fill
                sizes="210px"
                className="pointer-events-none object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent"
              />
              <div className="absolute right-3 bottom-3 left-3">
                <span className="block font-mono text-[10px] uppercase tracking-wider text-[var(--vc-champagne)]">
                  {movie.language}
                </span>
                <span
                  className="mt-0.5 block text-lg font-semibold leading-tight text-[var(--vc-ivory)]"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {movie.title}
                </span>
              </div>
            </button>
          );
        })}

        <div className="pointer-events-none absolute right-4 bottom-3 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--vc-text-muted)]">
          <MoveHorizontal className="h-3.5 w-3.5 text-[var(--vc-champagne)]" aria-hidden="true" />
          <span>Drag or Swipe</span>
        </div>
      </div>

      {/* Active selection bar */}
      <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-[var(--vc-champagne)]">
            Active Selection ({safeIndex + 1}/{count}) ·{" "}
            {activeMovie.is_sample_fixture ? "Sample Fixture" : activeMovie.data_source.toUpperCase()}
          </p>
          <h3
            className="mt-1 text-2xl font-semibold text-[var(--vc-ivory)]"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {activeMovie.title}
          </h3>
          {activeMovie.tagline && (
            <p className="mt-1 text-sm text-[var(--vc-text-secondary)]">
              {activeMovie.tagline}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Select film">
            {movies.map((movie, index) => (
              <button
                key={movie.id}
                type="button"
                role="tab"
                aria-selected={index === safeIndex}
                aria-label={`Jump to ${movie.title}`}
                onClick={() => goToIndex(index)}
                className={`h-2 rounded-full transition-all ${
                  index === safeIndex
                    ? "w-6 bg-[var(--vc-champagne)]"
                    : "w-2 bg-[var(--vc-border-strong)] hover:bg-[var(--vc-text-secondary)]"
                }`}
              />
            ))}
          </div>

          <Link
            href={`/movies/${activeMovie.slug}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--vc-champagne)] bg-[var(--vc-champagne)] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[var(--vc-obsidian)] transition-colors hover:bg-[var(--vc-accent-hover)]"
          >
            <span>Inspect Film</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
