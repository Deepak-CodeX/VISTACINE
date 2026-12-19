import { describe, expect, it, vi } from "vitest";
import { ZodError } from "zod";
import { ApiClientError, createApiClient } from "../src/index";

const sampleSummaryPayload = {
  id: "mov-sample-01",
  slug: "monsoon-meridian",
  title: "Monsoon Meridian",
  tagline: "Across coastal rails, memory keeps its own schedule.",
  language: "Hindi / English",
  genres: [{ id: "g-drama", slug: "drama", name: "Drama" }],
  runtime_minutes: 138,
  certification: "UA",
  release_date: "2026-11-20",
  release_label: "Sample Fixture · Now Showing",
  status: "now_showing",
  poster_url: "/posters/monsoon-meridian.svg",
  backdrop_url: "/cinemas/hero-stage.svg",
  formats: ["Standard 2D"],
  cities: ["mumbai"],
  featured_in_hero: true,
  data_source: "fixture",
  is_sample_fixture: true,
};

describe("VistacineApiClient", () => {
  it("parses valid health check responses", async () => {
    const mockFetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          status: "ok",
          service: "vistacine-api",
          version: "0.1.0",
          environment: "test",
          timestamp: "2026-12-02T00:00:00Z",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    ) as unknown as typeof fetch;

    const client = createApiClient({
      baseUrl: "http://localhost:8000/",
      fetchImpl: mockFetch,
    });

    const health = await client.getHealth();
    expect(health.status).toBe("ok");
    expect(mockFetch).toHaveBeenCalledWith(
      "http://localhost:8000/health",
      expect.objectContaining({ headers: expect.any(Object) })
    );
  });

  it("serializes filters/pagination in listMovies() and validates the response", async () => {
    const mockFetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          items: [sampleSummaryPayload],
          pagination: {
            page: 2,
            page_size: 10,
            total_items: 15,
            total_pages: 2,
            has_next: false,
            has_previous: true,
          },
          data_source: "fixture",
          attribution: {
            provider: "fixture",
            required: false,
            notice: "Sample fixture data.",
            commercial_cleared: true,
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    ) as unknown as typeof fetch;

    const client = createApiClient({
      baseUrl: "http://localhost:8000",
      fetchImpl: mockFetch,
    });

    const response = await client.listMovies({
      status: "now_showing",
      query: "Monsoon",
      genre: "drama",
      language: "all",
      city: "mumbai",
      page: 2,
      pageSize: 10,
    });

    expect(response.items[0]?.slug).toBe("monsoon-meridian");
    expect(response.pagination.has_previous).toBe(true);

    const calledUrl = (mockFetch as ReturnType<typeof vi.fn>).mock
      .calls[0]?.[0] as string;
    expect(calledUrl).toContain("/api/v1/movies?");
    expect(calledUrl).toContain("status=now_showing");
    expect(calledUrl).toContain("q=Monsoon");
    expect(calledUrl).toContain("genre=drama");
    expect(calledUrl).toContain("city=mumbai");
    expect(calledUrl).toContain("page=2");
    expect(calledUrl).toContain("page_size=10");
    expect(calledUrl).not.toContain("language=all");
  });

  it("fetches and validates movie details in getMovieBySlug() and rejects unsafe slugs", async () => {
    const mockFetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          ...sampleSummaryPayload,
          synopsis: "A seafront cinema architectural chronicle.",
          cast: [],
          crew: [],
          media: [],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    ) as unknown as typeof fetch;

    const client = createApiClient({
      baseUrl: "http://localhost:8000",
      fetchImpl: mockFetch,
    });

    const detail = await client.getMovieBySlug("monsoon-meridian");
    expect(detail.synopsis).toContain("seafront cinema");
    expect(mockFetch).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/movies/monsoon-meridian",
      expect.any(Object)
    );

    await expect(client.getMovieBySlug("../admin")).rejects.toMatchObject({
      name: "ApiClientError",
      status: 400,
      code: "INVALID_SLUG",
    });
  });

  it("validates listGenres() and rejects invalid pagination or malformed server payloads", async () => {
    const mockFetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          items: [{ id: "g-1", slug: "drama", name: "Drama" }],
          data_source: "fixture",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    ) as unknown as typeof fetch;

    const client = createApiClient({
      baseUrl: "http://localhost:8000",
      fetchImpl: mockFetch,
    });

    const genres = await client.listGenres();
    expect(genres.items[0]?.name).toBe("Drama");

    await expect(
      client.listMovies({ page: 0 })
    ).rejects.toMatchObject({
      name: "ApiClientError",
      status: 400,
      code: "INVALID_QUERY_PARAMS",
    });

    const badPayloadFetch = vi.fn(async () =>
      new Response(JSON.stringify({ items: "invalid" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    ) as unknown as typeof fetch;

    const badClient = createApiClient({
      baseUrl: "http://localhost:8000",
      fetchImpl: badPayloadFetch,
    });

    await expect(badClient.listGenres()).rejects.toBeInstanceOf(ZodError);
  });

  it("raises typed ApiClientError on structured and unstructured error responses", async () => {
    const structuredFetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          code: "MOVIE_NOT_FOUND",
          message: "Movie not found.",
          request_id: "req-404",
        }),
        { status: 404, headers: { "Content-Type": "application/json" } }
      )
    ) as unknown as typeof fetch;

    const client = createApiClient({
      baseUrl: "http://localhost:8000",
      fetchImpl: structuredFetch,
    });

    await expect(client.getMovieBySlug("missing-film")).rejects.toMatchObject({
      name: "ApiClientError",
      status: 404,
      code: "MOVIE_NOT_FOUND",
      requestId: "req-404",
    } satisfies Partial<ApiClientError>);

    const plainFetch = vi.fn(async () =>
      new Response("Upstream Gateway Timeout", { status: 504 })
    ) as unknown as typeof fetch;

    const client2 = createApiClient({
      baseUrl: "http://localhost:8000",
      fetchImpl: plainFetch,
    });

    await expect(client2.listMovies()).rejects.toMatchObject({
      name: "ApiClientError",
      status: 504,
      code: "API_ERROR",
    } satisfies Partial<ApiClientError>);
  });

  it("serializes filters/pagination in listCities() and validates getCityBySlug()", async () => {
    const sampleCityPayload = {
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

    const mockFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/v1/cities/mumbai")) {
        return new Response(JSON.stringify(sampleCityPayload), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      return new Response(
        JSON.stringify({
          items: [sampleCityPayload],
          pagination: {
            page: 1,
            page_size: 10,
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
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }) as unknown as typeof fetch;

    const client = createApiClient({
      baseUrl: "http://localhost:8000",
      fetchImpl: mockFetch,
    });

    const listed = await client.listCities({
      query: "Mumbai",
      country: "in",
      state: "MH",
      timezone: "Asia/Kolkata",
      activeOnly: false,
      page: 1,
      pageSize: 10,
    });
    expect(listed.items[0]?.slug).toBe("mumbai");
    expect(mockFetch).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/cities?q=Mumbai&country=IN&state=MH&timezone=Asia%2FKolkata&active_only=false&page=1&page_size=10",
      expect.any(Object)
    );

    const detail = await client.getCityBySlug("mumbai");
    expect(detail.iana_timezone).toBe("Asia/Kolkata");

    await expect(client.getCityBySlug("Invalid Slug!")).rejects.toMatchObject({
      name: "ApiClientError",
      status: 400,
      code: "INVALID_SLUG",
    } satisfies Partial<ApiClientError>);

    await expect(
      client.listCities({ country: "INDIA" })
    ).rejects.toMatchObject({
      name: "ApiClientError",
      status: 400,
      code: "INVALID_QUERY_PARAMS",
    } satisfies Partial<ApiClientError>);
  });

  it("serializes filters in listChains/listVenues and validates detail responses", async () => {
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
    const sampleVenue = {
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
          details: "Step-free lifts",
          is_accessible_feature: true,
        },
      ],
      data_source: "operator",
      external_provider: "operator",
      is_sample_fixture: false,
      last_synced_at: "2026-12-19T12:00:00Z",
    };

    const mockFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/v1/chains/vistacine-cinemas")) {
        return new Response(JSON.stringify(sampleChain), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (url.includes("/api/v1/chains")) {
        return new Response(
          JSON.stringify({
            items: [sampleChain],
            pagination: {
              page: 1,
              page_size: 10,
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
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.includes("/api/v1/venues/vistacine-palais-colaba")) {
        return new Response(
          JSON.stringify({
            ...sampleVenue,
            address_line2: "Level 2",
            postal_code: "400005",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(
        JSON.stringify({
          items: [sampleVenue],
          pagination: {
            page: 1,
            page_size: 10,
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
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }) as unknown as typeof fetch;

    const client = createApiClient({
      baseUrl: "http://localhost:8000",
      fetchImpl: mockFetch,
    });

    const chains = await client.listChains({ country: "in", activeOnly: true });
    expect(chains.items[0]?.slug).toBe("vistacine-cinemas");

    const chainDetail = await client.getChainBySlug("vistacine-cinemas");
    expect(chainDetail.name).toBe("VISTACINÉ Cinemas");

    const venues = await client.listVenues({
      city: "MUMBAI",
      country: "in",
      format: "imax",
      facility: "wheelchair_access",
      accessibleOnly: true,
      status: "active",
      page: 1,
      pageSize: 10,
    });
    expect(venues.items[0]?.slug).toBe("vistacine-palais-colaba");
    expect(mockFetch).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/venues?city=mumbai&country=IN&format=imax&facility=wheelchair_access&accessible_only=true&status=active&page=1&page_size=10",
      expect.any(Object)
    );

    const venueDetail = await client.getVenueBySlug("vistacine-palais-colaba");
    expect(venueDetail.postal_code).toBe("400005");

    await expect(
      client.listVenues({ chain: "vistacine-cinemas", independentOnly: true })
    ).rejects.toMatchObject({
      name: "ApiClientError",
      status: 400,
      code: "INVALID_QUERY_PARAMS",
    } satisfies Partial<ApiClientError>);

    await expect(client.getVenueBySlug("Invalid Slug!")).rejects.toMatchObject({
      name: "ApiClientError",
      status: 400,
      code: "INVALID_SLUG",
    } satisfies Partial<ApiClientError>);
  });

  it("serializes filters in listVenueAuditoriums and validates getVenueAuditorium()", async () => {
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

    const sampleAudiSummary = {
      id: "audi-01",
      venue_id: "venue-01",
      venue_slug: "vistacine-palais-colaba",
      slug: "screen-1",
      screen_number: 1,
      name: "Screen 1 · IMAX Hall",
      primary_format: "imax",
      operating_status: "active",
      declared_capacity: 1,
      layout_rows: 1,
      layout_columns: 2,
      has_balcony: true,
      projection_system: "4K Dual Laser",
      audio_system: "IMAX 12-Channel",
      screen_width_meters: 24.0,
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
      last_synced_at: "2026-12-20T00:30:00Z",
    };

    const mockFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/auditoriums/screen-1")) {
        return new Response(
          JSON.stringify({ ...sampleAudiSummary, seats: [sampleSeat] }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(
        JSON.stringify({
          items: [sampleAudiSummary],
          pagination: {
            page: 1,
            page_size: 10,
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
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }) as unknown as typeof fetch;

    const client = createApiClient({
      baseUrl: "http://localhost:8000",
      fetchImpl: mockFetch,
    });

    const list = await client.listVenueAuditoriums("vistacine-palais-colaba", {
      format: "imax",
      hasBalcony: true,
      accessibleOnly: true,
      page: 1,
      pageSize: 10,
    });
    expect(list.items[0]?.slug).toBe("screen-1");
    expect(mockFetch).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/venues/vistacine-palais-colaba/auditoriums?format=imax&has_balcony=true&accessible_only=true&page=1&page_size=10",
      expect.any(Object)
    );

    const detail = await client.getVenueAuditorium(
      "vistacine-palais-colaba",
      "screen-1"
    );
    expect(detail.seats[0]?.seat_code).toBe("A-01");

    await expect(
      client.getVenueAuditorium("vistacine-palais-colaba", "BAD SLUG!")
    ).rejects.toMatchObject({
      name: "ApiClientError",
      status: 400,
      code: "INVALID_SLUG",
    } satisfies Partial<ApiClientError>);
  });
});
