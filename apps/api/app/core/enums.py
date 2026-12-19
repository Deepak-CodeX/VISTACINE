from enum import StrEnum


class SeatCategory(StrEnum):
    STANDARD = "standard"
    PREMIUM = "premium"
    RECLINER = "recliner"
    COUPLE = "couple"
    ACCESSIBLE = "accessible"


class SeatStatus(StrEnum):
    AVAILABLE = "available"
    HELD = "held"
    BOOKED = "booked"
    BLOCKED = "blocked"
    UNAVAILABLE = "unavailable"


class BookingStatus(StrEnum):
    DRAFT = "draft"
    SEATS_HELD = "seats_held"
    PAYMENT_PENDING = "payment_pending"
    CONFIRMED = "confirmed"
    EXPIRED = "expired"
    CANCELLED = "cancelled"
    PAYMENT_FAILED = "payment_failed"
    REFUND_PENDING = "refund_pending"
    REFUNDED = "refunded"


class UserRole(StrEnum):
    CUSTOMER = "customer"
    OPERATOR = "operator"
    ADMIN = "admin"


class DataSourceMode(StrEnum):
    FIXTURE = "fixture"
    TMDB = "tmdb"
    OPERATOR = "operator"


class MovieStatus(StrEnum):
    NOW_SHOWING = "now_showing"
    COMING_SOON = "coming_soon"


class CreditRoleType(StrEnum):
    CAST = "cast"
    CREW = "crew"


class MovieMediaKind(StrEnum):
    POSTER = "poster"
    BACKDROP = "backdrop"
    TRAILER = "trailer"
    TEASER = "teaser"
    STILL = "still"


class VenueOperatingStatus(StrEnum):
    ACTIVE = "active"
    COMING_SOON = "coming_soon"
    TEMPORARILY_CLOSED = "temporarily_closed"
    INACTIVE = "inactive"


class ExhibitionFormatCode(StrEnum):
    STANDARD_2D = "standard_2d"
    IMAX = "imax"
    DOLBY_CINEMA = "dolby_cinema"
    FOUR_DX = "4dx"
    LUXE = "luxe"
    DIRECTORS_SALON = "directors_salon"
    LASER_PROJECTION = "laser_projection"


class VenueFacilityCode(StrEnum):
    WHEELCHAIR_ACCESS = "wheelchair_access"
    COMPANION_SEATING = "companion_seating"
    ASSISTIVE_LISTENING = "assistive_listening"
    CLOSED_CAPTIONING = "closed_captioning"
    ELEVATORS = "elevators"
    VALET_PARKING = "valet_parking"
    ACCESSIBLE_PARKING = "accessible_parking"
    GOURMET_LOUNGE = "gourmet_lounge"
    RECLINER_SEATING = "recliner_seating"
    FNB_SERVICE = "fnb_service"


class AuditoriumSection(StrEnum):
    ORCHESTRA = "orchestra"
    MEZZANINE = "mezzanine"
    BALCONY = "balcony"
