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
    DataSourceMode,
    ExhibitionFormatCode,
    VenueFacilityCode,
    VenueOperatingStatus,
)
from app.main import app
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
def seeded_venues_client() -> TestClient:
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
        in_country = Country(iso_code="IN", name="India")
        gb_country = Country(iso_code="GB", name="United Kingdom")
        session.add_all([in_country, gb_country])
        session.flush()

        mh_state = StateRegion(country_id=in_country.id, code="MH", name="Maharashtra")
        ka_state = StateRegion(country_id=in_country.id, code="KA", name="Karnataka")
        session.add_all([mh_state, ka_state])
        session.flush()

        mumbai = City(
            country_id=in_country.id,
            state_id=mh_state.id,
            slug="mumbai",
            name="Mumbai",
            latitude=19.076090,
            longitude=72.877426,
            iana_timezone="Asia/Kolkata",
            data_source=DataSourceMode.FIXTURE.value,
            is_sample_fixture=True,
        )
        bengaluru = City(
            country_id=in_country.id,
            state_id=ka_state.id,
            slug="bengaluru",
            name="Bengaluru",
            latitude=12.971599,
            longitude=77.594566,
            iana_timezone="Asia/Kolkata",
            data_source=DataSourceMode.FIXTURE.value,
            is_sample_fixture=True,
        )
        london = City(
            country_id=gb_country.id,
            state_id=None,
            slug="london",
            name="London",
            latitude=51.5072,
            longitude=-0.1276,
            iana_timezone="Europe/London",
            data_source=DataSourceMode.OPERATOR.value,
            is_sample_fixture=False,
        )
        session.add_all([mumbai, bengaluru, london])
        session.flush()

        vistacine_chain = CinemaChain(
            headquarters_country_id=in_country.id,
            slug="vistacine-cinemas",
            name="VISTACINÉ Cinemas",
            legal_name="Vistacine Exhibition Pvt Ltd",
            website_url="https://vistacine.example.com",
            support_email="ops-secret@vistacine.example.com",
            is_active=True,
            data_source=DataSourceMode.FIXTURE.value,
            is_sample_fixture=True,
        )
        curzon_chain = CinemaChain(
            headquarters_country_id=gb_country.id,
            slug="curzon-cinemas",
            name="Curzon Cinemas",
            is_active=True,
            data_source=DataSourceMode.OPERATOR.value,
            is_sample_fixture=False,
        )
        archived_chain = CinemaChain(
            headquarters_country_id=in_country.id,
            slug="retired-circuit",
            name="Retired Circuit",
            is_active=False,
            data_source=DataSourceMode.OPERATOR.value,
            is_sample_fixture=False,
        )
        session.add_all([vistacine_chain, curzon_chain, archived_chain])
        session.flush()

        v_mumbai = Venue(
            city_id=mumbai.id,
            chain_id=vistacine_chain.id,
            slug="vistacine-palais-colaba",
            name="VISTACINÉ Palais Colaba",
            operating_status=VenueOperatingStatus.ACTIVE.value,
            address_line1="Heritage Promenade, Colaba",
            address_line2="Suite 1, Maritime Arcade",
            district="South Mumbai",
            postal_code="400005",
            latitude=18.9067,
            longitude=72.8147,
            iana_timezone="Asia/Kolkata",
            phone_number="+91-22-5550-0100",
            website_url="https://vistacine.example.com/venues/colaba",
            image_url="/cinemas/palais-colaba.svg",
            signature_feature="Restored Art Deco foyer",
            data_source=DataSourceMode.FIXTURE.value,
            external_provider="fixture",
            external_id="venue-mumbai-colaba",
            is_sample_fixture=True,
            last_synced_at=datetime(2026, 12, 19, 10, 0, tzinfo=UTC),
        )
        v_mumbai.supported_formats.extend(
            [
                VenueFormat(
                    format_code=ExhibitionFormatCode.STANDARD_2D.value,
                    display_name="Standard 2D",
                ),
                VenueFormat(
                    format_code=ExhibitionFormatCode.IMAX.value,
                    display_name="IMAX",
                ),
            ]
        )
        v_mumbai.facilities.extend(
            [
                VenueFacility(
                    facility_code=VenueFacilityCode.WHEELCHAIR_ACCESS.value,
                    display_name="Wheelchair Access",
                    details="Lift to all floors",
                    is_accessible_feature=True,
                ),
                VenueFacility(
                    facility_code=VenueFacilityCode.ASSISTIVE_LISTENING.value,
                    display_name="Assistive Listening",
                    is_accessible_feature=True,
                ),
            ]
        )

        v_indie = Venue(
            city_id=bengaluru.id,
            chain_id=None,
            slug="indiranagar-independent-house",
            name="Indiranagar Independent Film House",
            operating_status=VenueOperatingStatus.ACTIVE.value,
            address_line1="100 Feet Road, Indiranagar",
            district="Indiranagar",
            iana_timezone="Asia/Kolkata",
            data_source=DataSourceMode.OPERATOR.value,
            is_sample_fixture=False,
        )
        v_indie.supported_formats.append(
            VenueFormat(
                format_code=ExhibitionFormatCode.DIRECTORS_SALON.value,
                display_name="Directors' Salon",
            )
        )
        v_indie.facilities.append(
            VenueFacility(
                facility_code=VenueFacilityCode.GOURMET_LOUNGE.value,
                display_name="Gourmet Lounge",
                is_accessible_feature=False,
            )
        )

        v_london = Venue(
            city_id=london.id,
            chain_id=curzon_chain.id,
            slug="curzon-soho-flagship",
            name="Curzon Soho Flagship",
            operating_status=VenueOperatingStatus.ACTIVE.value,
            address_line1="99 Shaftesbury Avenue",
            district="Soho",
            postal_code="W1D 5DY",
            latitude=51.5122,
            longitude=-0.1304,
            iana_timezone="Europe/London",
            data_source=DataSourceMode.OPERATOR.value,
            is_sample_fixture=False,
        )
        v_london.supported_formats.append(
            VenueFormat(
                format_code=ExhibitionFormatCode.DOLBY_CINEMA.value,
                display_name="Dolby Cinema",
            )
        )

        v_upcoming = Venue(
            city_id=mumbai.id,
            chain_id=vistacine_chain.id,
            slug="vistacine-bandra-upcoming",
            name="VISTACINÉ Bandra Flagship",
            operating_status=VenueOperatingStatus.COMING_SOON.value,
            address_line1="Carter Road Promenade",
            district="Bandra",
            iana_timezone="Asia/Kolkata",
            data_source=DataSourceMode.FIXTURE.value,
            is_sample_fixture=True,
        )

        session.add_all([v_mumbai, v_indie, v_london, v_upcoming])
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


def test_list_and_get_cinema_chains(seeded_venues_client: TestClient) -> None:
    res = seeded_venues_client.get("/api/v1/chains?page=1&page_size=1")
    assert res.status_code == 200
    body = res.json()
    assert len(body["items"]) == 1
    assert body["pagination"]["total_items"] == 2
    assert body["pagination"]["has_next"] is True
    assert body["items"][0]["slug"] == "curzon-cinemas"

    # Country filter + include inactive chains
    all_in = seeded_venues_client.get("/api/v1/chains?country=in&active_only=false")
    assert all_in.status_code == 200
    assert [c["slug"] for c in all_in.json()["items"]] == [
        "retired-circuit",
        "vistacine-cinemas",
    ]

    # Detail lookup omits internal support_email
    detail = seeded_venues_client.get("/api/v1/chains/vistacine-cinemas")
    assert detail.status_code == 200
    detail_json = detail.json()
    assert detail_json["legal_name"] == "Vistacine Exhibition Pvt Ltd"
    assert detail_json["headquarters_country"]["iso_code"] == "IN"
    assert "support_email" not in detail_json

    assert seeded_venues_client.get("/api/v1/chains/missing").status_code == 404
    assert seeded_venues_client.get("/api/v1/chains/BAD_SLUG").status_code == 400


def test_list_venues_filtering_independent_formats_facilities_and_status(
    seeded_venues_client: TestClient,
) -> None:
    # Default active listing excludes coming_soon venue
    default_res = seeded_venues_client.get("/api/v1/venues")
    assert default_res.status_code == 200
    default_body = default_res.json()
    assert default_body["pagination"]["total_items"] == 3

    # Independent venues only
    indie_res = seeded_venues_client.get("/api/v1/venues?independent_only=true")
    assert indie_res.status_code == 200
    assert [v["slug"] for v in indie_res.json()["items"]] == [
        "indiranagar-independent-house"
    ]
    assert indie_res.json()["items"][0]["is_independent"] is True
    assert indie_res.json()["items"][0]["chain"] is None

    # Format + accessible facility filters
    imax_res = seeded_venues_client.get(
        "/api/v1/venues?city=mumbai&format=imax&facility=assistive_listening&accessible_only=true"
    )
    assert imax_res.status_code == 200
    assert [v["slug"] for v in imax_res.json()["items"]] == [
        "vistacine-palais-colaba"
    ]

    # Coming soon status filter & country filter
    upcoming_res = seeded_venues_client.get("/api/v1/venues?status=coming_soon")
    assert upcoming_res.status_code == 200
    assert [v["slug"] for v in upcoming_res.json()["items"]] == [
        "vistacine-bandra-upcoming"
    ]

    gb_res = seeded_venues_client.get("/api/v1/venues?country=gb")
    assert gb_res.status_code == 200
    assert gb_res.json()["items"][0]["iana_timezone"] == "Europe/London"

    # Contradictory independent_only + chain rejected with 400
    conflict = seeded_venues_client.get(
        "/api/v1/venues?independent_only=true&chain=vistacine-cinemas"
    )
    assert conflict.status_code == 400
    assert conflict.json()["code"] == "INVALID_FILTER"

    # Invalid city filter slug rejected with 400
    bad_city = seeded_venues_client.get("/api/v1/venues?city=../etc/passwd")
    assert bad_city.status_code == 400
    assert bad_city.json()["code"] == "INVALID_FILTER"


def test_get_venue_detail_and_error_handling(seeded_venues_client: TestClient) -> None:
    res = seeded_venues_client.get("/api/v1/venues/vistacine-palais-colaba")
    assert res.status_code == 200
    body = res.json()
    assert body["city"]["slug"] == "mumbai"
    assert body["chain"]["slug"] == "vistacine-cinemas"
    assert body["is_independent"] is False
    assert body["address_line2"] == "Suite 1, Maritime Arcade"
    assert body["postal_code"] == "400005"
    assert body["last_synced_at"] is not None
    assert len(body["supported_formats"]) == 2
    assert len(body["facilities"]) == 2

    missing = seeded_venues_client.get("/api/v1/venues/unknown-venue")
    assert missing.status_code == 404
    assert missing.json()["code"] == "VENUE_NOT_FOUND"

    bad_slug = seeded_venues_client.get("/api/v1/venues/Invalid_Slug")
    assert bad_slug.status_code == 400
    assert bad_slug.json()["code"] == "INVALID_SLUG"


def test_venues_and_chains_api_return_503_when_database_unavailable() -> None:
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
        chains_res = client.get("/api/v1/chains")
        assert chains_res.status_code == 503
        assert chains_res.json()["code"] == "DATABASE_UNAVAILABLE"

        venues_res = client.get("/api/v1/venues")
        assert venues_res.status_code == 503
        assert venues_res.json()["code"] == "DATABASE_UNAVAILABLE"
    finally:
        app.dependency_overrides.clear()
