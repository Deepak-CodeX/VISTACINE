import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FeaturedPanorama } from "../src/features/panorama/FeaturedPanorama";
import { SAMPLE_MOVIES } from "../src/lib/catalog/fixtures";

describe("FeaturedPanorama optional showcase", () => {
  it("renders active film, supports Next/Prev controls, and respects reduced-motion", () => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query.includes("prefers-reduced-motion"),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));

    const nowShowing = SAMPLE_MOVIES.filter((m) => m.status === "now_showing");
    render(<FeaturedPanorama movies={nowShowing} />);

    expect(screen.getByText(/2D Reduced-Motion Mode/i)).toBeDefined();
    expect(screen.getByText(/Active Selection \(1\/4\)/i)).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: /Next featured film/i }));
    expect(screen.getByText(/Active Selection \(2\/4\)/i)).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: /Previous featured film/i }));
    expect(screen.getByText(/Active Selection \(1\/4\)/i)).toBeDefined();
  });
});
