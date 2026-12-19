"""Phase 3 Milestone 1 city and geographical domain models.

Revision ID: 20261217_0002
Revises: 20261212_0001
Create Date: 2026-12-17 01:35:00
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "20261217_0002"
down_revision: str | Sequence[str] | None = "20261212_0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "countries",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("iso_code", sa.String(length=2), nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False),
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
        sa.CheckConstraint("length(iso_code) = 2", name=op.f("ck_countries_iso_code_length")),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_countries")),
        sa.UniqueConstraint("iso_code", name=op.f("uq_countries_iso_code")),
        sa.UniqueConstraint("name", name=op.f("uq_countries_name")),
    )
    op.create_index(op.f("ix_countries_iso_code"), "countries", ["iso_code"], unique=True)

    op.create_table(
        "states",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("country_id", sa.Uuid(), nullable=False),
        sa.Column("code", sa.String(length=16), nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False),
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
            ["country_id"],
            ["countries.id"],
            name=op.f("fk_states_country_id_countries"),
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_states")),
        sa.UniqueConstraint("country_id", "code", name="uq_states_country_code"),
        sa.UniqueConstraint("country_id", "name", name="uq_states_country_name"),
    )
    op.create_index(op.f("ix_states_country_id"), "states", ["country_id"], unique=False)

    op.create_table(
        "cities",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("country_id", sa.Uuid(), nullable=False),
        sa.Column("state_id", sa.Uuid(), nullable=True),
        sa.Column("slug", sa.String(length=120), nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("latitude", sa.Numeric(precision=9, scale=6), nullable=False),
        sa.Column("longitude", sa.Numeric(precision=9, scale=6), nullable=False),
        sa.Column("iana_timezone", sa.String(length=64), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column("data_source", sa.String(length=32), nullable=False),
        sa.Column("external_provider", sa.String(length=32), nullable=True),
        sa.Column("external_id", sa.String(length=64), nullable=True),
        sa.Column("is_sample_fixture", sa.Boolean(), nullable=False),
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
            "latitude >= -90 AND latitude <= 90",
            name=op.f("ck_cities_latitude_range"),
        ),
        sa.CheckConstraint(
            "longitude >= -180 AND longitude <= 180",
            name=op.f("ck_cities_longitude_range"),
        ),
        sa.CheckConstraint(
            "data_source IN ('fixture', 'tmdb', 'operator')",
            name=op.f("ck_cities_data_source_valid"),
        ),
        sa.ForeignKeyConstraint(
            ["country_id"],
            ["countries.id"],
            name=op.f("fk_cities_country_id_countries"),
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["state_id"],
            ["states.id"],
            name=op.f("fk_cities_state_id_states"),
            ondelete="SET NULL",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_cities")),
        sa.UniqueConstraint("slug", name=op.f("uq_cities_slug")),
        sa.UniqueConstraint(
            "external_provider",
            "external_id",
            name="uq_cities_external_provider_external_id",
        ),
    )
    op.create_index("ix_cities_country_active_name", "cities", ["country_id", "is_active", "name"])
    op.create_index(op.f("ix_cities_country_id"), "cities", ["country_id"], unique=False)
    op.create_index(op.f("ix_cities_data_source"), "cities", ["data_source"], unique=False)
    op.create_index(op.f("ix_cities_iana_timezone"), "cities", ["iana_timezone"], unique=False)
    op.create_index(op.f("ix_cities_is_active"), "cities", ["is_active"], unique=False)
    op.create_index(op.f("ix_cities_name"), "cities", ["name"], unique=False)
    op.create_index(op.f("ix_cities_slug"), "cities", ["slug"], unique=True)
    op.create_index(op.f("ix_cities_state_id"), "cities", ["state_id"], unique=False)


def downgrade() -> None:
    op.drop_index(op.f("ix_cities_state_id"), table_name="cities")
    op.drop_index(op.f("ix_cities_slug"), table_name="cities")
    op.drop_index(op.f("ix_cities_name"), table_name="cities")
    op.drop_index(op.f("ix_cities_is_active"), table_name="cities")
    op.drop_index(op.f("ix_cities_iana_timezone"), table_name="cities")
    op.drop_index(op.f("ix_cities_data_source"), table_name="cities")
    op.drop_index(op.f("ix_cities_country_id"), table_name="cities")
    op.drop_index("ix_cities_country_active_name", table_name="cities")
    op.drop_table("cities")

    op.drop_index(op.f("ix_states_country_id"), table_name="states")
    op.drop_table("states")

    op.drop_index(op.f("ix_countries_iso_code"), table_name="countries")
    op.drop_table("countries")
