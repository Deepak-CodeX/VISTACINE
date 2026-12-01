import { describe, expect, it } from "vitest";
import {
  breakpoints,
  designTokens,
  elevation,
  palette,
  seatStateColors,
  spacing,
} from "../src/index";

describe("designTokens", () => {
  it("exposes the canonical VISTACINÉ hex palette", () => {
    expect(palette).toEqual({
      obsidian: "#101010",
      charcoal: "#1A1A1A",
      champagne: "#C9A96E",
      ivory: "#F4F0E8",
      mutedBronze: "#78634A",
      deepBurgundy: "#431F2A",
    });
  });

  it("defines distinct colors for all 5 seat states", () => {
    const keys = Object.keys(seatStateColors);
    expect(keys).toEqual([
      "available",
      "held",
      "booked",
      "blocked",
      "unavailable",
    ]);
    expect(new Set(Object.values(seatStateColors)).size).toBe(5);
  });

  it("includes heading, body, spacing, elevation, and breakpoint scales", () => {
    expect(designTokens.typography.numericVariant).toBe("tabular-nums");
    expect(designTokens.typography.headingScale.hero).toContain("clamp");
    expect(designTokens.typography.bodyScale.md).toBe("1rem");
    expect(spacing.containerMax).toBe("82rem");
    expect(elevation.card).toContain("rgba");
    expect(breakpoints.lg).toBe("1024px");
    expect(designTokens.motion.duration.fastMs).toBeLessThan(
      designTokens.motion.duration.normalMs
    );
  });
});
