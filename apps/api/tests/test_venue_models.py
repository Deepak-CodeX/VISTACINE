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
    DataSourceMode,
    ExhibitionFormatCode,
    VenueFacilityCode,
    VenueOperatingStatus,
)
from app.models import (
    Base,
    CinemaChain,
    City,
    Country,
    StateRegion,
    Venue,
    VenueFacility,
    VenueFormat,
)


@pytest.fixture()
def venue_session() -> Session:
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


def _create_sample_city(session: Session) -> tuple[Country, City]:
    country = Country(iso_code="IN", name="India")
    session.add(country)
    session.flush()
    state = StateRegion(country_id=country.id, code="MH", name="Maharashtra")
    session.add(state)
    session.flush()
    city = City(
        country_id=country.id,
        state_id=state.id,
        slug="mumbai",
        name="Mumbai",
        latitude=19.076090,
        longitude=72.877426,
        iana_timezone="Asia/Kolkata",
        data_source=DataSourceMode.OPERATOR.value,
        is_sample_fixture=False,
    )
    session.add(city)
    session.commit()
    return country, city


def test_chain_venue_relationships_and_deletion_policies(
    venue_session: Session,
) -> None:
    country, city = _create_sample_city(venue_session)

    chain = CinemaChain(
        slug="vistacine-cinemas",
        name="VISTACINÉ Cinemas",
        legal_name="Vistacine Exhibition Pvt Ltd",
        website_url="https://vistacine.example.com",
        support_email="support@vistacine.example.com",
        headquarters_country_id=country.id,
        data_source=DataSourceMode.OPERATOR.value,
        is_sample_fixture=False,
    )
    venue_session.add(chain)
    venue_session.commit()

    chain_venue = Venue(
        city_id=city.id,
        chain_id=chain.id,
        slug="vistacine-palais-colaba",
        name="VISTACINÉ Palais Colaba",
        operating_status=VenueOperatingStatus.ACTIVE.value,
        address_line1="Heritage Promenade, Colaba",
        district="South Mumbai",
        postal_code="400005",
        latitude=18.9067,
        longitude=72.8147,
        iana_timezone="Asia/Kolkata",
        website_url="https://vistacine.example.com/colaba",
        image_url="/cinemas/palais-colaba.svg",
        data_source=DataSourceMode.OPERATOR.value,
        is_sample_fixture=False,
        last_synced_at=datetime(2026, 12, 19, 12, 0, tzinfo=UTC),
    )
    independent_venue = Venue(
        city_id=city.id,
        chain_id=None,
        slug="regal-art-house-mumbai",
        name="Regal Art House Mumbai",
        operating_status=VenueOperatingStatus.ACTIVE.value,
        address_line1="12 Ballard Estate",
        iana_timezone="Asia/Kolkata",
        data_source=DataSourceMode.OPERATOR.value,
        is_sample_fixture=False,
    )
    chain_venue.supported_formats.append(
        VenueFormat(
            format_code=ExhibitionFormatCode.IMAX.value,
            display_name="IMAX",
        )
    )
    chain_venue.facilities.append(
        VenueFacility(
            facility_code=VenueFacilityCode.WHEELCHAIR_ACCESS.value,
            display_name="Wheelchair Access",
            details="Step-free lifts across all levels",
            is_accessible_feature=True,
        )
    )

    venue_session.add_all([chain_venue, independent_venue])
    venue_session.commit()

    assert chain_venue.is_independent is False
    assert independent_venue.is_independent is True
    assert len(city.venues) == 2
    assert len(chain.venues) == 1

    # Deleting referenced City or CinemaChain is blocked (ON DELETE RESTRICT)
    venue_session.delete(city)
    with pytest.raises(IntegrityError):
        venue_session.commit()
    venue_session.rollback()

    venue_session.delete(chain)
    with pytest.raises(IntegrityError):
        venue_session.commit()
    venue_session.rollback()

    # Deleting HQ Country for an isolated chain sets headquarters_country_id = NULL (SET NULL)
    hq_country = Country(iso_code="GB", name="United Kingdom")
    venue_session.add(hq_country)
    venue_session.flush()
    uk_chain = CinemaChain(
        slug="lumiere-uk",
        name="Lumiere UK",
        headquarters_country_id=hq_country.id,
        data_source=DataSourceMode.OPERATOR.value,
    )
    venue_session.add(uk_chain)
    venue_session.commit()

    venue_session.delete(hq_country)
    venue_session.commit()
    venue_session.refresh(uk_chain)
    assert uk_chain.headquarters_country_id is None

    # Deleting a Venue cascades to VenueFormat and VenueFacility (ON DELETE CASCADE)
    venue_session.delete(chain_venue)
    venue_session.commit()
    assert venue_session.query(VenueFormat).count() == 0
    assert venue_session.query(VenueFacility).count() == 0


def test_venue_constraints_reject_invalid_tz_coords_statuses_urls_and_duplicates(
    venue_session: Session,
) -> None:
    _country, city = _create_sample_city(venue_session)

    # Fixed-offset / invalid timezones rejected
    for bad_tz in ("+05:30", "Etc/GMT+5", "UTC+0", "Mars/Olympus"):
        with pytest.raises(ValueError):
            Venue(
                city_id=city.id,
                slug="bad-tz-venue",
                name="Bad TZ Venue",
                address_line1="123 Street",
                iana_timezone=bad_tz,
            )

    # Unsafe URL schemes rejected
    with pytest.raises(ValueError):
        CinemaChain(
            slug="xss-chain",
            name="XSS Chain",
            website_url="javascript:alert(1)",
        )
    with pytest.raises(ValueError):
        Venue(
            city_id=city.id,
            slug="bad-img",
            name="Bad Img",
            address_line1="123 Street",
            iana_timezone="Asia/Kolkata",
            image_url="//evil.example.com/poster.png",
        )

    # Database CheckConstraints on invalid status & out-of-range latitude
    bad_status_venue = Venue(
        city_id=city.id,
        slug="bad-status",
        name="Bad Status",
        operating_status="open_forever",
        address_line1="123 Street",
        iana_timezone="Asia/Kolkata",
    )
    venue_session.add(bad_status_venue)
    with pytest.raises(IntegrityError):
        venue_session.commit()
    venue_session.rollback()

    bad_coord_venue = Venue(
        city_id=city.id,
        slug="bad-coord",
        name="Bad Coord",
        address_line1="123 Street",
        latitude=95.0,
        longitude=72.0,
        iana_timezone="Asia/Kolkata",
    )
    venue_session.add(bad_coord_venue)
    with pytest.raises(IntegrityError):
        venue_session.commit()
    venue_session.rollback()

    # Valid venue + duplicate slug, format, facility, and provenance uniqueness
    v1 = Venue(
        city_id=city.id,
        slug="unique-hall",
        name="Unique Hall",
        address_line1="100 Marine Drive",
        iana_timezone="Asia/Kolkata",
        external_provider="operator_feed",
        external_id="ext-101",
    )
    v1.supported_formats.append(
        VenueFormat(format_code=ExhibitionFormatCode.LUXE.value, display_name="Luxe")
    )
    v1.facilities.append(
        VenueFacility(
            facility_code=VenueFacilityCode.FNB_SERVICE.value,
            display_name="F&B Service",
        )
    )
    venue_session.add(v1)
    venue_session.commit()

    # Duplicate VenueFormat code on same venue rejected
    venue_session.add(
        VenueFormat(
            venue_id=v1.id,
            format_code=ExhibitionFormatCode.LUXE.value,
            display_name="Duplicate Luxe",
        )
    )
    with pytest.raises(IntegrityError):
        venue_session.commit()
    venue_session.rollback()

    # Duplicate (external_provider, external_id) rejected
    venue_session.add(
        Venue(
            city_id=city.id,
            slug="another-hall",
            name="Another Hall",
            address_line1="101 Marine Drive",
            iana_timezone="Asia/Kolkata",
            external_provider="operator_feed",
            external_id="ext-101",
        )
    )
    with pytest.raises(IntegrityError):
        venue_session.commit()
    venue_session.rollback()


def test_phase3_venue_alembic_migration_upgrade_downgrade_and_postgres_sql(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    api_dir = Path(__file__).resolve().parents[1]
    db_file = tmp_path / "phase3_venues.db"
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
        assert {
            "countries",
            "states",
            "cities",
            "cinema_chains",
            "venues",
            "venue_formats",
            "venue_facilities",
        }.issubset(tables)
        engine.dispose()

        # Verify reversible downgrade to Milestone 1 head preserves cities/countries
        command.downgrade(cfg, "20261217_0002")
        engine = create_engine(sqlite_url)
        after_downgrade = set(inspect(engine).get_table_names())
        assert "cinema_chains" not in after_downgrade
        assert "venues" not in after_downgrade
        assert "venue_formats" not in after_downgrade
        assert "venue_facilities" not in after_downgrade
        assert {"countries", "states", "cities"}.issubset(after_downgrade)
        engine.dispose()

        command.upgrade(cfg, "head")

        # Validate offline PostgreSQL DDL generation for Milestone 2
        pg_cfg = Config(str(api_dir / "alembic.ini"))
        pg_cfg.set_main_option("script_location", str(api_dir / "migrations"))
        pg_cfg.set_main_option(
            "sqlalchemy.url",
            "postgresql+psycopg://vistacine:vistacine@localhost:5432/vistacine",
        )
        sql_buf = StringIO()
        with redirect_stdout(sql_buf):
            command.upgrade(pg_cfg, "20261217_0002:head", sql=True)
        generated_sql = sql_buf.getvalue()
        assert "CREATE TABLE cinema_chains" in generated_sql
        assert "CREATE TABLE venues" in generated_sql
        assert "CREATE TABLE venue_formats" in generated_sql
        assert "CREATE TABLE venue_facilities" in generated_sql
        assert "ON DELETE RESTRICT" in generated_sql
        assert "ON DELETE CASCADE" in generated_sql
    finally:
        get_settings.cache_clear()
