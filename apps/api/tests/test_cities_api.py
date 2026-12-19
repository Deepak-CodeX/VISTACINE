from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import get_db
from app.core.enums import DataSourceMode
from app.main import app
from app.models import Base, City, Country
from app.repositories.city_repository import seed_fixture_cities


@pytest.fixture()
def seeded_cities_client() -> TestClient:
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
        seed_fixture_cities(session)
        uk = Country(iso_code="GB", name="United Kingdom")
        session.add(uk)
        session.flush()
        session.add(
            City(
                country_id=uk.id,
                state_id=None,
                slug="london",
                name="London",
                latitude=51.5072,
                longitude=-0.1276,
                iana_timezone="Europe/London",
                is_active=True,
                data_source=DataSourceMode.OPERATOR.value,
                is_sample_fixture=False,
            )
        )
        session.add(
            City(
                country_id=uk.id,
                state_id=None,
                slug="manchester-upcoming",
                name="Manchester Upcoming",
                latitude=53.4808,
                longitude=-2.2426,
                iana_timezone="Europe/London",
                is_active=False,
                data_source=DataSourceMode.OPERATOR.value,
                is_sample_fixture=False,
            )
        )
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


def test_list_cities_filtering_and_pagination(seeded_cities_client: TestClient) -> None:
    page1 = seeded_cities_client.get("/api/v1/cities?page=1&page_size=2")
    assert page1.status_code == 200
    payload = page1.json()
    assert len(payload["items"]) == 2
    assert payload["pagination"]["total_items"] == 6
    assert payload["pagination"]["total_pages"] == 3
    assert payload["pagination"]["has_next"] is True
    assert payload["items"][0]["name"] == "Bengaluru"

    # Search query & state filter
    mh_res = seeded_cities_client.get("/api/v1/cities?country=in&state=MH")
    assert mh_res.status_code == 200
    assert [c["slug"] for c in mh_res.json()["items"]] == ["mumbai", "pune"]

    # Search by query string
    search_res = seeded_cities_client.get("/api/v1/cities?q=karnataka")
    assert search_res.status_code == 200
    assert [c["slug"] for c in search_res.json()["items"]] == ["bengaluru"]

    # Filter by IANA timezone & active_only=false
    uk_all = seeded_cities_client.get(
        "/api/v1/cities?timezone=Europe/London&active_only=false"
    )
    assert uk_all.status_code == 200
    assert [c["slug"] for c in uk_all.json()["items"]] == [
        "london",
        "manchester-upcoming",
    ]


def test_get_city_by_slug_and_validation_errors(seeded_cities_client: TestClient) -> None:
    res = seeded_cities_client.get("/api/v1/cities/mumbai")
    assert res.status_code == 200
    body = res.json()
    assert body["name"] == "Mumbai"
    assert body["country"]["iso_code"] == "IN"
    assert body["state"]["code"] == "MH"
    assert body["iana_timezone"] == "Asia/Kolkata"
    assert body["is_sample_fixture"] is True

    missing = seeded_cities_client.get("/api/v1/cities/unknown-city")
    assert missing.status_code == 404
    assert missing.json()["code"] == "CITY_NOT_FOUND"

    bad_slug = seeded_cities_client.get("/api/v1/cities/INVALID_SLUG")
    assert bad_slug.status_code == 400
    assert bad_slug.json()["code"] == "INVALID_SLUG"

    bad_tz = seeded_cities_client.get("/api/v1/cities?timezone=%2B05:30")
    assert bad_tz.status_code == 400
    assert bad_tz.json()["code"] == "INVALID_TIMEZONE"


def test_cities_api_returns_503_when_database_unavailable() -> None:
    class FailingSession:
        def scalar(self, *_args: Any, **_kwargs: Any) -> Any:
            raise OperationalError("SELECT 1", {}, Exception("Database unreachable"))

        def scalars(self, *_args: Any, **_kwargs: Any) -> Any:
            raise OperationalError("SELECT 1", {}, Exception("Database unreachable"))

    def _override_failing_db():
        yield FailingSession()

    app.dependency_overrides[get_db] = _override_failing_db
    try:
        client = TestClient(app)
        res = client.get("/api/v1/cities")
        assert res.status_code == 503
        assert res.json()["code"] == "DATABASE_UNAVAILABLE"
    finally:
        app.dependency_overrides.clear()
