import type {
  AttributionInfo,
  Genre,
  MovieDetail,
  MovieListResponse,
  MovieSummary,
} from "@vistacine/contracts";
import type {
  CatalogFilterParams,
  CinemaVenueRecord,
  CityRecord,
  ExperienceFormatRecord,
  OfferPreviewRecord,
} from "./types";

export const FIXTURE_ATTRIBUTION: AttributionInfo = {
  provider: "fixture",
  required: false,
  notice:
    "Development fixture dataset. Not live theatre inventory or external metadata.",
  commercial_cleared: true,
};

export const SAMPLE_GENRES: readonly Genre[] = [
  { id: "genre-drama", slug: "drama", name: "Drama" },
  { id: "genre-mystery", slug: "mystery", name: "Mystery" },
  { id: "genre-thriller", slug: "thriller", name: "Thriller" },
  { id: "genre-neo-noir", slug: "neo-noir", name: "Neo-Noir" },
  { id: "genre-musical", slug: "musical", name: "Musical" },
  { id: "genre-sci-fi", slug: "sci-fi", name: "Sci-Fi" },
  { id: "genre-adventure", slug: "adventure", name: "Adventure" },
  { id: "genre-romance", slug: "romance", name: "Romance" },
  { id: "genre-period", slug: "period", name: "Period" },
];

const GENRE_MAP = Object.fromEntries(
  SAMPLE_GENRES.map((genre) => [genre.slug, genre])
) as Record<string, Genre>;

export const SAMPLE_CITIES: readonly CityRecord[] = [
  {
    slug: "mumbai",
    name: "Mumbai",
    regionLabel: "Maharashtra · Sample Fixture",
    isSampleFixture: true,
  },
  {
    slug: "new-delhi",
    name: "New Delhi",
    regionLabel: "NCR · Sample Fixture",
    isSampleFixture: true,
  },
  {
    slug: "bengaluru",
    name: "Bengaluru",
    regionLabel: "Karnataka · Sample Fixture",
    isSampleFixture: true,
  },
  {
    slug: "hyderabad",
    name: "Hyderabad",
    regionLabel: "Telangana · Sample Fixture",
    isSampleFixture: true,
  },
  {
    slug: "pune",
    name: "Pune",
    regionLabel: "Maharashtra · Sample Fixture",
    isSampleFixture: true,
  },
];

export const SAMPLE_MOVIES: readonly MovieDetail[] = [
  {
    id: "mov-sample-01",
    slug: "monsoon-meridian",
    title: "Monsoon Meridian",
    original_title: "Monsoon Meridian",
    tagline: "Across coastal rails, memory keeps its own schedule.",
    synopsis:
      "Sample fixture synopsis: An architectural restorer returns to a harbour town before the first rains to document a vanished seafront theatre before redevelopment.",
    language: "Hindi / English",
    genres: [GENRE_MAP["drama"]!, GENRE_MAP["mystery"]!],
    runtime_minutes: 138,
    certification: "UA",
    release_date: null,
    release_label: "Sample Fixture · Now Showing",
    status: "now_showing",
    poster_url: "/posters/monsoon-meridian.svg",
    backdrop_url: "/cinemas/hero-stage.svg",
    formats: ["Standard 2D", "VISTACINÉ Luxe"],
    cities: ["mumbai", "new-delhi", "bengaluru", "pune"],
    featured_in_hero: true,
    data_source: "fixture",
    is_sample_fixture: true,
    attribution: FIXTURE_ATTRIBUTION,
    cast: [
      {
        id: "per-fixture-01",
        name: "Aarav Menon",
        role_type: "cast",
        character_name: "Kabir Deshmukh",
        billing_order: 0,
      },
      {
        id: "per-fixture-02",
        name: "Tara Kulkarni",
        role_type: "cast",
        character_name: "Nandini Rao",
        billing_order: 1,
      },
    ],
    crew: [
      {
        id: "per-fixture-03",
        name: "Meera Nair",
        role_type: "crew",
        job: "Director",
        department: "Directing",
      },
    ],
    media: [
      {
        id: "med-fixture-01",
        kind: "poster",
        url: "/posters/monsoon-meridian.svg",
        title: "Primary Poster (Sample)",
        aspect_ratio: "2:3",
        is_primary: true,
      },
      {
        id: "med-fixture-02",
        kind: "backdrop",
        url: "/cinemas/hero-stage.svg",
        title: "Stage Backdrop (Sample)",
        aspect_ratio: "16:9",
        is_primary: true,
      },
    ],
  },
  {
    id: "mov-sample-02",
    slug: "glass-nocturne",
    title: "Glass Nocturne",
    original_title: "Glass Nocturne",
    tagline:
      "A sound engineer uncovers an acoustic anomaly inside a brutalist hall.",
    synopsis:
      "Sample fixture synopsis: Over three sleepless nights in a metropolitan observatory, an acoustician traces a resonant signal hidden in archival vinyl masters.",
    language: "English",
    genres: [GENRE_MAP["thriller"]!, GENRE_MAP["neo-noir"]!],
    runtime_minutes: 124,
    certification: "UA",
    release_date: null,
    release_label: "Sample Fixture · Now Showing",
    status: "now_showing",
    poster_url: "/posters/glass-nocturne.svg",
    backdrop_url: "/cinemas/atelier-indiranagar.svg",
    formats: ["Standard 2D", "Large Format (Illustrative)"],
    cities: ["mumbai", "bengaluru", "hyderabad"],
    featured_in_hero: true,
    data_source: "fixture",
    is_sample_fixture: true,
    attribution: FIXTURE_ATTRIBUTION,
    cast: [
      {
        id: "per-fixture-04",
        name: "Rohan Bedi",
        role_type: "cast",
        character_name: "Vikram Sethi",
        billing_order: 0,
      },
    ],
    crew: [
      {
        id: "per-fixture-05",
        name: "Devika Sen",
        role_type: "crew",
        job: "Director",
        department: "Directing",
      },
    ],
    media: [
      {
        id: "med-fixture-03",
        kind: "poster",
        url: "/posters/glass-nocturne.svg",
        title: "Primary Poster (Sample)",
        aspect_ratio: "2:3",
        is_primary: true,
      },
    ],
  },
  {
    id: "mov-sample-03",
    slug: "bombay-rhapsody",
    title: "Bombay Rhapsody",
    original_title: "Bombay Rhapsody",
    tagline:
      "Three generations of orchestral arrangers share one final recording session.",
    synopsis:
      "Sample fixture synopsis: Set inside an Art Deco studio, a celebrated composer reunites estranged session musicians for an unforgettable nocturnal suite.",
    language: "Hindi",
    genres: [GENRE_MAP["musical"]!, GENRE_MAP["drama"]!],
    runtime_minutes: 146,
    certification: "U",
    release_date: null,
    release_label: "Sample Fixture · Now Showing",
    status: "now_showing",
    poster_url: "/posters/bombay-rhapsody.svg",
    backdrop_url: "/cinemas/palais-colaba.svg",
    formats: ["Standard 2D", "VISTACINÉ Luxe"],
    cities: ["mumbai", "new-delhi", "pune"],
    featured_in_hero: true,
    data_source: "fixture",
    is_sample_fixture: true,
    attribution: FIXTURE_ATTRIBUTION,
    cast: [
      {
        id: "per-fixture-06",
        name: "Zoya Irani",
        role_type: "cast",
        character_name: "Meher Wadia",
        billing_order: 0,
      },
    ],
    crew: [
      {
        id: "per-fixture-07",
        name: "Farhan Merchant",
        role_type: "crew",
        job: "Director",
        department: "Directing",
      },
    ],
    media: [
      {
        id: "med-fixture-04",
        kind: "poster",
        url: "/posters/bombay-rhapsody.svg",
        title: "Primary Poster (Sample)",
        aspect_ratio: "2:3",
        is_primary: true,
      },
    ],
  },
  {
    id: "mov-sample-04",
    slug: "solar-archive",
    title: "Solar Archive",
    original_title: "Solar Archive",
    tagline:
      "Orbiting telemetry carries the last analog film reel from deep space.",
    synopsis:
      "Sample fixture synopsis: An international flight-dynamics team races against solar interference to reconstruct photographic plates from a decommissioned probe.",
    language: "Tamil / English",
    genres: [GENRE_MAP["sci-fi"]!, GENRE_MAP["adventure"]!],
    runtime_minutes: 152,
    certification: "UA",
    release_date: null,
    release_label: "Sample Fixture · Now Showing",
    status: "now_showing",
    poster_url: "/posters/solar-archive.svg",
    backdrop_url: "/cinemas/imperial-chanakya.svg",
    formats: ["Large Format (Illustrative)", "VISTACINÉ Luxe"],
    cities: ["bengaluru", "hyderabad", "mumbai", "new-delhi"],
    featured_in_hero: true,
    data_source: "fixture",
    is_sample_fixture: true,
    attribution: FIXTURE_ATTRIBUTION,
    cast: [
      {
        id: "per-fixture-08",
        name: "Karthik Subramanian",
        role_type: "cast",
        character_name: "Dr. Arjun Sundaram",
        billing_order: 0,
      },
    ],
    crew: [
      {
        id: "per-fixture-09",
        name: "Ananya Krishnan",
        role_type: "crew",
        job: "Director",
        department: "Directing",
      },
    ],
    media: [
      {
        id: "med-fixture-05",
        kind: "poster",
        url: "/posters/solar-archive.svg",
        title: "Primary Poster (Sample)",
        aspect_ratio: "2:3",
        is_primary: true,
      },
    ],
  },
  {
    id: "mov-sample-05",
    slug: "velvet-horizon",
    title: "Velvet Horizon",
    original_title: "Velvet Horizon",
    tagline: "Two cartographers map an unrecorded valley across shifting seasons.",
    synopsis:
      "Sample fixture synopsis: A quiet character study following a botanical illustrator and a surveyor charting high-altitude tea estates.",
    language: "Malayalam",
    genres: [GENRE_MAP["drama"]!, GENRE_MAP["romance"]!],
    runtime_minutes: null,
    certification: null,
    release_date: null,
    release_label: "Sample Fixture · Upcoming Window",
    status: "coming_soon",
    poster_url: "/posters/velvet-horizon.svg",
    backdrop_url: null,
    formats: ["Standard 2D"],
    cities: ["bengaluru", "mumbai"],
    featured_in_hero: false,
    data_source: "fixture",
    is_sample_fixture: true,
    attribution: FIXTURE_ATTRIBUTION,
    cast: [],
    crew: [],
    media: [
      {
        id: "med-fixture-06",
        kind: "poster",
        url: "/posters/velvet-horizon.svg",
        title: "Primary Poster (Sample)",
        aspect_ratio: "2:3",
        is_primary: true,
      },
    ],
  },
  {
    id: "mov-sample-06",
    slug: "amber-overture",
    title: "Amber Overture",
    original_title: "Amber Overture",
    tagline: "When the curtain rises, every alibi in the opera house shifts.",
    synopsis:
      "Sample fixture synopsis: On opening night of a restored heritage stage, a stage manager pieces together a missing score and a decades-old rivalry.",
    language: "English / Hindi",
    genres: [GENRE_MAP["mystery"]!, GENRE_MAP["period"]!],
    runtime_minutes: null,
    certification: null,
    release_date: null,
    release_label: "Sample Fixture · Upcoming Window",
    status: "coming_soon",
    poster_url: "/posters/amber-overture.svg",
    backdrop_url: null,
    formats: ["VISTACINÉ Luxe", "Standard 2D"],
    cities: ["new-delhi", "mumbai", "pune"],
    featured_in_hero: false,
    data_source: "fixture",
    is_sample_fixture: true,
    attribution: FIXTURE_ATTRIBUTION,
    cast: [],
    crew: [],
    media: [
      {
        id: "med-fixture-07",
        kind: "poster",
        url: "/posters/amber-overture.svg",
        title: "Primary Poster (Sample)",
        aspect_ratio: "2:3",
        is_primary: true,
      },
    ],
  },
];

export const SAMPLE_CINEMAS: readonly CinemaVenueRecord[] = [
  {
    id: "cin-sample-01",
    slug: "vistacine-palais-colaba",
    name: "VISTACINÉ Palais Colaba",
    citySlug: "mumbai",
    cityName: "Mumbai",
    district: "South Mumbai",
    addressSample: "Sample Address · Heritage Promenade, Colaba, Mumbai",
    auditoriumCount: 6,
    formats: ["Standard 2D", "VISTACINÉ Luxe", "Large Format (Illustrative)"],
    accessibilityNotes: [
      "Step-free elevator access to all auditoriums",
      "Dedicated wheelchair & companion seating bays",
      "Assistive listening loop available",
    ],
    signatureFeature: "Restored Art Deco foyer with private lounge seating",
    imageUrl: "/cinemas/palais-colaba.svg",
    isSampleFixture: true,
  },
  {
    id: "cin-sample-02",
    slug: "vistacine-atelier-indiranagar",
    name: "VISTACINÉ Atelier Indiranagar",
    citySlug: "bengaluru",
    cityName: "Bengaluru",
    district: "Indiranagar",
    addressSample: "Sample Address · 100 Feet Corridor, Indiranagar, Bengaluru",
    auditoriumCount: 5,
    formats: ["Standard 2D", "VISTACINÉ Luxe"],
    accessibilityNotes: [
      "Step-free level entry and wide aisle corridors",
      "Tactile wayfinding signage in lobby",
    ],
    signatureFeature: "Acoustic timber-baffled auditoriums with recliner suites",
    imageUrl: "/cinemas/atelier-indiranagar.svg",
    isSampleFixture: true,
  },
  {
    id: "cin-sample-03",
    slug: "vistacine-imperial-chanakya",
    name: "VISTACINÉ Imperial Chanakya",
    citySlug: "new-delhi",
    cityName: "New Delhi",
    district: "Chanakyapuri",
    addressSample: "Sample Address · Diplomatic Enclave Avenue, New Delhi",
    auditoriumCount: 7,
    formats: ["Standard 2D", "VISTACINÉ Luxe", "Large Format (Illustrative)"],
    accessibilityNotes: [
      "Accessible parking bay & direct lift lobby",
      "Companion seating integrated across mid-row tiers",
    ],
    signatureFeature: "Dual-balcony flagship screening hall",
    imageUrl: "/cinemas/imperial-chanakya.svg",
    isSampleFixture: true,
  },
  {
    id: "cin-sample-04",
    slug: "vistacine-jubilee-observatory",
    name: "VISTACINÉ Jubilee Observatory",
    citySlug: "hyderabad",
    cityName: "Hyderabad",
    district: "Jubilee Hills",
    addressSample: "Sample Address · Road No. 45 Ridge, Jubilee Hills, Hyderabad",
    auditoriumCount: 6,
    formats: ["Standard 2D", "Large Format (Illustrative)"],
    accessibilityNotes: [
      "Wheelchair-accessible concourse and restrooms",
      "Closed-caption receiver support on request",
    ],
    signatureFeature: "Curved high-contrast projection hall",
    imageUrl: "/cinemas/atelier-indiranagar.svg",
    isSampleFixture: true,
  },
  {
    id: "cin-sample-05",
    slug: "vistacine-koregaon-salon",
    name: "VISTACINÉ Koregaon Salon",
    citySlug: "pune",
    cityName: "Pune",
    district: "Koregaon Park",
    addressSample: "Sample Address · North Main Lane, Koregaon Park, Pune",
    auditoriumCount: 4,
    formats: ["Standard 2D", "VISTACINÉ Luxe"],
    accessibilityNotes: [
      "Zero-threshold lobby and auditorium entry",
      "Accessible companion bays in Row D",
    ],
    signatureFeature: "Intimate boutique screening rooms for curated cinema",
    imageUrl: "/cinemas/palais-colaba.svg",
    isSampleFixture: true,
  },
];

export const ILLUSTRATIVE_FORMATS: readonly ExperienceFormatRecord[] = [
  {
    id: "fmt-standard",
    name: "Standard Auditorium",
    tier: "Standard",
    summary:
      "Calibrated laser projection, balanced stadium sightlines, and plush acoustic seating designed for effortless everyday cinema.",
    technicalNote:
      "Illustrative category · Final auditorium specs depend on venue inventory (Phase 3).",
    isIllustrative: true,
  },
  {
    id: "fmt-luxe",
    name: "VISTACINÉ Luxe",
    tier: "Premium",
    summary:
      "Generous row pitch, supple recliner seating, muted bronze reading lamps, and in-lounge artisanal concessions.",
    technicalNote:
      "Illustrative category · Planned seat tiers: Premium, Recliner & Couple.",
    isIllustrative: true,
  },
  {
    id: "fmt-large",
    name: "IMAX & Large Format",
    tier: "Large Format",
    summary:
      "Monumental curved screen geometry and multi-channel spatial sound tailored for sweeping spectacle.",
    technicalNote:
      "Illustrative format category until authorized operator venue inventory is connected.",
    isIllustrative: true,
  },
  {
    id: "fmt-salon",
    name: "Directors' Salon",
    tier: "Boutique",
    summary:
      "Intimate screening salons crafted for film retrospectives, regional premieres, and curated Q&A evenings.",
    technicalNote:
      "Illustrative category · Curated programming planned in Phase 2/3.",
    isIllustrative: true,
  },
];

export const ILLUSTRATIVE_OFFERS: readonly OfferPreviewRecord[] = [
  {
    id: "offer-matinee",
    title: "Weekday Matinée Salon",
    category: "Programming Preview",
    summary:
      "Planned preferred pricing for afternoon screenings across Standard and VISTACINÉ Luxe auditoriums.",
    availabilityNote:
      "Illustrative preview · Live promotional pricing activates in Phase 6.",
    isIllustrative: true,
  },
  {
    id: "offer-patron",
    title: "VISTACINÉ Patron Circle",
    category: "Membership Preview",
    summary:
      "Early access to festival retrospectives, premiere invitations, and complimentary lounge refreshments.",
    availabilityNote:
      "Illustrative preview · Account membership launches in Phase 6.",
    isIllustrative: true,
  },
  {
    id: "offer-pair",
    title: "Evening Pair & Concessions",
    category: "Dining Preview",
    summary:
      "Curated pair seating paired with artisanal popcorn and specialty single-origin beverages.",
    availabilityNote:
      "Illustrative preview · F&B cart integration arrives in Phase 5.",
    isIllustrative: true,
  },
];

export function filterMovies<T extends MovieSummary>(
  movies: readonly T[],
  params: CatalogFilterParams = {}
): T[] {
  const normalizedQuery = params.query?.trim().toLowerCase() ?? "";
  const normalizedLanguage = params.language?.trim().toLowerCase() ?? "";
  const normalizedGenre = params.genre?.trim().toLowerCase() ?? "";
  const normalizedCity = params.citySlug?.trim().toLowerCase() ?? "";

  return movies.filter((movie) => {
    if (params.status && movie.status !== params.status) {
      return false;
    }

    if (
      normalizedCity &&
      normalizedCity !== "all" &&
      !movie.cities.includes(normalizedCity)
    ) {
      return false;
    }

    if (
      normalizedLanguage &&
      normalizedLanguage !== "all" &&
      !movie.language.toLowerCase().includes(normalizedLanguage)
    ) {
      return false;
    }

    if (
      normalizedGenre &&
      normalizedGenre !== "all" &&
      !movie.genres.some(
        (genre) =>
          genre.slug.toLowerCase() === normalizedGenre ||
          genre.name.toLowerCase() === normalizedGenre
      )
    ) {
      return false;
    }

    if (normalizedQuery) {
      const searchable = [
        movie.title,
        movie.tagline ?? "",
        movie.language,
        ...movie.genres.map((g) => g.name),
        ...movie.formats,
      ]
        .join(" ")
        .toLowerCase();
      if (!searchable.includes(normalizedQuery)) {
        return false;
      }
    }

    return true;
  });
}

export function buildFixtureMovieListResponse(
  params: CatalogFilterParams = {}
): MovieListResponse {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.max(1, Math.min(100, params.pageSize ?? 20));
  const filtered = filterMovies(SAMPLE_MOVIES, params);
  const totalItems = filtered.length;
  const totalPages = totalItems > 0 ? Math.ceil(totalItems / pageSize) : 0;
  const start = (page - 1) * pageSize;

  return {
    items: filtered.slice(start, start + pageSize),
    pagination: {
      page,
      page_size: pageSize,
      total_items: totalItems,
      total_pages: totalPages,
      has_next: page < totalPages,
      has_previous: page > 1 && totalPages > 0,
    },
    data_source: "fixture",
    attribution: FIXTURE_ATTRIBUTION,
  };
}

export const fixtureCatalogRepository = {
  listMovies(params?: CatalogFilterParams): MovieDetail[] {
    return filterMovies(SAMPLE_MOVIES, params);
  },
  listMoviesResponse(params?: CatalogFilterParams): MovieListResponse {
    return buildFixtureMovieListResponse(params);
  },
  getMovieBySlug(slug: string): MovieDetail | undefined {
    return SAMPLE_MOVIES.find((movie) => movie.slug === slug);
  },
  listGenres(): Genre[] {
    return [...SAMPLE_GENRES];
  },
  listCities(): CityRecord[] {
    return [...SAMPLE_CITIES];
  },
  listCinemas(citySlug?: string): CinemaVenueRecord[] {
    if (!citySlug || citySlug === "all") {
      return [...SAMPLE_CINEMAS];
    }
    return SAMPLE_CINEMAS.filter((cinema) => cinema.citySlug === citySlug);
  },
  listExperienceFormats(): ExperienceFormatRecord[] {
    return [...ILLUSTRATIVE_FORMATS];
  },
  listOffers(): OfferPreviewRecord[] {
    return [...ILLUSTRATIVE_OFFERS];
  },
};
