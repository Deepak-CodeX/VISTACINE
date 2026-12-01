import type {
  CatalogFilterParams,
  CatalogRepository,
  CinemaVenueRecord,
  CityRecord,
  ExperienceFormatRecord,
  MovieRecord,
  OfferPreviewRecord,
} from "./types";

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

export const SAMPLE_MOVIES: readonly MovieRecord[] = [
  {
    id: "mov-sample-01",
    slug: "monsoon-meridian",
    title: "Monsoon Meridian",
    tagline: "Across coastal rails, memory keeps its own schedule.",
    synopsis:
      "Sample fixture synopsis: An architectural restorer returns to a harbour town before the first rains to document a vanished seafront theatre before redevelopment.",
    language: "Hindi / English",
    genres: ["Drama", "Mystery"],
    runtimeMinutes: 138,
    certification: "UA",
    releaseLabel: "Sample Fixture · Now Showing",
    status: "now_showing",
    posterUrl: "/posters/monsoon-meridian.svg",
    formats: ["Standard 2D", "VISTACINÉ Luxe"],
    cities: ["mumbai", "new-delhi", "bengaluru", "pune"],
    featuredInHero: true,
    isSampleFixture: true,
  },
  {
    id: "mov-sample-02",
    slug: "glass-nocturne",
    title: "Glass Nocturne",
    tagline: "A sound engineer uncovers an acoustic anomaly inside a brutalist hall.",
    synopsis:
      "Sample fixture synopsis: Over three sleepless nights in a metropolitan observatory, an acoustician traces a resonant signal hidden in archival vinyl masters.",
    language: "English",
    genres: ["Thriller", "Neo-Noir"],
    runtimeMinutes: 124,
    certification: "UA",
    releaseLabel: "Sample Fixture · Now Showing",
    status: "now_showing",
    posterUrl: "/posters/glass-nocturne.svg",
    formats: ["Standard 2D", "Large Format (Illustrative)"],
    cities: ["mumbai", "bengaluru", "hyderabad"],
    featuredInHero: true,
    isSampleFixture: true,
  },
  {
    id: "mov-sample-03",
    slug: "bombay-rhapsody",
    title: "Bombay Rhapsody",
    tagline: "Three generations of orchestral arrangers share one final recording session.",
    synopsis:
      "Sample fixture synopsis: Set inside an Art Deco studio, a celebrated composer reunites estranged session musicians for an unforgettable nocturnal suite.",
    language: "Hindi",
    genres: ["Musical", "Drama"],
    runtimeMinutes: 146,
    certification: "U",
    releaseLabel: "Sample Fixture · Now Showing",
    status: "now_showing",
    posterUrl: "/posters/bombay-rhapsody.svg",
    formats: ["Standard 2D", "VISTACINÉ Luxe"],
    cities: ["mumbai", "new-delhi", "pune"],
    featuredInHero: true,
    isSampleFixture: true,
  },
  {
    id: "mov-sample-04",
    slug: "solar-archive",
    title: "Solar Archive",
    tagline: "Orbiting telemetry carries the last analog film reel from deep space.",
    synopsis:
      "Sample fixture synopsis: An international flight-dynamics team races against solar interference to reconstruct photographic plates from a decommissioned probe.",
    language: "Tamil / English",
    genres: ["Sci-Fi", "Adventure"],
    runtimeMinutes: 152,
    certification: "UA",
    releaseLabel: "Sample Fixture · Now Showing",
    status: "now_showing",
    posterUrl: "/posters/solar-archive.svg",
    formats: ["Large Format (Illustrative)", "VISTACINÉ Luxe"],
    cities: ["bengaluru", "hyderabad", "mumbai", "new-delhi"],
    featuredInHero: true,
    isSampleFixture: true,
  },
  {
    id: "mov-sample-05",
    slug: "velvet-horizon",
    title: "Velvet Horizon",
    tagline: "Two cartographers map an unrecorded valley across shifting seasons.",
    synopsis:
      "Sample fixture synopsis: A quiet character study following a botanical illustrator and a surveyor charting high-altitude tea estates.",
    language: "Malayalam",
    genres: ["Drama", "Romance"],
    runtimeMinutes: null,
    certification: null,
    releaseLabel: "Sample Fixture · Upcoming Window",
    status: "coming_soon",
    posterUrl: "/posters/velvet-horizon.svg",
    formats: ["Standard 2D"],
    cities: ["bengaluru", "mumbai"],
    isSampleFixture: true,
  },
  {
    id: "mov-sample-06",
    slug: "amber-overture",
    title: "Amber Overture",
    tagline: "When the curtain rises, every alibi in the opera house shifts.",
    synopsis:
      "Sample fixture synopsis: On opening night of a restored heritage stage, a stage manager pieces together a missing score and a decades-old rivalry.",
    language: "English / Hindi",
    genres: ["Mystery", "Period"],
    runtimeMinutes: null,
    certification: null,
    releaseLabel: "Sample Fixture · Upcoming Window",
    status: "coming_soon",
    posterUrl: "/posters/amber-overture.svg",
    formats: ["VISTACINÉ Luxe", "Standard 2D"],
    cities: ["new-delhi", "mumbai", "pune"],
    isSampleFixture: true,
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
    technicalNote: "Illustrative category · Final auditorium specs depend on venue inventory (Phase 3).",
    isIllustrative: true,
  },
  {
    id: "fmt-luxe",
    name: "VISTACINÉ Luxe",
    tier: "Premium",
    summary:
      "Generous row pitch, supple recliner seating, muted bronze reading lamps, and in-lounge artisanal concessions.",
    technicalNote: "Illustrative category · Planned seat tiers: Premium, Recliner & Couple.",
    isIllustrative: true,
  },
  {
    id: "fmt-large",
    name: "IMAX & Large Format",
    tier: "Large Format",
    summary:
      "Monumental curved screen geometry and multi-channel spatial sound tailored for sweeping spectacle.",
    technicalNote: "Illustrative format category until authorized operator venue inventory is connected.",
    isIllustrative: true,
  },
  {
    id: "fmt-salon",
    name: "Directors' Salon",
    tier: "Boutique",
    summary:
      "Intimate screening salons crafted for film retrospectives, regional premieres, and curated Q&A evenings.",
    technicalNote: "Illustrative category · Curated programming planned in Phase 2/3.",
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
    availabilityNote: "Illustrative preview · Live promotional pricing activates in Phase 6.",
    isIllustrative: true,
  },
  {
    id: "offer-patron",
    title: "VISTACINÉ Patron Circle",
    category: "Membership Preview",
    summary:
      "Early access to festival retrospectives, premiere invitations, and complimentary lounge refreshments.",
    availabilityNote: "Illustrative preview · Account membership launches in Phase 6.",
    isIllustrative: true,
  },
  {
    id: "offer-pair",
    title: "Evening Pair & Concessions",
    category: "Dining Preview",
    summary:
      "Curated pair seating paired with artisanal popcorn and specialty single-origin beverages.",
    availabilityNote: "Illustrative preview · F&B cart integration arrives in Phase 5.",
    isIllustrative: true,
  },
];

export function filterMovies(
  movies: readonly MovieRecord[],
  params: CatalogFilterParams = {}
): MovieRecord[] {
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
      !movie.genres.some((genre) => genre.toLowerCase() === normalizedGenre)
    ) {
      return false;
    }

    if (normalizedQuery) {
      const searchable = [
        movie.title,
        movie.tagline,
        movie.language,
        ...movie.genres,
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

export const fixtureCatalogRepository: CatalogRepository = {
  listMovies(params?: CatalogFilterParams): MovieRecord[] {
    return filterMovies(SAMPLE_MOVIES, params);
  },
  getMovieBySlug(slug: string): MovieRecord | undefined {
    return SAMPLE_MOVIES.find((movie) => movie.slug === slug);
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
