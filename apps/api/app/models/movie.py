import uuid
from datetime import date

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.enums import DataSourceMode, MovieStatus
from app.models.base import Base, TimestampMixin


class Genre(Base, TimestampMixin):
    """Normalized film genre."""

    __tablename__ = "genres"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    slug: Mapped[str] = mapped_column(String(80), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)
    external_id: Mapped[str | None] = mapped_column(String(64), index=True, nullable=True)

    movie_links: Mapped[list["MovieGenre"]] = relationship(
        back_populates="genre",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class Person(Base, TimestampMixin):
    """Actor, director, writer, or crew contributor."""

    __tablename__ = "people"
    __table_args__ = (
        UniqueConstraint(
            "external_provider",
            "external_id",
            name="uq_people_external_provider_external_id",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(200), index=True, nullable=False)
    biography: Mapped[str | None] = mapped_column(Text, nullable=True)
    profile_path: Mapped[str | None] = mapped_column(String(512), nullable=True)
    external_provider: Mapped[str | None] = mapped_column(String(32), nullable=True)
    external_id: Mapped[str | None] = mapped_column(String(64), nullable=True)

    credits: Mapped[list["MovieCredit"]] = relationship(
        back_populates="person",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class Movie(Base, TimestampMixin):
    """Canonical film catalogue entity."""

    __tablename__ = "movies"
    __table_args__ = (
        CheckConstraint(
            "runtime_minutes IS NULL OR runtime_minutes > 0",
            name="runtime_minutes_positive",
        ),
        CheckConstraint(
            "status IN ('now_showing', 'coming_soon')",
            name="status_valid",
        ),
        CheckConstraint(
            "data_source IN ('fixture', 'tmdb', 'operator')",
            name="data_source_valid",
        ),
        UniqueConstraint(
            "external_provider",
            "external_id",
            name="uq_movies_external_provider_external_id",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    slug: Mapped[str] = mapped_column(String(160), unique=True, index=True, nullable=False)
    original_title: Mapped[str | None] = mapped_column(String(255), nullable=True)
    title: Mapped[str] = mapped_column(String(255), index=True, nullable=False)
    tagline: Mapped[str | None] = mapped_column(String(300), nullable=True)
    overview: Mapped[str] = mapped_column(Text, nullable=False)
    release_date: Mapped[date | None] = mapped_column(Date, index=True, nullable=True)
    release_label: Mapped[str] = mapped_column(String(120), nullable=False)
    status: Mapped[str] = mapped_column(
        String(32), index=True, nullable=False, default=MovieStatus.NOW_SHOWING.value
    )
    runtime_minutes: Mapped[int | None] = mapped_column(Integer, nullable=True)
    certification: Mapped[str | None] = mapped_column(String(32), nullable=True)
    original_language: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    poster_url: Mapped[str] = mapped_column(String(512), nullable=False)
    backdrop_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    data_source: Mapped[str] = mapped_column(
        String(32), index=True, nullable=False, default=DataSourceMode.FIXTURE.value
    )
    external_provider: Mapped[str | None] = mapped_column(String(32), nullable=True)
    external_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    imdb_id: Mapped[str | None] = mapped_column(String(32), nullable=True)
    is_sample_fixture: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    featured_in_hero: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    genre_links: Mapped[list["MovieGenre"]] = relationship(
        back_populates="movie",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    media_items: Mapped[list["MovieMedia"]] = relationship(
        back_populates="movie",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    credits: Mapped[list["MovieCredit"]] = relationship(
        back_populates="movie",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class MovieGenre(Base, TimestampMixin):
    """Normalized many-to-many association between movies and genres."""

    __tablename__ = "movie_genres"
    __table_args__ = (
        UniqueConstraint("movie_id", "genre_id", name="uq_movie_genres_movie_genre"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    movie_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("movies.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    genre_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("genres.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )

    movie: Mapped[Movie] = relationship(back_populates="genre_links")
    genre: Mapped[Genre] = relationship(back_populates="movie_links")


class MovieMedia(Base, TimestampMixin):
    """Poster, backdrop, trailer, teaser, or still associated with a movie."""

    __tablename__ = "movie_media"
    __table_args__ = (
        CheckConstraint(
            "media_type IN ('poster', 'backdrop', 'trailer', 'teaser', 'still')",
            name="media_type_valid",
        ),
        Index("ix_movie_media_movie_primary", "movie_id", "media_type", "is_primary"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    movie_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("movies.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    media_type: Mapped[str] = mapped_column(String(32), nullable=False)
    provider_key: Mapped[str | None] = mapped_column(String(128), nullable=True)
    url: Mapped[str] = mapped_column(String(512), nullable=False)
    title: Mapped[str | None] = mapped_column(String(255), nullable=True)
    aspect_ratio: Mapped[str | None] = mapped_column(String(32), nullable=True)
    is_primary: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    movie: Mapped[Movie] = relationship(back_populates="media_items")


class MovieCredit(Base, TimestampMixin):
    """Normalized cast and crew credit linking a movie to a person."""

    __tablename__ = "movie_credits"
    __table_args__ = (
        CheckConstraint(
            "credit_type IN ('cast', 'crew')",
            name="credit_type_valid",
        ),
        Index("ix_movie_credits_movie_role_order", "movie_id", "credit_type", "billing_order"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    movie_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("movies.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    person_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("people.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    credit_type: Mapped[str] = mapped_column(String(16), nullable=False)
    character_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    job: Mapped[str | None] = mapped_column(String(120), nullable=True)
    department: Mapped[str | None] = mapped_column(String(120), nullable=True)
    billing_order: Mapped[int | None] = mapped_column(Integer, nullable=True)

    movie: Mapped[Movie] = relationship(back_populates="credits")
    person: Mapped[Person] = relationship(back_populates="credits")
