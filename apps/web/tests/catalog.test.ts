import { describe, expect, it } from "vitest";
import {
  filterMovies,
  fixtureCatalogRepository,
  SAMPLE_CINEMAS,
  SAMPLE_MOVIES,
} from "../src/lib/catalog/fixtures";
import { DEFAULT_CITY_SLUG, parseStoredCitySlug } from "../src/lib/preferences/city";

describe("Phase 1 catalog fixtures & filters", () => {
  it("marks all development fixtures explicitly as sample fixtures", () => {
    expect(SAMPLE_MOVIES.every((m) => m.isSampleFixture)).toBe(true);
    expect(SAMPLE_CINEMAS.every((c) => c.isSampleFixture)).toBe(true);
  });

  it("filters movies by search query, language, genre, and city", () => {
    const byQuery = filterMovies(SAMPLE_MOVIES, { query: "monsoon" });
    expect(byQuery.map((m) => m.slug)).toEqual(["monsoon-meridian"]);

    const byGenre = filterMovies(SAMPLE_MOVIES, {
      genre: "Sci-Fi",
      status: "now_showing",
    });
    expect(byGenre.map((m) => m.slug)).toEqual(["solar-archive"]);

    const byCity = filterMovies(SAMPLE_MOVIES, {
      citySlug: "hyderabad",
      status: "now_showing",
    });
    expect(byCity.map((m) => m.slug)).toEqual(["glass-nocturne", "solar-archive"]);
  });

  it("looks up movie details by slug cleanly", () => {
    const movie = fixtureCatalogRepository.getMovieBySlug("bombay-rhapsody");
    expect(movie?.title).toBe("Bombay Rhapsody");
    expect(fixtureCatalogRepository.getMovieBySlug("missing-slug")).toBeUndefined();
  });

  it("validates stored city slugs safely without trusting raw localStorage", () => {
    expect(parseStoredCitySlug("bengaluru")).toBe("bengaluru");
    expect(parseStoredCitySlug("  NEW-DELHI  ")).toBe("new-delhi");
    expect(parseStoredCitySlug("<script>alert(1)</script>")).toBe(DEFAULT_CITY_SLUG);
    expect(parseStoredCitySlug(null)).toBe(DEFAULT_CITY_SLUG);
  });
});
