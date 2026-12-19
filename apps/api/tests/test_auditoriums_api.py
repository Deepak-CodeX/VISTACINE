from datetime import UTC, datetime
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import get_db
from app.core.enums import (
    AuditoriumSection,
    DataSourceMode,
    ExhibitionFormatCode,
    SeatCategory,
    VenueOperatingStatus,
)
from app.domain.seating import (
    SeatingTopologySpec,
    SeatRowTemplate,
    build_seats_from_topology,
)
from app.main import app
from app.models import Auditorium, Base, City, Country, Seat, Venue


@pytest.fixture()
def seeded_auditoriums_client() -> TestClient:
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    @event.listens_for(engine, "connect")
    def _set_sqlite_pragma(dbapi_connection: Any, _connection_record: Any) -> None:
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    Base.metadata.create_all(engine)
    TestingSession = sessionmaker(bind=engine, autoflush=False, autocommit=False)

    with TestingSession() as session:
        country = Country(iso_code="IN", name="India")
        session.add(country)
        session.flush()

        city = City(
            country_id=country.id,
            slug="mumbai",
            name="Mumbai",
            latitude=19.07609,
            longitude=72.877426,
            iana_timezone="Asia/Kolkata",
            data_source=DataSourceMode.OPERATOR.value,
        )
        session.add(city)
        session.flush()

        venue = Venue(
            city_id=city.id,
            chain_id=None,
            slug="vistacine-palais-colaba",
            name="VISTACINÉ Palais Colaba",
            operating_status=VenueOperatingStatus.ACTIVE.value,
            address_line1="Heritage Promenade, Colaba",
            iana_timezone="Asia/Kolkata",
            data_source=DataSourceMode.OPERATOR.value,
        )
        session.add(venue)
        session.flush()

        imax_spec = SeatingTopologySpec(
            rows=(
                SeatRowTemplate(
                    row_label="A",
                    seat_count=4,
                    row_index=0,
                    section=AuditoriumSection.ORCHESTRA,
                    default_category=SeatCategory.STANDARD,
                    aisle_after_seats=(2,),
                    accessible_seats=(1,),
                    companion_pairs={1: 2},
                ),
                SeatRowTemplate(
                    row_label="B",
                    seat_count=4,
                    row_index=1,
                    section=AuditoriumSection.BALCONY,
                    default_category=SeatCategory.RECLINER,
                    aisle_after_seats=(2,),
                ),
            )
        )
        imax_seats = build_seats_from_topology(imax_spec)

        audi_1 = Auditorium(
            venue_id=venue.id,
            slug="screen-1",
            screen_number=1,
            name="Screen 1 · IMAX Hall",
            primary_format=ExhibitionFormatCode.IMAX.value,
            operating_status=VenueOperatingStatus.ACTIVE.value,
            declared_capacity=8,
            layout_rows=2,
            layout_columns=5,
            has_balcony=True,
            projection_system="4K Dual Laser",
            audio_system="IMAX 12-Channel",
            screen_width_meters=24.0,
            data_source=DataSourceMode.OPERATOR.value,
            last_synced_at=datetime(2026, 12, 20, 0, 30, tzinfo=UTC),
        )
        audi_1.seats.extend(
            Seat(
                seat_code=bp.seat_code,
                row_label=bp.row_label,
                seat_number=bp.seat_number,
                row_index=bp.row_index,
                col_index=bp.col_index,
                section=bp.section.value,
                seat_category=bp.seat_category.value,
                is_accessible=bp.is_accessible,
                companion_seat_code=bp.companion_seat_code,
                is_aisle_left=bp.is_aisle_left,
                is_aisle_right=bp.is_aisle_right,
                is_active=bp.is_active,
            )
            for bp in imax_seats
        )

        # Second auditorium: Luxe lounge without accessible bay, plus one inactive seat ->
        # tests capacity inconsistency surfacing cleanly and accessible_only filtering.
        audi_2 = Auditorium(
            venue_id=venue.id,
            slug="luxe-salon",
            screen_number=2,
            name="Screen 2 · Luxe Salon",
            primary_format=ExhibitionFormatCode.LUXE.value,
            operating_status=VenueOperatingStatus.ACTIVE.value,
            declared_capacity=2,
            layout_rows=1,
            layout_columns=2,
            has_balcony=False,
            data_source=DataSourceMode.OPERATOR.value,
        )
        audi_2.seats.extend(
            [
                Seat(
                    seat_code="A-01",
                    row_label="A",
                    seat_number=1,
                    row_index=0,
                    col_index=0,
                    section=AuditoriumSection.ORCHESTRA.value,
                    seat_category=SeatCategory.RECLINER.value,
                    is_active=True,
                ),
                Seat(
                    seat_code="A-02",
                    row_label="A",
                    seat_number=2,
                    row_index=0,
                    col_index=1,
                    section=AuditoriumSection.ORCHESTRA.value,
                    seat_category=SeatCategory.RECLINER.value,
                    is_active=False,
                ),
            ]
        )

        audi_maintenance = Auditorium(
            venue_id=venue.id,
            slug="screen-3-maintenance",
            screen_number=3,
            name="Screen 3 · Refurbishment",
            primary_format=ExhibitionFormatCode.STANDARD_2D.value,
            operating_status=VenueOperatingStatus.TEMPORARILY_CLOSED.value,
            declared_capacity=1,
            layout_rows=1,
            layout_columns=1,
            has_balcony=False,
            data_source=DataSourceMode.OPERATOR.value,
        )
        audi_maintenance.seats.append(
            Seat(
                seat_code="A-01",
                row_label="A",
                seat_number=1,
                row_index=0,
                col_index=0,
                section=AuditoriumSection.ORCHESTRA.value,
                seat_category=SeatCategory.STANDARD.value,
            )
        )

        session.add_all([audi_1, audi_2, audi_maintenance])
        session.commit()

    def _override_get_db():
        db = TestingSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = _override_get_db
    try:
        yield TestClient(app)
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def test_list_venue_auditoriums_filters_and_capacity_summary(
    seeded_auditoriums_client: TestClient,
) -> None:
    res = seeded_auditoriums_client.get(
        "/api/v1/venues/vistacine-palais-colaba/auditoriums"
    )
    assert res.status_code == 200
    body = res.json()
    assert [a["slug"] for a in body["items"]] == ["screen-1", "luxe-salon"]
    assert body["items"][0]["capacity_summary"]["is_capacity_consistent"] is True
    assert body["items"][1]["capacity_summary"]["active_seats"] == 1
    assert body["items"][1]["capacity_summary"]["is_capacity_consistent"] is False

    # Filter by format, balcony, and accessible_only
    filtered = seeded_auditoriums_client.get(
        "/api/v1/venues/vistacine-palais-colaba/auditoriums"
        "?format=imax&has_balcony=true&accessible_only=true"
    )
    assert filtered.status_code == 200
    assert [a["slug"] for a in filtered.json()["items"]] == ["screen-1"]

    # Explicit status includes temporarily_closed
    closed = seeded_auditoriums_client.get(
        "/api/v1/venues/vistacine-palais-colaba/auditoriums?status=temporarily_closed"
    )
    assert closed.status_code == 200
    assert [a["slug"] for a in closed.json()["items"]] == ["screen-3-maintenance"]


def test_get_venue_auditorium_detail_seats_and_errors(
    seeded_auditoriums_client: TestClient,
) -> None:
    detail = seeded_auditoriums_client.get(
        "/api/v1/venues/vistacine-palais-colaba/auditoriums/screen-1"
    )
    assert detail.status_code == 200
    body = detail.json()
    assert body["screen_number"] == 1
    assert body["has_balcony"] is True
    assert len(body["seats"]) == 8
    assert [s["seat_code"] for s in body["seats"][:4]] == [
        "A-01",
        "A-02",
        "A-03",
        "A-04",
    ]
    assert body["seats"][0]["companion_seat_code"] == "A-02"
    assert body["seats"][0]["is_accessible"] is True
    assert body["seats"][1]["is_aisle_right"] is True
    assert body["seats"][2]["is_aisle_left"] is True

    # Missing venue / missing auditorium / invalid slugs
    assert (
        seeded_auditoriums_client.get(
            "/api/v1/venues/missing-venue/auditoriums"
        ).status_code
        == 404
    )
    assert (
        seeded_auditoriums_client.get(
            "/api/v1/venues/vistacine-palais-colaba/auditoriums/missing-audi"
        ).status_code
        == 404
    )
    assert (
        seeded_auditoriums_client.get(
            "/api/v1/venues/BAD_SLUG/auditoriums"
        ).status_code
        == 400
    )
    assert (
        seeded_auditoriums_client.get(
            "/api/v1/venues/vistacine-palais-colaba/auditoriums/BAD_SLUG"
        ).status_code
        == 400
    )


def test_auditoriums_api_returns_503_when_database_unavailable() -> None:
    class FailingSession:
        def scalar(self, *_args: Any, **_kwargs: Any) -> Any:
            raise OperationalError("SELECT 1", {}, Exception("DB down"))

        def scalars(self, *_args: Any, **_kwargs: Any) -> Any:
            raise OperationalError("SELECT 1", {}, Exception("DB down"))

    def _override_failing_db():
        yield FailingSession()

    app.dependency_overrides[get_db] = _override_failing_db
    try:
        client = TestClient(app)
        res = client.get("/api/v1/venues/vistacine-palais-colaba/auditoriums")
        assert res.status_code == 503
        assert res.json()["code"] == "DATABASE_UNAVAILABLE"
    finally:
        app.dependency_overrides.clear()
