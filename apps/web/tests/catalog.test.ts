import { describe, expect, it } from "vitest";
import {
  buildFixtureMovieListResponse,
  filterMovies,
  fixtureCatalogRepository,
  SAMPLE_CINEMAS,
  SAMPLE_MOVIES,
} from "../src/lib/catalog/fixtures";
import { DEFAULT_CITY_SLUG, parseStoredCitySlug } from "../src/lib/preferences/city";

describe("Phase 2 canonical catalog fixtures & filters", () => {
  it("marks all development fixtures explicitly as fixture source", () => {
    expect(
      SAMPLE_MOVIES.every(
        (m) => m.is_sample_fixture && m.data_source === "fixture"
      )
    ).toBe(true);
    expect(SAMPLE_CINEMAS.every((c) => c.isSampleFixture)).toBe(true);
  });

  it("filters canonical movies by search query, genre slug, and city", () => {
    const byQuery = filterMovies(SAMPLE_MOVIES, { query: "monsoon" });
    expect(byQuery.map((m) => m.slug)).toEqual(["monsoon-meridian"]);

    const byGenre = filterMovies(SAMPLE_MOVIES, {
      genre: "sci-fi",
      status: "now_showing",
    });
    expect(byGenre.map((m) => m.slug)).toEqual(["solar-archive"]);

    const byCity = filterMovies(SAMPLE_MOVIES, {
      citySlug: "hyderabad",
      status: "now_showing",
    });
    expect(byCity.map((m) => m.slug)).toEqual(["glass-nocturne", "solar-archive"]);
  });

  it("builds paginated MovieListResponse envelopes matching @vistacine/contracts", () => {
    const page1 = buildFixtureMovieListResponse({
      status: "now_showing",
      page: 1,
      pageSize: 2,
    });
    expect(page1.items).toHaveLength(2);
    expect(page1.pagination.total_items).toBe(4);
    expect(page1.pagination.total_pages).toBe(2);
    expect(page1.pagination.has_next).toBe(true);
    expect(page1.data_source).toBe("fixture");
  });

  it("looks up movie details with cast/crew by slug cleanly", () => {
    const movie = fixtureCatalogRepository.getMovieBySlug("monsoon-meridian");
    expect(movie?.title).toBe("Monsoon Meridian");
    expect(movie?.cast.length).toBeGreaterThan(0);
    expect(movie?.crew.length).toBeGreaterThan(0);
    expect(fixtureCatalogRepository.getMovieBySlug("missing-slug")).toBeUndefined();
  });

  it("validates stored city slugs safely without trusting raw localStorage", () => {
    expect(parseStoredCitySlug("bengaluru")).toBe("bengaluru");
    expect(parseStoredCitySlug("  NEW-DELHI  ")).toBe("new-delhi");
    expect(parseStoredCitySlug("<script>alert(1)</script>")).toBe(DEFAULT_CITY_SLUG);
    expect(parseStoredCitySlug(null)).toBe(DEFAULT_CITY_SLUG);
  });
});
