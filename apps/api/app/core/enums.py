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
