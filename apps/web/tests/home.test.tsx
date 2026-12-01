import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SiteFooter } from "../src/components/layout/SiteFooter";
import { SiteHeader } from "../src/components/layout/SiteHeader";
import { CityProvider } from "../src/hooks/use-city-preference";
import HomePage from "../src/app/page";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
}));

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

function renderWithProviders() {
  return render(
    <CityProvider>
      <SiteHeader />
      <HomePage />
      <SiteFooter />
    </CityProvider>
  );
}

describe("Phase 1 Homepage, Navigation, Search & City Selector", () => {
  it("renders all primary homepage sections and movie metadata", () => {
    renderWithProviders();

    expect(
      screen.getByRole("heading", {
        name: /Where architecture, acoustic craft, and cinema converge/i,
      })
    ).toBeDefined();
    expect(screen.getByRole("heading", { name: "Now Showing" })).toBeDefined();
    expect(screen.getByRole("heading", { name: "Coming Soon" })).toBeDefined();
    expect(
      screen.getByRole("heading", { name: /Premium Cinemas in Mumbai/i })
    ).toBeDefined();
    expect(
      screen.getByRole("heading", { name: /Formats & Experiences/i })
    ).toBeDefined();

    expect(screen.getByText("Monsoon Meridian")).toBeDefined();
    expect(screen.getByText("138 min")).toBeDefined();
    expect(screen.getByText("Glass Nocturne")).toBeDefined();
    expect(screen.getByText("Velvet Horizon")).toBeDefined();
  });

  it("filters Now Showing movies via search input and handles empty state", () => {
    renderWithProviders();

    const searchInput = screen.getByLabelText("Search sample movies");
    fireEvent.change(searchInput, { target: { value: "Solar" } });

    expect(screen.getByText("Solar Archive")).toBeDefined();
    expect(screen.queryByText("Monsoon Meridian")).toBeNull();

    fireEvent.change(searchInput, { target: { value: "NonexistentFilm999" } });
    expect(screen.getByText(/No matching sample films found/i)).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: /Clear All Filters/i }));
    expect(screen.getByText("Monsoon Meridian")).toBeDefined();
  });

  it("switches viewing city via the City Selector dialog and updates venues", () => {
    renderWithProviders();

    const cityButton = screen.getAllByRole("button", {
      name: /Select city \(current: Mumbai\)/i,
    })[0]!;
    fireEvent.click(cityButton);

    expect(
      screen.getByRole("dialog", { name: /Select Viewing City/i })
    ).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: /Bengaluru/i }));

    expect(
      screen.getByRole("heading", { name: /Premium Cinemas in Bengaluru/i })
    ).toBeDefined();
    expect(screen.getByText("VISTACINÉ Atelier Indiranagar")).toBeDefined();
  });

  it("opens global search overlay and footer governance links exist", () => {
    renderWithProviders();

    const searchBtn = screen.getByRole("button", { name: /Open movie search/i });
    fireEvent.click(searchBtn);

    expect(
      screen.getByRole("dialog", { name: /Featured Sample Fixtures/i })
    ).toBeDefined();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(
      screen.queryByRole("dialog", { name: /Featured Sample Fixtures/i })
    ).toBeNull();

    expect(screen.getByRole("link", { name: "Accessibility" })).toBeDefined();
    expect(screen.getByRole("link", { name: "Privacy" })).toBeDefined();
  });
});
