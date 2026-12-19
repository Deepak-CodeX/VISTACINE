import { describe, expect, it } from "vitest";
import {
  AttributionInfoSchema,
  AuditoriumDetailSchema,
  AuditoriumListResponseSchema,
  AuditoriumSectionSchema,
  BookingStatusSchema,
  CanonicalSeatIdSchema,
  CanonicalSlugSchema,
  CinemaChainListResponseSchema,
  CinemaChainSchema,
  CityListResponseSchema,
  CitySchema,
  CountrySchema,
  DataSourceModeSchema,
  ExhibitionFormatCodeSchema,
  GenreSchema,
  HealthResponseSchema,
  IanaTimezoneSchema,
  IsoCountryCodeSchema,
  MovieDetailSchema,
  MovieListResponseSchema,
  MovieMediaSchema,
  MovieRecordSchema,
  MovieSummarySchema,
  PersonCreditSchema,
  SeatCategorySchema,
  SeatSchema,
  SeatStatusSchema,
  StateRegionSchema,
  VenueDetailSchema,
  VenueFacilityCodeSchema,
  VenueListResponseSchema,
  VenueOperatingStatusSchema,
  formatCanonicalSeatId,
} from "../src/index";

describe("VISTACINÉ core seat & health contracts", () => {
  it("validates canonical seat IDs shared across 2D, 3D, and API", () => {
    expect(formatCanonicalSeatId("a", 1)).toBe("A-01");
    expect(formatCanonicalSeatId("bb", 14)).toBe("BB-14");
    expect(() => CanonicalSeatIdSchema.parse("A-01")).not.toThrow();
    expect(() => CanonicalSeatIdSchema.parse("a1")).toThrow();
    expect(() => formatCanonicalSeatId("1", 1)).toThrow();
  });

  it("includes all blueprint seat categories, states, and booking lifecycle states", () => {
    expect(SeatCategorySchema.options).toEqual([
      "standard",
      "premium",
      "recliner",
      "couple",
      "accessible",
    ]);
    expect(SeatStatusSchema.options).toEqual([
      "available",
      "held",
      "booked",
      "blocked",
      "unavailable",
    ]);
    expect(BookingStatusSchema.options).toContain("seats_held");
    expect(BookingStatusSchema.options).toContain("confirmed");
    expect(BookingStatusSchema.options).toContain("refunded");
  });

  it("validates health response schema", () => {
    const parsed = HealthResponseSchema.parse({
      status: "ok",
      service: "vistacine-api",
      version: "0.1.0",
      environment: "development",
      timestamp: "2026-12-02T00:00:00Z",
    });
    expect(parsed.status).toBe("ok");
  });
});

describe("VISTACINÉ Phase 2 movie contracts", () => {
  const sampleGenre = {
    id: "genre-drama",
    slug: "drama",
    name: "Drama",
    external_id: "18",
  };

  const sampleSummary = {
    id: "mov-sample-01",
    slug: "monsoon-meridian",
    title: "Monsoon Meridian",
    tagline: "Across coastal rails, memory keeps its own schedule.",
    language: "Hindi / English",
    genres: [sampleGenre],
    runtime_minutes: 138,
    certification: "UA",
    release_date: "2026-11-20",
    release_label: "Sample Fixture · Now Showing",
    status: "now_showing" as const,
    poster_url: "/posters/monsoon-meridian.svg",
    backdrop_url: "/cinemas/hero-stage.svg",
    formats: ["Standard 2D", "VISTACINÉ Luxe"],
    cities: ["mumbai", "bengaluru"],
    featured_in_hero: true,
    data_source: "fixture" as const,
    is_sample_fixture: true,
    attribution: {
      provider: "fixture" as const,
      required: false,
      notice: "Development fixture dataset.",
      commercial_cleared: true,
    },
  };

  it("validates fixture vs provider-backed DataSourceMode and AttributionInfo", () => {
    expect(DataSourceModeSchema.options).toEqual(["fixture", "tmdb", "operator"]);

    const tmdbAttribution = AttributionInfoSchema.parse({
      provider: "tmdb",
      required: true,
      notice:
        "This application uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB.",
      logo_alt: "TMDB",
    });
    expect(tmdbAttribution.commercial_cleared).toBe(false);
    expect(tmdbAttribution.required).toBe(true);
  });

  it("parses MovieSummary and MovieDetail/MovieRecord with cast, crew, media, and optional fields", () => {
    const summary = MovieSummarySchema.parse({
      id: "mov-minimal",
      slug: "velvet-horizon",
      title: "Velvet Horizon",
      language: "Malayalam",
      genres: [{ id: "g-1", slug: "drama", name: "Drama" }],
      release_label: "Sample Fixture · Upcoming Window",
      status: "coming_soon",
      poster_url: "/posters/velvet-horizon.svg",
      data_source: "fixture",
      is_sample_fixture: true,
    });
    expect(summary.formats).toEqual([]);
    expect(summary.featured_in_hero).toBe(false);
    expect(summary.runtime_minutes).toBeUndefined();

    const detail = MovieRecordSchema.parse({
      ...sampleSummary,
      synopsis: "An architectural restorer documents a seafront theatre.",
      original_title: "Monsoon Meridian",
      cast: [
        PersonCreditSchema.parse({
          id: "per-1",
          name: "Aarav Menon",
          role_type: "cast",
          character_name: "Kabir",
          billing_order: 0,
        }),
      ],
      crew: [
        PersonCreditSchema.parse({
          id: "per-2",
          name: "Meera Nair",
          role_type: "crew",
          job: "Director",
          department: "Directing",
        }),
      ],
      media: [
        MovieMediaSchema.parse({
          id: "med-1",
          kind: "trailer",
          url: "https://example.invalid/trailer",
          title: "Official Teaser (Sample)",
          is_primary: true,
        }),
      ],
      external_ids: {
        tmdb_id: 12345,
        imdb_id: null,
      },
    });

    expect(MovieDetailSchema.parse(detail).cast[0]?.name).toBe("Aarav Menon");
    expect(detail.crew[0]?.job).toBe("Director");
    expect(detail.media[0]?.kind).toBe("trailer");
  });

  it("validates MovieListResponse pagination and rejects malformed data", () => {
    const list = MovieListResponseSchema.parse({
      items: [sampleSummary],
      pagination: {
        page: 1,
        page_size: 12,
        total_items: 1,
        total_pages: 1,
        has_next: false,
        has_previous: false,
      },
      data_source: "fixture",
      attribution: {
        provider: "fixture",
        required: false,
        commercial_cleared: true,
      },
    });
    expect(list.items).toHaveLength(1);

    expect(() => CanonicalSlugSchema.parse("../etc/passwd")).toThrow();
    expect(() =>
      GenreSchema.parse({ id: "", slug: "Bad Slug", name: "" })
    ).toThrow();
    expect(() =>
      MovieSummarySchema.parse({
        ...sampleSummary,
        release_date: "20-11-2026",
      })
    ).toThrow();
    expect(() =>
      MovieDetailSchema.parse({
        ...sampleSummary,
        // missing required synopsis
      })
    ).toThrow();
  });
});

describe("VISTACINÉ Phase 3 city and geographical contracts", () => {
  const sampleCity = {
    id: "city-mumbai",
    slug: "mumbai",
    name: "Mumbai",
    country: { id: "country-in", iso_code: "IN", name: "India" },
    state: { id: "state-mh", code: "MH", name: "Maharashtra" },
    latitude: 19.07609,
    longitude: 72.877426,
    iana_timezone: "Asia/Kolkata",
    is_active: true,
    data_source: "fixture",
    is_sample_fixture: true,
    attribution: {
      provider: "fixture",
      required: false,
      commercial_cleared: true,
    },
  };

  it("validates Country, StateRegion, City, and CityListResponse payloads", () => {
    expect(IsoCountryCodeSchema.parse("IN")).toBe("IN");
    expect(CountrySchema.parse(sampleCity.country).name).toBe("India");
    expect(StateRegionSchema.parse(sampleCity.state).code).toBe("MH");
    expect(IanaTimezoneSchema.parse("Europe/London")).toBe("Europe/London");

    const parsedCity = CitySchema.parse(sampleCity);
    expect(parsedCity.slug).toBe("mumbai");

    const parsedWithoutState = CitySchema.parse({
      ...sampleCity,
      state: null,
    });
    expect(parsedWithoutState.state).toBeNull();

    const list = CityListResponseSchema.parse({
      items: [sampleCity],
      pagination: {
        page: 1,
        page_size: 20,
        total_items: 1,
        total_pages: 1,
        has_next: false,
        has_previous: false,
      },
      data_source: "fixture",
      attribution: {
        provider: "fixture",
        required: false,
        commercial_cleared: true,
      },
    });
    expect(list.items).toHaveLength(1);
  });

  it("rejects fixed offsets, invalid country codes, and out-of-range coordinates", () => {
    expect(() => IanaTimezoneSchema.parse("+05:30")).toThrow();
    expect(() => IanaTimezoneSchema.parse("UTC+5")).toThrow();
    expect(() => IanaTimezoneSchema.parse("Etc/GMT+5")).toThrow();
    expect(() => IsoCountryCodeSchema.parse("in")).toThrow();
    expect(() => IsoCountryCodeSchema.parse("IND")).toThrow();
    expect(() =>
      CitySchema.parse({ ...sampleCity, latitude: 95 })
    ).toThrow();
    expect(() =>
      CitySchema.parse({ ...sampleCity, longitude: -190 })
    ).toThrow();
    expect(() =>
      CitySchema.parse({ ...sampleCity, slug: "../mumbai" })
    ).toThrow();
  });
});

describe("VISTACINÉ Phase 3 Milestone 2 cinema chain & venue contracts", () => {
  const sampleCity = {
    id: "city-mumbai",
    slug: "mumbai",
    name: "Mumbai",
    country: { id: "country-in", iso_code: "IN", name: "India" },
    state: { id: "state-mh", code: "MH", name: "Maharashtra" },
    latitude: 19.07609,
    longitude: 72.877426,
    iana_timezone: "Asia/Kolkata",
    is_active: true,
    data_source: "operator",
    is_sample_fixture: false,
  };

  const sampleChain = {
    id: "chain-01",
    slug: "vistacine-cinemas",
    name: "VISTACINÉ Cinemas",
    legal_name: "Vistacine Exhibition Pvt Ltd",
    website_url: "https://vistacine.example.com",
    headquarters_country: sampleCity.country,
    is_active: true,
    data_source: "operator",
    is_sample_fixture: false,
  };

  const sampleVenueSummary = {
    id: "venue-01",
    slug: "vistacine-palais-colaba",
    name: "VISTACINÉ Palais Colaba",
    operating_status: "active",
    city: sampleCity,
    chain: sampleChain,
    is_independent: false,
    district: "South Mumbai",
    address_line1: "Heritage Promenade, Colaba",
    latitude: 18.9067,
    longitude: 72.8147,
    iana_timezone: "Asia/Kolkata",
    image_url: "/cinemas/palais-colaba.svg",
    signature_feature: "Restored Art Deco foyer",
    supported_formats: [{ format_code: "imax", display_name: "IMAX" }],
    facilities: [
      {
        facility_code: "wheelchair_access",
        display_name: "Wheelchair Access",
        details: "Step-free lift access",
        is_accessible_feature: true,
      },
    ],
    data_source: "operator",
    external_provider: "operator",
    is_sample_fixture: false,
    last_synced_at: "2026-12-19T12:00:00Z",
  };

  it("validates CinemaChain, VenueDetail, and VenueListResponse payloads", () => {
    expect(VenueOperatingStatusSchema.options).toEqual([
      "active",
      "coming_soon",
      "temporarily_closed",
      "inactive",
    ]);
    expect(ExhibitionFormatCodeSchema.options).toContain("imax");
    expect(VenueFacilityCodeSchema.options).toContain("wheelchair_access");

    expect(CinemaChainSchema.parse(sampleChain).slug).toBe("vistacine-cinemas");
    expect(
      CinemaChainListResponseSchema.parse({
        items: [sampleChain],
        pagination: {
          page: 1,
          page_size: 20,
          total_items: 1,
          total_pages: 1,
          has_next: false,
          has_previous: false,
        },
        data_source: "operator",
        attribution: {
          provider: "operator",
          required: false,
          commercial_cleared: true,
        },
      }).items
    ).toHaveLength(1);

    const independentDetail = VenueDetailSchema.parse({
      ...sampleVenueSummary,
      chain: null,
      is_independent: true,
      address_line2: "Level 2",
      postal_code: "400005",
      phone_number: "+91-22-5550-0100",
      website_url: "https://vistacine.example.com/venues/colaba",
    });
    expect(independentDetail.is_independent).toBe(true);

    const list = VenueListResponseSchema.parse({
      items: [sampleVenueSummary],
      pagination: {
        page: 1,
        page_size: 20,
        total_items: 1,
        total_pages: 1,
        has_next: false,
        has_previous: false,
      },
      data_source: "operator",
      attribution: {
        provider: "operator",
        required: false,
        commercial_cleared: true,
      },
    });
    expect(list.items[0]?.supported_formats[0]?.format_code).toBe("imax");
  });

  it("rejects invalid statuses, unsupported formats, and fixed timezone offsets", () => {
    expect(() =>
      VenueDetailSchema.parse({
        ...sampleVenueSummary,
        operating_status: "permanently_deleted",
      })
    ).toThrow();
    expect(() =>
      VenueDetailSchema.parse({
        ...sampleVenueSummary,
        iana_timezone: "+05:30",
      })
    ).toThrow();
    expect(() =>
      VenueDetailSchema.parse({
        ...sampleVenueSummary,
        supported_formats: [{ format_code: "hologram_9d", display_name: "9D" }],
      })
    ).toThrow();
  });
});

describe("VISTACINÉ Phase 3 Milestone 3 auditorium & seating contracts", () => {
  const sampleSeat = {
    id: "seat-a01",
    seat_code: "A-01",
    row_label: "A",
    seat_number: 1,
    row_index: 0,
    col_index: 0,
    section: "orchestra",
    seat_category: "accessible",
    is_accessible: true,
    companion_seat_code: "A-02",
    is_aisle_left: true,
    is_aisle_right: false,
    is_active: true,
  };

  const sampleAuditoriumSummary = {
    id: "audi-01",
    venue_id: "venue-01",
    venue_slug: "vistacine-palais-colaba",
    slug: "screen-1",
    screen_number: 1,
    name: "Screen 1 · IMAX",
    primary_format: "imax",
    operating_status: "active",
    declared_capacity: 1,
    layout_rows: 1,
    layout_columns: 2,
    has_balcony: false,
    projection_system: "4K Dual Laser",
    audio_system: "IMAX 12-Channel",
    screen_width_meters: 22.5,
    capacity_summary: {
      declared_capacity: 1,
      total_physical_seats: 1,
      active_seats: 1,
      accessible_seats: 1,
      category_counts: { accessible: 1 },
      section_counts: { orchestra: 1 },
      is_capacity_consistent: true,
    },
    data_source: "operator",
    is_sample_fixture: false,
  };

  it("validates AuditoriumSection, Seat, AuditoriumDetail, and AuditoriumListResponse", () => {
    expect(AuditoriumSectionSchema.options).toEqual([
      "orchestra",
      "mezzanine",
      "balcony",
    ]);
    expect(SeatSchema.parse(sampleSeat).seat_code).toBe("A-01");

    const detail = AuditoriumDetailSchema.parse({
      ...sampleAuditoriumSummary,
      seats: [sampleSeat],
    });
    expect(detail.seats).toHaveLength(1);

    const list = AuditoriumListResponseSchema.parse({
      items: [sampleAuditoriumSummary],
      pagination: {
        page: 1,
        page_size: 20,
        total_items: 1,
        total_pages: 1,
        has_next: false,
        has_previous: false,
      },
      data_source: "operator",
      attribution: {
        provider: "operator",
        required: false,
        commercial_cleared: true,
      },
    });
    expect(list.items[0]?.screen_number).toBe(1);
  });

  it("rejects accessible seat without is_accessible=true and invalid seat codes", () => {
    expect(() =>
      SeatSchema.parse({ ...sampleSeat, is_accessible: false })
    ).toThrow();
    expect(() =>
      SeatSchema.parse({ ...sampleSeat, seat_code: "a1" })
    ).toThrow();
  });
});
