"""Phase 2 movie catalog domain models.

Revision ID: 20261212_0001
Revises:
Create Date: 2026-12-12 23:05:00
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "20261212_0001"
down_revision: str | Sequence[str] | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "genres",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("slug", sa.String(length=80), nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("external_id", sa.String(length=64), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_genres")),
        sa.UniqueConstraint("name", name=op.f("uq_genres_name")),
        sa.UniqueConstraint("slug", name=op.f("uq_genres_slug")),
    )
    op.create_index(op.f("ix_genres_external_id"), "genres", ["external_id"], unique=False)
    op.create_index(op.f("ix_genres_slug"), "genres", ["slug"], unique=True)

    op.create_table(
        "people",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("name", sa.String(length=200), nullable=False),
        sa.Column("biography", sa.Text(), nullable=True),
        sa.Column("profile_path", sa.String(length=512), nullable=True),
        sa.Column("external_provider", sa.String(length=32), nullable=True),
        sa.Column("external_id", sa.String(length=64), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_people")),
        sa.UniqueConstraint(
            "external_provider",
            "external_id",
            name="uq_people_external_provider_external_id",
        ),
    )
    op.create_index(op.f("ix_people_name"), "people", ["name"], unique=False)

    op.create_table(
        "movies",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("slug", sa.String(length=160), nullable=False),
        sa.Column("original_title", sa.String(length=255), nullable=True),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("tagline", sa.String(length=300), nullable=True),
        sa.Column("overview", sa.Text(), nullable=False),
        sa.Column("release_date", sa.Date(), nullable=True),
        sa.Column("release_label", sa.String(length=120), nullable=False),
        sa.Column("status", sa.String(length=32), nullable=False),
        sa.Column("runtime_minutes", sa.Integer(), nullable=True),
        sa.Column("certification", sa.String(length=32), nullable=True),
        sa.Column("original_language", sa.String(length=64), nullable=False),
        sa.Column("poster_url", sa.String(length=512), nullable=False),
        sa.Column("backdrop_url", sa.String(length=512), nullable=True),
        sa.Column("data_source", sa.String(length=32), nullable=False),
        sa.Column("external_provider", sa.String(length=32), nullable=True),
        sa.Column("external_id", sa.String(length=64), nullable=True),
        sa.Column("imdb_id", sa.String(length=32), nullable=True),
        sa.Column("is_sample_fixture", sa.Boolean(), nullable=False),
        sa.Column("featured_in_hero", sa.Boolean(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.CheckConstraint(
            "runtime_minutes IS NULL OR runtime_minutes > 0",
            name=op.f("ck_movies_runtime_minutes_positive"),
        ),
        sa.CheckConstraint(
            "status IN ('now_showing', 'coming_soon')",
            name=op.f("ck_movies_status_valid"),
        ),
        sa.CheckConstraint(
            "data_source IN ('fixture', 'tmdb', 'operator')",
            name=op.f("ck_movies_data_source_valid"),
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_movies")),
        sa.UniqueConstraint("slug", name=op.f("uq_movies_slug")),
        sa.UniqueConstraint(
            "external_provider",
            "external_id",
            name="uq_movies_external_provider_external_id",
        ),
    )
    op.create_index(op.f("ix_movies_data_source"), "movies", ["data_source"], unique=False)
    op.create_index(
        op.f("ix_movies_original_language"),
        "movies",
        ["original_language"],
        unique=False,
    )
    op.create_index(op.f("ix_movies_release_date"), "movies", ["release_date"], unique=False)
    op.create_index(op.f("ix_movies_slug"), "movies", ["slug"], unique=True)
    op.create_index(op.f("ix_movies_status"), "movies", ["status"], unique=False)
    op.create_index(op.f("ix_movies_title"), "movies", ["title"], unique=False)

    op.create_table(
        "movie_genres",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("movie_id", sa.Uuid(), nullable=False),
        sa.Column("genre_id", sa.Uuid(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["genre_id"],
            ["genres.id"],
            name=op.f("fk_movie_genres_genre_id_genres"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["movie_id"],
            ["movies.id"],
            name=op.f("fk_movie_genres_movie_id_movies"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_movie_genres")),
        sa.UniqueConstraint("movie_id", "genre_id", name="uq_movie_genres_movie_genre"),
    )
    op.create_index(op.f("ix_movie_genres_genre_id"), "movie_genres", ["genre_id"], unique=False)
    op.create_index(op.f("ix_movie_genres_movie_id"), "movie_genres", ["movie_id"], unique=False)

    op.create_table(
        "movie_media",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("movie_id", sa.Uuid(), nullable=False),
        sa.Column("media_type", sa.String(length=32), nullable=False),
        sa.Column("provider_key", sa.String(length=128), nullable=True),
        sa.Column("url", sa.String(length=512), nullable=False),
        sa.Column("title", sa.String(length=255), nullable=True),
        sa.Column("aspect_ratio", sa.String(length=32), nullable=True),
        sa.Column("is_primary", sa.Boolean(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.CheckConstraint(
            "media_type IN ('poster', 'backdrop', 'trailer', 'teaser', 'still')",
            name=op.f("ck_movie_media_media_type_valid"),
        ),
        sa.ForeignKeyConstraint(
            ["movie_id"],
            ["movies.id"],
            name=op.f("fk_movie_media_movie_id_movies"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_movie_media")),
    )
    op.create_index(op.f("ix_movie_media_movie_id"), "movie_media", ["movie_id"], unique=False)
    op.create_index(
        "ix_movie_media_movie_primary",
        "movie_media",
        ["movie_id", "media_type", "is_primary"],
        unique=False,
    )

    op.create_table(
        "movie_credits",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("movie_id", sa.Uuid(), nullable=False),
        sa.Column("person_id", sa.Uuid(), nullable=False),
        sa.Column("credit_type", sa.String(length=16), nullable=False),
        sa.Column("character_name", sa.String(length=255), nullable=True),
        sa.Column("job", sa.String(length=120), nullable=True),
        sa.Column("department", sa.String(length=120), nullable=True),
        sa.Column("billing_order", sa.Integer(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.CheckConstraint(
            "credit_type IN ('cast', 'crew')",
            name=op.f("ck_movie_credits_credit_type_valid"),
        ),
        sa.ForeignKeyConstraint(
            ["movie_id"],
            ["movies.id"],
            name=op.f("fk_movie_credits_movie_id_movies"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["person_id"],
            ["people.id"],
            name=op.f("fk_movie_credits_person_id_people"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_movie_credits")),
    )
    op.create_index(op.f("ix_movie_credits_movie_id"), "movie_credits", ["movie_id"], unique=False)
    op.create_index(
        op.f("ix_movie_credits_person_id"),
        "movie_credits",
        ["person_id"],
        unique=False,
    )
    op.create_index(
        "ix_movie_credits_movie_role_order",
        "movie_credits",
        ["movie_id", "credit_type", "billing_order"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_movie_credits_movie_role_order", table_name="movie_credits")
    op.drop_index(op.f("ix_movie_credits_person_id"), table_name="movie_credits")
    op.drop_index(op.f("ix_movie_credits_movie_id"), table_name="movie_credits")
    op.drop_table("movie_credits")

    op.drop_index("ix_movie_media_movie_primary", table_name="movie_media")
    op.drop_index(op.f("ix_movie_media_movie_id"), table_name="movie_media")
    op.drop_table("movie_media")

    op.drop_index(op.f("ix_movie_genres_movie_id"), table_name="movie_genres")
    op.drop_index(op.f("ix_movie_genres_genre_id"), table_name="movie_genres")
    op.drop_table("movie_genres")

    op.drop_index(op.f("ix_movies_title"), table_name="movies")
    op.drop_index(op.f("ix_movies_status"), table_name="movies")
    op.drop_index(op.f("ix_movies_slug"), table_name="movies")
    op.drop_index(op.f("ix_movies_release_date"), table_name="movies")
    op.drop_index(op.f("ix_movies_original_language"), table_name="movies")
    op.drop_index(op.f("ix_movies_data_source"), table_name="movies")
    op.drop_table("movies")

    op.drop_index(op.f("ix_people_name"), table_name="people")
    op.drop_table("people")

    op.drop_index(op.f("ix_genres_slug"), table_name="genres")
    op.drop_index(op.f("ix_genres_external_id"), table_name="genres")
    op.drop_table("genres")
