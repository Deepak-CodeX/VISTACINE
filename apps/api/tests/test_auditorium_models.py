from contextlib import redirect_stdout
from datetime import UTC, datetime
from io import StringIO
from pathlib import Path
from typing import Any

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, event, inspect
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, sessionmaker

from app.core.enums import (
    AuditoriumSection,
    DataSourceMode,
    ExhibitionFormatCode,
    SeatCategory,
    VenueOperatingStatus,
)
from app.domain.seating import (
    SeatBlueprint,
    SeatingTopologySpec,
    SeatingTopologyValidationError,
    SeatRowTemplate,
    build_seats_from_topology,
    format_canonical_seat_id,
    validate_auditorium_seat_topology,
)
from app.models import (
    Auditorium,
    Base,
    City,
    Country,
    Seat,
    Venue,
)


@pytest.fixture()
def auditorium_session() -> Session:
    engine = create_engine("sqlite:///:memory:")

    @event.listens_for(engine, "connect")
    def _set_sqlite_pragma(dbapi_connection: Any, _connection_record: Any) -> None:
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    Base.metadata.create_all(engine)
    TestingSession = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    with TestingSession() as session:
        yield session
    engine.dispose()


def _create_venue(session: Session) -> Venue:
    country = Country(iso_code="IN", name="India")
    session.add(country)
    session.flush()
    city = City(
        country_id=country.id,
        slug="mumbai",
        name="Mumbai",
        latitude=19.076090,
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
    session.commit()
    return venue


def test_reusable_seating_topology_builder_and_capacity_validator() -> None:
    spec = SeatingTopologySpec(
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
                inactive_seats=(4,),
            ),
        )
    )
    assert spec.layout_rows == 2
    assert spec.has_balcony is True

    blueprints = build_seats_from_topology(spec)
    assert len(blueprints) == 8
    # Aisle gap between seat 2 (col 1) and seat 3 (col 3) leaves col 2 empty
    row_a = [s for s in blueprints if s.row_label == "A"]
    assert [s.col_index for s in row_a] == [0, 1, 3, 4]
    assert row_a[0].seat_code == "A-01"
    assert row_a[0].seat_category == SeatCategory.ACCESSIBLE
    assert row_a[0].is_accessible is True
    assert row_a[0].companion_seat_code == "A-02"
    assert row_a[1].is_aisle_right is True
    assert row_a[2].is_aisle_left is True

    # 7 active seats (B-04 is inactive)
    summary = validate_auditorium_seat_topology(
        declared_capacity=7,
        layout_rows=2,
        layout_columns=5,
        seats=blueprints,
    )
    assert summary.declared_capacity == 7
    assert summary.total_physical_seats == 8
    assert summary.active_seats == 7
    assert summary.accessible_seats == 1
    assert summary.is_capacity_consistent is True
    assert summary.category_counts == {"accessible": 1, "standard": 3, "recliner": 4}
    assert summary.section_counts == {"orchestra": 4, "balcony": 4}


def test_seating_topology_validator_rejects_corrupt_layouts() -> None:
    assert format_canonical_seat_id("aa", 3) == "AA-03"

    valid_seat = SeatBlueprint(
        seat_code="A-01",
        row_label="A",
        seat_number=1,
        row_index=0,
        col_index=0,
        section=AuditoriumSection.ORCHESTRA,
        seat_category=SeatCategory.STANDARD,
    )

    # Mismatched capacity
    with pytest.raises(SeatingTopologyValidationError):
        validate_auditorium_seat_topology(
            declared_capacity=2,
            layout_rows=1,
            layout_columns=2,
            seats=[valid_seat],
        )

    # Missing companion seat
    with pytest.raises(SeatingTopologyValidationError):
        validate_auditorium_seat_topology(
            declared_capacity=1,
            layout_rows=1,
            layout_columns=2,
            seats=[
                SeatBlueprint(
                    seat_code="A-01",
                    row_label="A",
                    seat_number=1,
                    row_index=0,
                    col_index=0,
                    section=AuditoriumSection.ORCHESTRA,
                    seat_category=SeatCategory.ACCESSIBLE,
                    is_accessible=True,
                    companion_seat_code="A-99",
                )
            ],
        )

    # Duplicate coordinate collision
    with pytest.raises(SeatingTopologyValidationError):
        validate_auditorium_seat_topology(
            declared_capacity=2,
            layout_rows=1,
            layout_columns=2,
            seats=[
                valid_seat,
                SeatBlueprint(
                    seat_code="A-02",
                    row_label="A",
                    seat_number=2,
                    row_index=0,
                    col_index=0,
                    section=AuditoriumSection.ORCHESTRA,
                    seat_category=SeatCategory.STANDARD,
                ),
            ],
        )


def test_auditorium_and_seat_orm_relationships_fk_policies_and_constraints(
    auditorium_session: Session,
) -> None:
    venue = _create_venue(auditorium_session)

    audi = Auditorium(
        venue_id=venue.id,
        slug="screen-1",
        screen_number=1,
        name="Screen 1 · Grand Hall",
        primary_format=ExhibitionFormatCode.IMAX.value,
        operating_status=VenueOperatingStatus.ACTIVE.value,
        declared_capacity=2,
        layout_rows=1,
        layout_columns=2,
        has_balcony=False,
        projection_system="4K Dual Laser",
        audio_system="IMAX 12-Channel",
        screen_width_meters=22.5,
        data_source=DataSourceMode.OPERATOR.value,
        last_synced_at=datetime(2026, 12, 20, 1, 0, tzinfo=UTC),
    )
    audi.seats.extend(
        [
            Seat(
                seat_code="A-01",
                row_label="A",
                seat_number=1,
                row_index=0,
                col_index=0,
                section=AuditoriumSection.ORCHESTRA.value,
                seat_category=SeatCategory.ACCESSIBLE.value,
                is_accessible=True,
                companion_seat_code="A-02",
                is_aisle_left=True,
            ),
            Seat(
                seat_code="A-02",
                row_label="A",
                seat_number=2,
                row_index=0,
                col_index=1,
                section=AuditoriumSection.ORCHESTRA.value,
                seat_category=SeatCategory.STANDARD.value,
                is_accessible=False,
                is_aisle_right=True,
            ),
        ]
    )
    auditorium_session.add(audi)
    auditorium_session.commit()

    assert len(venue.auditoriums) == 1
    assert [s.seat_code for s in audi.seats] == ["A-01", "A-02"]

    # Deleting Venue while Auditorium exists is blocked (ON DELETE RESTRICT)
    auditorium_session.delete(venue)
    with pytest.raises(IntegrityError):
        auditorium_session.commit()
    auditorium_session.rollback()

    # Duplicate screen_number within same venue rejected
    auditorium_session.add(
        Auditorium(
            venue_id=venue.id,
            slug="screen-1-dup",
            screen_number=1,
            name="Dup Screen 1",
            declared_capacity=1,
            layout_rows=1,
            layout_columns=1,
        )
    )
    with pytest.raises(IntegrityError):
        auditorium_session.commit()
    auditorium_session.rollback()

    # Invalid canonical seat ID rejected at ORM validation
    with pytest.raises(ValueError):
        Seat(
            auditorium_id=audi.id,
            seat_code="bad1",
            row_label="B",
            seat_number=1,
            row_index=1,
            col_index=0,
        )

    # Accessible category without is_accessible rejected by DB CheckConstraint
    auditorium_session.add(
        Seat(
            auditorium_id=audi.id,
            seat_code="B-01",
            row_label="B",
            seat_number=1,
            row_index=1,
            col_index=0,
            seat_category=SeatCategory.ACCESSIBLE.value,
            is_accessible=False,
        )
    )
    with pytest.raises(IntegrityError):
        auditorium_session.commit()
    auditorium_session.rollback()

    # Deleting Auditorium cascades cleanly to Seat rows (ON DELETE CASCADE)
    auditorium_session.delete(audi)
    auditorium_session.commit()
    assert auditorium_session.query(Seat).count() == 0


def test_phase3_auditorium_alembic_migration_upgrade_downgrade_and_postgres_sql(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    api_dir = Path(__file__).resolve().parents[1]
    db_file = tmp_path / "phase3_auditoriums.db"
    sqlite_url = f"sqlite:///{db_file.as_posix()}"

    monkeypatch.setenv("DATABASE_URL", sqlite_url)
    from app.core.config import get_settings

    get_settings.cache_clear()
    try:
        cfg = Config(str(api_dir / "alembic.ini"))
        cfg.set_main_option("script_location", str(api_dir / "migrations"))

        command.upgrade(cfg, "head")
        engine = create_engine(sqlite_url)
        tables = set(inspect(engine).get_table_names())
        assert {"auditoriums", "seats"}.issubset(tables)
        engine.dispose()

        command.downgrade(cfg, "20261219_0003")
        engine = create_engine(sqlite_url)
        after_downgrade = set(inspect(engine).get_table_names())
        assert "auditoriums" not in after_downgrade
        assert "seats" not in after_downgrade
        assert {"venues", "cinema_chains", "cities"}.issubset(after_downgrade)
        engine.dispose()

        command.upgrade(cfg, "head")

        pg_cfg = Config(str(api_dir / "alembic.ini"))
        pg_cfg.set_main_option("script_location", str(api_dir / "migrations"))
        pg_cfg.set_main_option(
            "sqlalchemy.url",
            "postgresql+psycopg://vistacine:vistacine@localhost:5432/vistacine",
        )
        sql_buf = StringIO()
        with redirect_stdout(sql_buf):
            command.upgrade(pg_cfg, "20261219_0003:head", sql=True)
        generated_sql = sql_buf.getvalue()
        assert "CREATE TABLE auditoriums" in generated_sql
        assert "CREATE TABLE seats" in generated_sql
        assert "ON DELETE RESTRICT" in generated_sql
        assert "ON DELETE CASCADE" in generated_sql
    finally:
        get_settings.cache_clear()
