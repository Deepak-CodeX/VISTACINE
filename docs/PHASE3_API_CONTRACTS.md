# VISTACINÉ — Phase 3 API Contracts

All Phase 3 API schemas are synchronized across Pydantic v2 (`apps/api/app/schemas/`) and Zod (`packages/contracts/src/`), consumed through `@vistacine/api-client`.

## Implemented Endpoints (Milestone 1)

### 1. `GET /api/v1/cities`

List, search, and filter active or all geographical cities with pagination.

**Query Parameters:**
| Parameter | Type | Default | Constraints |
| :--- | :--- | :--- | :--- |
| `q` | `string` | `null` | Max 100 chars; case-insensitive substring match across city name, slug, and state name |
| `country` | `string` | `null` | Regex `^[A-Za-z]{2}$` (normalized to uppercase ISO 3166-1 alpha-2, e.g. `IN`) |
| `state` | `string` | `null` | Max 80 chars; matches state code (exact uppercase) or state name substring |
| `timezone` | `string` | `null` | Max 64 chars; validated canonical IANA timezone identifier (no fixed offsets) |
| `active_only` | `boolean` | `true` | Filter by `City.is_active` |
| `page` | `integer` | `1` | `1..500` |
| `page_size` | `integer` | `20` | `1..100` |

**Example 200 Response (`CityListResponseSchema`):**
```json
{
  "items": [
    {
      "id": "b6b8d210-6a98-4b78-9d2a-8b0c9d3122a1",
      "slug": "mumbai",
      "name": "Mumbai",
      "country": {
        "id": "8e1068b4-0932-4cf0-91e7-74a6bb1d2391",
        "iso_code": "IN",
        "name": "India"
      },
      "state": {
        "id": "1358aa94-2f44-47f3-9c3d-18842a40687d",
        "code": "MH",
        "name": "Maharashtra"
      },
      "latitude": 19.07609,
      "longitude": 72.877426,
      "iana_timezone": "Asia/Kolkata",
      "is_active": true,
      "data_source": "fixture",
      "is_sample_fixture": true,
      "attribution": {
        "provider": "fixture",
        "required": false,
        "commercial_cleared": true,
        "notice": "Sample fixture geographical data for development and UI verification only."
      }
    }
  ],
  "pagination": {
    "page": 1,
    "page_size": 20,
    "total_items": 5,
    "total_pages": 1,
    "has_next": false,
    "has_previous": false
  },
  "data_source": "fixture",
  "attribution": {
    "provider": "fixture",
    "required": false,
    "commercial_cleared": true,
    "notice": "Sample fixture geographical data for development and UI verification only."
  }
}
```

### 2. `GET /api/v1/cities/{slug}`

Retrieve full city geographical metadata by canonical slug (`^[a-z0-9]+(?:-[a-z0-9]+)*$`).

**Error Responses (Envelope `{ "code", "message", "request_id" }`):**
- `400 INVALID_CITY_SLUG` — Slug fails canonical slug validation (or path traversal attempt).
- `400 INVALID_TIMEZONE` — Fixed offset (e.g. `+05:30`, `Etc/GMT+5`) or unknown timezone supplied to `timezone` query filter.
- `404 CITY_NOT_FOUND` — No matching city record in database.
- `422 VALIDATION_ERROR` — Malformed FastAPI query parameter (e.g. `country=INDIA`, `page=0`).
- `503 DATABASE_UNAVAILABLE` — Relational database unavailable or uninitialized.

### Typed Frontend Client (`@vistacine/api-client`)
- `client.listCities({ query?, country?, state?, timezone?, activeOnly?, page?, pageSize? })`
- `client.getCityBySlug(slug)`
- `client.listChains({ query?, country?, activeOnly?, page?, pageSize? })`
- `client.getChainBySlug(slug)`
- `client.listVenues({ query?, city?, country?, chain?, independentOnly?, format?, facility?, accessibleOnly?, status?, activeOnly?, page?, pageSize? })`
- `client.getVenueBySlug(slug)`
- `client.listVenueAuditoriums(venueSlug, { format?, status?, activeOnly?, hasBalcony?, accessibleOnly?, page?, pageSize? })`
- `client.getVenueAuditorium(venueSlug, auditoriumSlug)`

## Implemented Endpoints (Milestone 2)

### 3. `GET /api/v1/chains` & `GET /api/v1/chains/{slug}`
- Lists active or all `CinemaChainSchema` records filtered by `q`, `country` (`^[A-Za-z]{2}$`), and `active_only` with pagination (`page`, `page_size`).
- Detail endpoint validates canonical slug and omits internal `support_email`.

### 4. `GET /api/v1/venues` & `GET /api/v1/venues/{slug}`
- Lists `VenueSummarySchema` records filtered by `q`, `city`, `country`, `chain`, `independent_only`, `format` (`ExhibitionFormatCode`), `facility` (`VenueFacilityCode`), `accessible_only`, `status` (`VenueOperatingStatus`), and `active_only` with pagination.
- Rejects contradictory `chain` + `independent_only=true` or malformed slug filters with `400 INVALID_FILTER`.
- Detail endpoint returns `VenueDetailSchema` including nested `city`, optional `chain`, `supported_formats`, `facilities`, `address_line2`, `postal_code`, `phone_number`, `website_url`, `last_synced_at`, and attribution.

## Implemented Endpoints (Milestone 3)

### 5. `GET /api/v1/venues/{venue_slug}/auditoriums` & `GET /api/v1/venues/{venue_slug}/auditoriums/{auditorium_slug}`
- Lists `AuditoriumSummarySchema` halls for an existing venue filtered by `format`, `status`, `active_only`, `has_balcony`, and `accessible_only` with pagination (`404 VENUE_NOT_FOUND` if venue doesn't exist, `400 INVALID_SLUG` for malformed slugs).
- Returns verified `capacity_summary` (`declared_capacity`, `total_physical_seats`, `active_seats`, `accessible_seats`, `category_counts`, `section_counts`, `is_capacity_consistent`).
- Detail endpoint returns `AuditoriumDetailSchema` including ordered canonical `seats` (`ROW-NN`, grid coordinates, `section`, `seat_category`, `is_accessible`, `companion_seat_code`, `is_aisle_left`/`is_aisle_right`, `is_active`).

## Planned Endpoints (Milestones 4–5)

- `GET /api/v1/screenings` (Screenings filtered by movie, city, venue, local date, language, format — returning UTC timestamps + venue IANA timezone)
