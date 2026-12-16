import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { MovieDetail, MovieListResponse } from "@vistacine/contracts";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MovieDetailView } from "../src/components/movies/MovieDetailView";
import { MovieDiscoverySection } from "../src/features/discovery/MovieDiscoverySection";
import { CityProvider } from "../src/hooks/use-city-preference";
import { SAMPLE_GENRES, SAMPLE_MOVIES } from "../src/lib/catalog/fixtures";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const tmdbPage1: MovieListResponse = {
  items: [
    {
      id: "tmdb-42",
      slug: "tmdb-42-orbital-waltz",
      title: "Orbital Waltz",
      tagline: "Quiet telemetry.",
      language: "EN",
      genres: [{ id: "g-18", slug: "drama", name: "Drama" }],
      runtime_minutes: 131,
      certification: "UA",
      release_date: "2026-10-15",
      release_label: "2026-10-15",
      status: "now_showing",
      poster_url: "/posters/solar-archive.svg",
      backdrop_url: "/cinemas/hero-stage.svg",
      formats: [],
      cities: [],
      featured_in_hero: false,
      data_source: "tmdb",
      is_sample_fixture: false,
      attribution: {
        provider: "tmdb",
        required: true,
        notice:
          "This website uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB.",
        logo_alt: "TMDB",
        commercial_cleared: true,
      },
    },
  ],
  pagination: {
    page: 1,
    page_size: 1,
    total_items: 2,
    total_pages: 2,
    has_next: true,
    has_previous: false,
  },
  data_source: "tmdb",
  attribution: {
    provider: "tmdb",
    required: true,
    notice:
      "This website uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB.",
    logo_alt: "TMDB",
    commercial_cleared: true,
  },
};

const tmdbPage2: MovieListResponse = {
  ...tmdbPage1,
  items: [
    {
      ...tmdbPage1.items[0]!,
      id: "tmdb-99",
      slug: "tmdb-99-nocturne-study",
      title: "Nocturne Study",
    },
  ],
  pagination: {
    page: 2,
    page_size: 1,
    total_items: 2,
    total_pages: 2,
    has_next: false,
    has_previous: true,
  },
};

describe("Phase 2 API Discovery, Pagination, Error/Retry & Detail View", () => {
  it("handles live API pagination, TMDB attribution banner, error state, and retry recovery", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            code: "PROVIDER_RATE_LIMITED",
            message: "TMDB rate limit exceeded. Please retry shortly.",
          }),
          { status: 429, headers: { "Content-Type": "application/json" } }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(tmdbPage2), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      );

    vi.stubGlobal("fetch", fetchMock);

    render(
      <CityProvider>
        <MovieDiscoverySection
          initialNowShowing={tmdbPage1}
          initialComingSoon={{
            ...tmdbPage1,
            items: [],
            pagination: {
              page: 1,
              page_size: 12,
              total_items: 0,
              total_pages: 0,
              has_next: false,
              has_previous: false,
            },
          }}
          genres={SAMPLE_GENRES}
          initialConnectionMode="api"
        />
      </CityProvider>
    );

    expect(screen.getByText("Orbital Waltz")).toBeDefined();
    expect(screen.getByText(/TMDB Metadata Attribution/i)).toBeDefined();

    // Trigger page 2 -> hits 429 error first
    fireEvent.click(screen.getByRole("button", { name: /Next/i }));

    await waitFor(() => {
      expect(screen.getByText(/TMDB rate limit exceeded/i)).toBeDefined();
    });

    // Retry -> succeeds with page 2
    fireEvent.click(screen.getByRole("button", { name: /Try again/i }));

    await waitFor(() => {
      expect(screen.getByText("Nocturne Study")).toBeDefined();
    });
    expect(screen.getByText(/Page 2 of 2/i)).toBeDefined();
  });

  it("renders MovieDetailView with cast, crew, safe https trailers, and sample notice", () => {
    const detail: MovieDetail = {
      ...SAMPLE_MOVIES[0]!,
      media: [
        ...SAMPLE_MOVIES[0]!.media,
        {
          id: "med-trailer",
          kind: "trailer",
          url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
          title: "Official Teaser",
          is_primary: true,
        },
        {
          id: "med-unsafe",
          kind: "trailer",
          url: "javascript:alert(1)",
          title: "Unsafe Link",
          is_primary: false,
        },
      ],
    };

    render(<MovieDetailView movie={detail} connectionMode="api" />);

    expect(screen.getByText("Monsoon Meridian")).toBeDefined();
    expect(screen.getByText("Aarav Menon")).toBeDefined();
    expect(screen.getByText(/Kabir Deshmukh/i)).toBeDefined();
    expect(screen.getByText("Meera Nair")).toBeDefined();
    expect(screen.getByRole("link", { name: /Official Teaser/i })).toBeDefined();
    expect(screen.queryByText("Unsafe Link")).toBeNull();
    expect(
      screen.getByText(/Phase 2 API Fixture Mode/i)
    ).toBeDefined();
  });
});
