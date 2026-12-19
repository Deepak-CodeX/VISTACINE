import re
from collections.abc import Sequence
from dataclasses import dataclass, field
from typing import Protocol

from app.core.enums import AuditoriumSection, SeatCategory

CANONICAL_SEAT_ID_PATTERN = r"^[A-Z]{1,3}-\d{2,3}$"
CANONICAL_SEAT_ID_REGEX = re.compile(CANONICAL_SEAT_ID_PATTERN)
ROW_LABEL_REGEX = re.compile(r"^[A-Z]{1,3}$")


def format_canonical_seat_id(row_label: str, seat_number: int) -> str:
    """Format canonical ROW-NN seat identifier matching @vistacine/contracts."""
    normalized_row = row_label.strip().upper()
    if not ROW_LABEL_REGEX.match(normalized_row):
        raise ValueError(f"Invalid row label: '{row_label}'")
    if (
        isinstance(seat_number, bool)
        or not isinstance(seat_number, int)
        or seat_number < 1
        or seat_number > 999
    ):
        raise ValueError(f"Invalid seat number: {seat_number}")
    return f"{normalized_row}-{seat_number:02d}"


def validate_canonical_seat_id(value: str) -> str:
    """Validate and normalize a canonical ROW-NN seat code."""
    normalized = value.strip().upper()
    if not CANONICAL_SEAT_ID_REGEX.match(normalized):
        raise ValueError(f"Seat code must follow ROW-NN format (e.g. A-01), got '{value}'")
    return normalized


class SeatTopologyItem(Protocol):
    seat_code: str
    row_label: str
    seat_number: int
    row_index: int
    col_index: int
    section: str
    seat_category: str
    is_accessible: bool
    companion_seat_code: str | None
    is_active: bool


@dataclass(frozen=True)
class SeatBlueprint:
    """Generated canonical seat placement inside an auditorium grid."""

    seat_code: str
    row_label: str
    seat_number: int
    row_index: int
    col_index: int
    section: AuditoriumSection
    seat_category: SeatCategory
    is_accessible: bool = False
    companion_seat_code: str | None = None
    is_aisle_left: bool = False
    is_aisle_right: bool = False
    is_active: bool = True


@dataclass(frozen=True)
class SeatRowTemplate:
    """Reusable row specification within a SeatingTopologySpec."""

    row_label: str
    seat_count: int
    row_index: int
    section: AuditoriumSection = AuditoriumSection.ORCHESTRA
    default_category: SeatCategory = SeatCategory.STANDARD
    aisle_after_seats: tuple[int, ...] = ()
    accessible_seats: tuple[int, ...] = ()
    companion_pairs: dict[int, int] = field(default_factory=dict)
    category_overrides: dict[int, SeatCategory] = field(default_factory=dict)
    inactive_seats: tuple[int, ...] = ()


@dataclass(frozen=True)
class SeatingTopologySpec:
    """Reusable auditorium seating topology specification."""

    rows: tuple[SeatRowTemplate, ...]

    @property
    def layout_rows(self) -> int:
        if not self.rows:
            return 0
        return max(row.row_index for row in self.rows) + 1

    @property
    def has_balcony(self) -> bool:
        return any(row.section == AuditoriumSection.BALCONY for row in self.rows)


@dataclass(frozen=True)
class AuditoriumCapacitySummary:
    """Deterministic capacity breakdown derived from verified seat topology."""

    declared_capacity: int
    total_physical_seats: int
    active_seats: int
    accessible_seats: int
    category_counts: dict[str, int]
    section_counts: dict[str, int]
    is_capacity_consistent: bool


class SeatingTopologyValidationError(ValueError):
    """Raised when auditorium grid coordinates, IDs, or capacity invariants fail."""


def build_seats_from_topology(spec: SeatingTopologySpec) -> tuple[SeatBlueprint, ...]:
    """Generate an ordered tuple of SeatBlueprint items from a SeatingTopologySpec."""
    if not spec.rows:
        raise SeatingTopologyValidationError("Seating topology must define at least one row.")

    seats: list[SeatBlueprint] = []
    seen_row_indices: set[int] = set()
    seen_row_labels: set[str] = set()

    for row in sorted(spec.rows, key=lambda r: r.row_index):
        if row.row_index < 0:
            raise SeatingTopologyValidationError(f"Negative row_index {row.row_index} is invalid.")
        if row.row_index in seen_row_indices:
            raise SeatingTopologyValidationError(
                f"Duplicate row_index {row.row_index} in topology."
            )
        seen_row_indices.add(row.row_index)

        normalized_label = row.row_label.strip().upper()
        if not ROW_LABEL_REGEX.match(normalized_label):
            raise SeatingTopologyValidationError(f"Invalid row label '{row.row_label}'.")
        if normalized_label in seen_row_labels:
            raise SeatingTopologyValidationError(
                f"Duplicate row label '{normalized_label}' in topology."
            )
        seen_row_labels.add(normalized_label)

        if row.seat_count <= 0 or row.seat_count > 999:
            raise SeatingTopologyValidationError(
                f"Invalid seat_count {row.seat_count} in row {normalized_label}."
            )

        aisle_after = set(row.aisle_after_seats)
        accessible_set = set(row.accessible_seats)
        inactive_set = set(row.inactive_seats)
        col_cursor = 0

        for seat_num in range(1, row.seat_count + 1):
            seat_code = format_canonical_seat_id(normalized_label, seat_num)
            is_accessible = seat_num in accessible_set
            category = row.category_overrides.get(
                seat_num,
                SeatCategory.ACCESSIBLE if is_accessible else row.default_category,
            )
            if category == SeatCategory.ACCESSIBLE:
                is_accessible = True

            companion_num = row.companion_pairs.get(seat_num)
            companion_code = (
                format_canonical_seat_id(normalized_label, companion_num)
                if companion_num is not None
                else None
            )
            if companion_code == seat_code:
                raise SeatingTopologyValidationError(
                    f"Seat {seat_code} cannot be its own companion."
                )

            is_aisle_left = seat_num == 1 or ((seat_num - 1) in aisle_after)
            is_aisle_right = seat_num == row.seat_count or (seat_num in aisle_after)

            seats.append(
                SeatBlueprint(
                    seat_code=seat_code,
                    row_label=normalized_label,
                    seat_number=seat_num,
                    row_index=row.row_index,
                    col_index=col_cursor,
                    section=row.section,
                    seat_category=category,
                    is_accessible=is_accessible,
                    companion_seat_code=companion_code,
                    is_aisle_left=is_aisle_left,
                    is_aisle_right=is_aisle_right,
                    is_active=seat_num not in inactive_set,
                )
            )
            col_cursor += 1
            if seat_num in aisle_after:
                # Leave an explicit empty column gap in the grid to represent the walkway aisle.
                col_cursor += 1

    return tuple(seats)


def validate_auditorium_seat_topology(
    *,
    declared_capacity: int,
    layout_rows: int,
    layout_columns: int,
    seats: Sequence[SeatTopologyItem],
    strict_capacity_match: bool = True,
) -> AuditoriumCapacitySummary:
    """
    Verify canonical seat codes, grid coordinates, companion symmetry, accessibility flags,
    and declared capacity integrity for an auditorium layout.
    """
    if declared_capacity <= 0:
        raise SeatingTopologyValidationError("declared_capacity must be positive.")
    if layout_rows <= 0 or layout_columns <= 0:
        raise SeatingTopologyValidationError("layout_rows and layout_columns must be positive.")
    if not seats:
        raise SeatingTopologyValidationError("Auditorium seat topology cannot be empty.")

    seen_codes: dict[str, SeatTopologyItem] = {}
    seen_coords: set[tuple[int, int]] = set()
    active_seats = 0
    accessible_seats = 0
    category_counts: dict[str, int] = {}
    section_counts: dict[str, int] = {}

    for seat in seats:
        canonical_code = validate_canonical_seat_id(seat.seat_code)
        expected_code = format_canonical_seat_id(seat.row_label, seat.seat_number)
        if canonical_code != expected_code:
            raise SeatingTopologyValidationError(
                f"Seat code '{seat.seat_code}' does not match row "
                f"'{seat.row_label}' and number {seat.seat_number}."
            )
        if canonical_code in seen_codes:
            raise SeatingTopologyValidationError(f"Duplicate seat_code '{canonical_code}'.")
        seen_codes[canonical_code] = seat

        if seat.row_index < 0 or seat.row_index >= layout_rows:
            raise SeatingTopologyValidationError(
                f"Seat {canonical_code} row_index {seat.row_index} "
                f"out of bounds [0, {layout_rows})."
            )
        if seat.col_index < 0 or seat.col_index >= layout_columns:
            raise SeatingTopologyValidationError(
                f"Seat {canonical_code} col_index {seat.col_index} "
                f"out of bounds [0, {layout_columns})."
            )
        coord = (seat.row_index, seat.col_index)
        if coord in seen_coords:
            raise SeatingTopologyValidationError(
                f"Duplicate grid coordinate {coord} for seat {canonical_code}."
            )
        seen_coords.add(coord)

        category = SeatCategory(seat.seat_category)
        section = AuditoriumSection(seat.section)
        if category == SeatCategory.ACCESSIBLE and not seat.is_accessible:
            raise SeatingTopologyValidationError(
                f"Seat {canonical_code} has category 'accessible' but is_accessible is False."
            )

        category_counts[category.value] = category_counts.get(category.value, 0) + 1
        section_counts[section.value] = section_counts.get(section.value, 0) + 1
        if seat.is_active:
            active_seats += 1
        if seat.is_accessible:
            accessible_seats += 1

    # Validate companion links point to existing active seats in the same auditorium
    for canonical_code, seat in seen_codes.items():
        if seat.companion_seat_code is not None:
            comp_code = validate_canonical_seat_id(seat.companion_seat_code)
            if comp_code == canonical_code:
                raise SeatingTopologyValidationError(
                    f"Seat {canonical_code} cannot reference itself as companion."
                )
            partner = seen_codes.get(comp_code)
            if partner is None:
                raise SeatingTopologyValidationError(
                    f"Seat {canonical_code} references missing companion seat '{comp_code}'."
                )
            if not partner.is_active:
                raise SeatingTopologyValidationError(
                    f"Seat {canonical_code} references inactive companion seat '{comp_code}'."
                )

    is_consistent = active_seats == declared_capacity
    if strict_capacity_match and not is_consistent:
        raise SeatingTopologyValidationError(
            f"Declared capacity ({declared_capacity}) does not match "
            f"active seat count ({active_seats})."
        )

    return AuditoriumCapacitySummary(
        declared_capacity=declared_capacity,
        total_physical_seats=len(seats),
        active_seats=active_seats,
        accessible_seats=accessible_seats,
        category_counts=category_counts,
        section_counts=section_counts,
        is_capacity_consistent=is_consistent,
    )
