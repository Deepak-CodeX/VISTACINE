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

from app.models import Base, Genre, Movie, MovieCredit, MovieGenre, MovieMedia, Person


@pytest.fixture()
def sqlite_session() -> Session:
    engine = create_engine("sqlite:///:memory:")

    @event.listens_for(engine, "connect")
    def _set_sqlite_pragma(dbapi_connection: Any, _connection_record: Any) -> None:
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    Base.metadata.create_all(engine)
    with Session(engine) as session:
        yield session


def test_movie_models_relationships_and_cascades(sqlite_session: Session) -> None:
    genre = Genre(slug="drama", name="Drama")
    person = Person(
        name="Aarav Menon",
        external_provider="fixture",
        external_id="per-1",
    )
    movie = Movie(
        slug="monsoon-meridian",
        title="Monsoon Meridian",
        original_title="Monsoon Meridian",
        overview="An architectural chronicle of a coastal cinema.",
        release_label="Sample Fixture · Now Showing",
        status="now_showing",
        runtime_minutes=138,
        original_language="Hindi",
        poster_url="/posters/monsoon-meridian.svg",
        data_source="fixture",
        is_sample_fixture=True,
    )
    sqlite_session.add_all([genre, person, movie])
    sqlite_session.flush()

    sqlite_session.add(MovieGenre(movie_id=movie.id, genre_id=genre.id))
    sqlite_session.add(
        MovieMedia(
            movie_id=movie.id,
            media_type="poster",
            url="/posters/monsoon-meridian.svg",
            aspect_ratio="2:3",
            is_primary=True,
        )
    )
    sqlite_session.add(
        MovieCredit(
            movie_id=movie.id,
            person_id=person.id,
            credit_type="cast",
            character_name="Kabir",
            billing_order=0,
        )
    )
    sqlite_session.commit()

    sqlite_session.refresh(movie)
    assert len(movie.genre_links) == 1
    assert movie.genre_links[0].genre.name == "Drama"
    assert len(movie.media_items) == 1
    assert movie.credits[0].person.name == "Aarav Menon"

    # Deleting movie cascades to join, media, and credit tables without deleting Genre/Person
    sqlite_session.delete(movie)
    sqlite_session.commit()
    assert sqlite_session.query(MovieGenre).count() == 0
    assert sqlite_session.query(MovieMedia).count() == 0
    assert sqlite_session.query(MovieCredit).count() == 0
    assert sqlite_session.query(Genre).count() == 1
    assert sqlite_session.query(Person).count() == 1


def test_movie_constraints_enforce_uniqueness_and_validity(sqlite_session: Session) -> None:
    m1 = Movie(
        slug="unique-film",
        title="Unique Film",
        overview="Overview.",
        release_label="Sample",
        status="now_showing",
        runtime_minutes=120,
        original_language="English",
        poster_url="/posters/glass-nocturne.svg",
        data_source="fixture",
        is_sample_fixture=True,
    )
    sqlite_session.add(m1)
    sqlite_session.commit()

    duplicate_slug = Movie(
        slug="unique-film",
        title="Another Title",
        overview="Overview 2.",
        release_label="Sample",
        status="now_showing",
        original_language="English",
        poster_url="/posters/glass-nocturne.svg",
        data_source="fixture",
        is_sample_fixture=True,
    )
    sqlite_session.add(duplicate_slug)
    with pytest.raises(IntegrityError):
        sqlite_session.commit()
    sqlite_session.rollback()

    invalid_runtime = Movie(
        slug="zero-runtime",
        title="Zero Runtime",
        overview="Overview 3.",
        release_label="Sample",
        status="now_showing",
        runtime_minutes=0,
        original_language="English",
        poster_url="/posters/glass-nocturne.svg",
        data_source="fixture",
        is_sample_fixture=True,
    )
    sqlite_session.add(invalid_runtime)
    with pytest.raises(IntegrityError):
        sqlite_session.commit()


def test_alembic_upgrade_downgrade_and_postgres_sql_generation(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    api_dir = Path(__file__).resolve().parents[1]
    db_file = tmp_path / "alembic_verify.db"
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
            "genres",
            "people",
            "movies",
            "movie_genres",
            "movie_media",
            "movie_credits",
        }.issubset(tables)

        command.downgrade(cfg, "base")
        tables_after_downgrade = set(inspect(engine).get_table_names())
        assert "movies" not in tables_after_downgrade
        assert "genres" not in tables_after_downgrade

        command.upgrade(cfg, "head")
        assert "movies" in set(inspect(engine).get_table_names())
        engine.dispose()

        # Verify offline PostgreSQL DDL script compiles cleanly without live Postgres
        pg_buffer = StringIO()
        pg_cfg = Config(str(api_dir / "alembic.ini"), stdout=pg_buffer)
        pg_cfg.set_main_option("script_location", str(api_dir / "migrations"))
        monkeypatch.setenv(
            "DATABASE_URL",
            "postgresql+psycopg://vistacine:vistacine_dev@localhost:5432/vistacine",
        )
        get_settings.cache_clear()
        with redirect_stdout(pg_buffer):
            command.upgrade(pg_cfg, "head", sql=True)
        sql_output = pg_buffer.getvalue()
        assert "CREATE TABLE movies" in sql_output
        assert "CREATE TABLE movie_credits" in sql_output
    finally:
        get_settings.cache_clear()
