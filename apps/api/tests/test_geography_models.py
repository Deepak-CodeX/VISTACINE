from contextlib import redirect_stdout
from io import StringIO
from pathlib import Path
from typing import Any

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, event, inspect
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import Base, City, Country, StateRegion
from app.repositories.city_repository import seed_fixture_cities


@pytest.fixture()
def geo_session() -> Session:
    engine = create_engine("sqlite:///:memory:")

    @event.listens_for(engine, "connect")
    def _set_sqlite_pragma(dbapi_connection: Any, _connection_record: Any) -> None:
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    Base.metadata.create_all(engine)
    with Session(engine) as session:
        yield session


def test_city_country_state_relationships_and_fk_policies(
    geo_session: Session,
) -> None:
    country = Country(iso_code="IN", name="India")
    geo_session.add(country)
    geo_session.flush()

    state = StateRegion(country_id=country.id, code="MH", name="Maharashtra")
    geo_session.add(state)
    geo_session.flush()

    city = City(
        country_id=country.id,
        state_id=state.id,
        slug="mumbai",
        name="Mumbai",
        latitude=19.076090,
        longitude=72.877426,
        iana_timezone="Asia/Kolkata",
        is_active=True,
        data_source="fixture",
        is_sample_fixture=True,
    )
    geo_session.add(city)
    geo_session.commit()

    geo_session.refresh(city)
    assert city.country.iso_code == "IN"
    assert city.state is not None
    assert city.state.code == "MH"

    # Deleting Country while referenced by State/City is blocked (ON DELETE RESTRICT)
    geo_session.delete(country)
    with pytest.raises(IntegrityError):
        geo_session.commit()
    geo_session.rollback()

    # Deleting StateRegion sets City.state_id to NULL (ON DELETE SET NULL)
    state_obj = geo_session.get(StateRegion, state.id)
    assert state_obj is not None
    geo_session.delete(state_obj)
    geo_session.commit()
    refreshed_city = geo_session.get(City, city.id)
    assert refreshed_city is not None
    assert refreshed_city.state_id is None


def test_city_timezone_coordinate_and_uniqueness_constraints(
    geo_session: Session,
) -> None:
    country = Country(iso_code="GB", name="United Kingdom")
    geo_session.add(country)
    geo_session.commit()
    geo_session.refresh(country)

    # Fixed offsets and unknown timezones are rejected at ORM validation
    for bad_tz in ("+05:30", "UTC+1", "Etc/GMT+5", "IST", "Mars/Olympus", ""):
        with pytest.raises(ValueError):
            City(
                country_id=country.id,
                slug="bad-tz-city",
                name="Bad TZ",
                latitude=51.5072,
                longitude=-0.1276,
                iana_timezone=bad_tz,
            )

    # Coordinate out of bounds triggers DB CheckConstraint
    bad_lat_city = City(
        country_id=country.id,
        slug="london",
        name="London",
        latitude=95.0,
        longitude=-0.1276,
        iana_timezone="Europe/London",
    )
    geo_session.add(bad_lat_city)
    with pytest.raises(IntegrityError):
        geo_session.commit()
    geo_session.rollback()

    valid_city = City(
        country_id=country.id,
        slug="london",
        name="London",
        latitude=51.5072,
        longitude=-0.1276,
        iana_timezone="Europe/London",
    )
    geo_session.add(valid_city)
    geo_session.commit()

    duplicate_slug = City(
        country_id=country.id,
        slug="london",
        name="London Duplicate",
        latitude=51.5072,
        longitude=-0.1276,
        iana_timezone="Europe/London",
    )
    geo_session.add(duplicate_slug)
    with pytest.raises(IntegrityError):
        geo_session.commit()


def test_seed_fixture_cities_is_idempotent(geo_session: Session) -> None:
    first_count = seed_fixture_cities(geo_session)
    second_count = seed_fixture_cities(geo_session)
    assert first_count == 5
    assert second_count == 0
    assert geo_session.query(City).count() == 5


def test_phase3_city_alembic_migration_upgrade_downgrade_and_postgres_sql(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    api_dir = Path(__file__).resolve().parents[1]
    db_file = tmp_path / "phase3_cities.db"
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
        assert {"countries", "states", "cities", "movies"}.issubset(tables)

        # Verify reversible downgrade to Phase 2 head preserves movies while dropping Phase 3 tables
        command.downgrade(cfg, "20261212_0001")
        tables_after_downgrade = set(inspect(engine).get_table_names())
        assert "movies" in tables_after_downgrade
        assert "cities" not in tables_after_downgrade
        assert "states" not in tables_after_downgrade
        assert "countries" not in tables_after_downgrade

        command.upgrade(cfg, "head")
        assert "cities" in set(inspect(engine).get_table_names())
        engine.dispose()

        # Verify offline PostgreSQL DDL script for Phase 3 migration
        pg_buffer = StringIO()
        pg_cfg = Config(str(api_dir / "alembic.ini"), stdout=pg_buffer)
        pg_cfg.set_main_option("script_location", str(api_dir / "migrations"))
        monkeypatch.setenv(
            "DATABASE_URL",
            "postgresql+psycopg://vistacine:vistacine_dev@localhost:5432/vistacine",
        )
        get_settings.cache_clear()
        with redirect_stdout(pg_buffer):
            command.upgrade(pg_cfg, "20261212_0001:head", sql=True)
        sql_output = pg_buffer.getvalue()
        assert "CREATE TABLE countries" in sql_output
        assert "CREATE TABLE states" in sql_output
        assert "CREATE TABLE cities" in sql_output
    finally:
        get_settings.cache_clear()
