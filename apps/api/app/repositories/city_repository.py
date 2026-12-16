from dataclasses import dataclass

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, joinedload

from app.core.enums import DataSourceMode
from app.models.geography import City, Country, StateRegion


@dataclass(frozen=True)
class CityListQuery:
    """Normalized filter & pagination parameters for city discovery."""

    query: str | None = None
    country: str | None = None
    state: str | None = None
    timezone: str | None = None
    active_only: bool = True
    page: int = 1
    page_size: int = 20


class CityRepository:
    """Database-backed repository for Country, StateRegion, and City entities."""

    def __init__(self, session: Session) -> None:
        self._session = session

    def list_cities(self, params: CityListQuery) -> tuple[list[City], int]:
        stmt = (
            select(City)
            .join(City.country)
            .outerjoin(City.state)
            .options(joinedload(City.country), joinedload(City.state))
        )
        count_stmt = (
            select(func.count(City.id))
            .select_from(City)
            .join(City.country)
            .outerjoin(City.state)
        )

        conditions = []
        if params.active_only:
            conditions.append(City.is_active.is_(True))

        if params.country and params.country.strip():
            conditions.append(Country.iso_code == params.country.strip().upper())

        if params.state and params.state.strip():
            state_term = params.state.strip()
            conditions.append(
                or_(
                    StateRegion.code == state_term.upper(),
                    StateRegion.name.ilike(f"%{state_term}%"),
                )
            )

        if params.timezone and params.timezone.strip():
            conditions.append(City.iana_timezone == params.timezone.strip())

        if params.query and params.query.strip():
            q_like = f"%{params.query.strip()}%"
            conditions.append(
                or_(
                    City.name.ilike(q_like),
                    City.slug.ilike(q_like),
                    StateRegion.name.ilike(q_like),
                )
            )

        if conditions:
            stmt = stmt.where(*conditions)
            count_stmt = count_stmt.where(*conditions)

        total_items = int(self._session.scalar(count_stmt) or 0)
        offset = (params.page - 1) * params.page_size
        stmt = stmt.order_by(City.name.asc()).offset(offset).limit(params.page_size)
        items = list(self._session.scalars(stmt).unique().all())
        return items, total_items

    def get_by_slug(self, slug: str) -> City | None:
        stmt = (
            select(City)
            .options(joinedload(City.country), joinedload(City.state))
            .where(City.slug == slug)
        )
        return self._session.scalars(stmt).first()


_SAMPLE_FIXTURE_CITIES: tuple[dict[str, object], ...] = (
    {
        "slug": "mumbai",
        "name": "Mumbai",
        "state_code": "MH",
        "state_name": "Maharashtra",
        "latitude": 19.076090,
        "longitude": 72.877426,
        "iana_timezone": "Asia/Kolkata",
    },
    {
        "slug": "new-delhi",
        "name": "New Delhi",
        "state_code": "DL",
        "state_name": "Delhi NCR",
        "latitude": 28.613939,
        "longitude": 77.209023,
        "iana_timezone": "Asia/Kolkata",
    },
    {
        "slug": "bengaluru",
        "name": "Bengaluru",
        "state_code": "KA",
        "state_name": "Karnataka",
        "latitude": 12.971599,
        "longitude": 77.594566,
        "iana_timezone": "Asia/Kolkata",
    },
    {
        "slug": "hyderabad",
        "name": "Hyderabad",
        "state_code": "TS",
        "state_name": "Telangana",
        "latitude": 17.385044,
        "longitude": 78.486671,
        "iana_timezone": "Asia/Kolkata",
    },
    {
        "slug": "pune",
        "name": "Pune",
        "state_code": "MH",
        "state_name": "Maharashtra",
        "latitude": 18.520430,
        "longitude": 73.856743,
        "iana_timezone": "Asia/Kolkata",
    },
)


def seed_fixture_cities(session: Session) -> int:
    """
    Idempotently seed canonical sample Indian cities into the database.
    Returns the number of newly inserted City rows.
    """
    country = session.scalar(select(Country).where(Country.iso_code == "IN"))
    if country is None:
        country = Country(iso_code="IN", name="India")
        session.add(country)
        session.flush()

    states_by_code: dict[str, StateRegion] = {
        s.code: s
        for s in session.scalars(
            select(StateRegion).where(StateRegion.country_id == country.id)
        ).all()
    }

    inserted = 0
    for entry in _SAMPLE_FIXTURE_CITIES:
        slug = str(entry["slug"])
        existing = session.scalar(select(City).where(City.slug == slug))
        if existing is not None:
            continue

        state_code = str(entry["state_code"])
        state_name = str(entry["state_name"])
        state = states_by_code.get(state_code)
        if state is None:
            state = StateRegion(
                country_id=country.id,
                code=state_code,
                name=state_name,
            )
            session.add(state)
            session.flush()
            states_by_code[state_code] = state

        session.add(
            City(
                country_id=country.id,
                state_id=state.id,
                slug=slug,
                name=str(entry["name"]),
                latitude=float(entry["latitude"]),  # type: ignore[arg-type]
                longitude=float(entry["longitude"]),  # type: ignore[arg-type]
                iana_timezone=str(entry["iana_timezone"]),
                is_active=True,
                data_source=DataSourceMode.FIXTURE.value,
                external_provider="fixture",
                external_id=f"city-{slug}",
                is_sample_fixture=True,
            )
        )
        inserted += 1

    session.commit()
    return inserted
