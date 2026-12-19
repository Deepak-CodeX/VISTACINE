"""Phase 3 Milestone 2 cinema chain and venue domain models.

Revision ID: 20261219_0003
Revises: 20261217_0002
Create Date: 2026-12-19 23:55:00
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "20261219_0003"
down_revision: str | Sequence[str] | None = "20261217_0002"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "cinema_chains",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("headquarters_country_id", sa.Uuid(), nullable=True),
        sa.Column("slug", sa.String(length=120), nullable=False),
        sa.Column("name", sa.String(length=160), nullable=False),
        sa.Column("legal_name", sa.String(length=200), nullable=True),
        sa.Column("website_url", sa.String(length=512), nullable=True),
        sa.Column("support_email", sa.String(length=254), nullable=True),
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
            "data_source IN ('fixture', 'tmdb', 'operator')",
            name=op.f("ck_cinema_chains_data_source_valid"),
        ),
        sa.ForeignKeyConstraint(
            ["headquarters_country_id"],
            ["countries.id"],
            name=op.f("fk_cinema_chains_headquarters_country_id_countries"),
            ondelete="SET NULL",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_cinema_chains")),
        sa.UniqueConstraint("name", name=op.f("uq_cinema_chains_name")),
        sa.UniqueConstraint("slug", name=op.f("uq_cinema_chains_slug")),
        sa.UniqueConstraint(
            "external_provider",
            "external_id",
            name="uq_cinema_chains_external_provider_external_id",
        ),
    )
    op.create_index(
        "ix_cinema_chains_active_name",
        "cinema_chains",
        ["is_active", "name"],
        unique=False,
    )
    op.create_index(
        op.f("ix_cinema_chains_data_source"),
        "cinema_chains",
        ["data_source"],
        unique=False,
    )
    op.create_index(
        op.f("ix_cinema_chains_headquarters_country_id"),
        "cinema_chains",
        ["headquarters_country_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_cinema_chains_is_active"),
        "cinema_chains",
        ["is_active"],
        unique=False,
    )
    op.create_index(op.f("ix_cinema_chains_name"), "cinema_chains", ["name"], unique=True)
    op.create_index(op.f("ix_cinema_chains_slug"), "cinema_chains", ["slug"], unique=True)

    op.create_table(
        "venues",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("city_id", sa.Uuid(), nullable=False),
        sa.Column("chain_id", sa.Uuid(), nullable=True),
        sa.Column("slug", sa.String(length=160), nullable=False),
        sa.Column("name", sa.String(length=200), nullable=False),
        sa.Column("operating_status", sa.String(length=32), nullable=False),
        sa.Column("address_line1", sa.String(length=255), nullable=False),
        sa.Column("address_line2", sa.String(length=255), nullable=True),
        sa.Column("district", sa.String(length=120), nullable=True),
        sa.Column("postal_code", sa.String(length=32), nullable=True),
        sa.Column("latitude", sa.Numeric(precision=9, scale=6), nullable=True),
        sa.Column("longitude", sa.Numeric(precision=9, scale=6), nullable=True),
        sa.Column("iana_timezone", sa.String(length=64), nullable=False),
        sa.Column("phone_number", sa.String(length=40), nullable=True),
        sa.Column("website_url", sa.String(length=512), nullable=True),
        sa.Column("image_url", sa.String(length=512), nullable=True),
        sa.Column("signature_feature", sa.String(length=300), nullable=True),
        sa.Column("data_source", sa.String(length=32), nullable=False),
        sa.Column("external_provider", sa.String(length=32), nullable=True),
        sa.Column("external_id", sa.String(length=64), nullable=True),
        sa.Column("is_sample_fixture", sa.Boolean(), nullable=False),
        sa.Column("last_synced_at", sa.DateTime(timezone=True), nullable=True),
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
            "latitude IS NULL OR (latitude >= -90 AND latitude <= 90)",
            name=op.f("ck_venues_latitude_range"),
        ),
        sa.CheckConstraint(
            "longitude IS NULL OR (longitude >= -180 AND longitude <= 180)",
            name=op.f("ck_venues_longitude_range"),
        ),
        sa.CheckConstraint(
            "operating_status IN ('active', 'coming_soon', 'temporarily_closed', 'inactive')",
            name=op.f("ck_venues_operating_status_valid"),
        ),
        sa.CheckConstraint(
            "data_source IN ('fixture', 'tmdb', 'operator')",
            name=op.f("ck_venues_data_source_valid"),
        ),
        sa.ForeignKeyConstraint(
            ["chain_id"],
            ["cinema_chains.id"],
            name=op.f("fk_venues_chain_id_cinema_chains"),
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["city_id"],
            ["cities.id"],
            name=op.f("fk_venues_city_id_cities"),
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_venues")),
        sa.UniqueConstraint("slug", name=op.f("uq_venues_slug")),
        sa.UniqueConstraint(
            "external_provider",
            "external_id",
            name="uq_venues_external_provider_external_id",
        ),
    )
    op.create_index("ix_venues_chain_status", "venues", ["chain_id", "operating_status"])
    op.create_index(op.f("ix_venues_chain_id"), "venues", ["chain_id"], unique=False)
    op.create_index(
        "ix_venues_city_status_name",
        "venues",
        ["city_id", "operating_status", "name"],
    )
    op.create_index(op.f("ix_venues_city_id"), "venues", ["city_id"], unique=False)
    op.create_index(op.f("ix_venues_data_source"), "venues", ["data_source"], unique=False)
    op.create_index(op.f("ix_venues_district"), "venues", ["district"], unique=False)
    op.create_index(op.f("ix_venues_iana_timezone"), "venues", ["iana_timezone"], unique=False)
    op.create_index(op.f("ix_venues_name"), "venues", ["name"], unique=False)
    op.create_index(
        op.f("ix_venues_operating_status"),
        "venues",
        ["operating_status"],
        unique=False,
    )
    op.create_index(op.f("ix_venues_slug"), "venues", ["slug"], unique=True)

    op.create_table(
        "venue_formats",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("venue_id", sa.Uuid(), nullable=False),
        sa.Column("format_code", sa.String(length=40), nullable=False),
        sa.Column("display_name", sa.String(length=80), nullable=False),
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
            "format_code IN ("
            "'standard_2d', 'imax', 'dolby_cinema', '4dx', "
            "'luxe', 'directors_salon', 'laser_projection'"
            ")",
            name=op.f("ck_venue_formats_format_code_valid"),
        ),
        sa.ForeignKeyConstraint(
            ["venue_id"],
            ["venues.id"],
            name=op.f("fk_venue_formats_venue_id_venues"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_venue_formats")),
        sa.UniqueConstraint("venue_id", "format_code", name="uq_venue_formats_venue_code"),
    )
    op.create_index(
        op.f("ix_venue_formats_format_code"),
        "venue_formats",
        ["format_code"],
        unique=False,
    )
    op.create_index(
        op.f("ix_venue_formats_venue_id"),
        "venue_formats",
        ["venue_id"],
        unique=False,
    )

    op.create_table(
        "venue_facilities",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("venue_id", sa.Uuid(), nullable=False),
        sa.Column("facility_code", sa.String(length=48), nullable=False),
        sa.Column("display_name", sa.String(length=100), nullable=False),
        sa.Column("details", sa.String(length=240), nullable=True),
        sa.Column("is_accessible_feature", sa.Boolean(), nullable=False),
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
            "facility_code IN ("
            "'wheelchair_access', 'companion_seating', 'assistive_listening', "
            "'closed_captioning', 'elevators', 'valet_parking', 'accessible_parking', "
            "'gourmet_lounge', 'recliner_seating', 'fnb_service'"
            ")",
            name=op.f("ck_venue_facilities_facility_code_valid"),
        ),
        sa.ForeignKeyConstraint(
            ["venue_id"],
            ["venues.id"],
            name=op.f("fk_venue_facilities_venue_id_venues"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_venue_facilities")),
        sa.UniqueConstraint("venue_id", "facility_code", name="uq_venue_facilities_venue_code"),
    )
    op.create_index(
        op.f("ix_venue_facilities_facility_code"),
        "venue_facilities",
        ["facility_code"],
        unique=False,
    )
    op.create_index(
        op.f("ix_venue_facilities_venue_id"),
        "venue_facilities",
        ["venue_id"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_venue_facilities_venue_id"), table_name="venue_facilities")
    op.drop_index(op.f("ix_venue_facilities_facility_code"), table_name="venue_facilities")
    op.drop_table("venue_facilities")

    op.drop_index(op.f("ix_venue_formats_venue_id"), table_name="venue_formats")
    op.drop_index(op.f("ix_venue_formats_format_code"), table_name="venue_formats")
    op.drop_table("venue_formats")

    op.drop_index(op.f("ix_venues_slug"), table_name="venues")
    op.drop_index(op.f("ix_venues_operating_status"), table_name="venues")
    op.drop_index(op.f("ix_venues_name"), table_name="venues")
    op.drop_index(op.f("ix_venues_iana_timezone"), table_name="venues")
    op.drop_index(op.f("ix_venues_district"), table_name="venues")
    op.drop_index(op.f("ix_venues_data_source"), table_name="venues")
    op.drop_index(op.f("ix_venues_city_id"), table_name="venues")
    op.drop_index("ix_venues_city_status_name", table_name="venues")
    op.drop_index(op.f("ix_venues_chain_id"), table_name="venues")
    op.drop_index("ix_venues_chain_status", table_name="venues")
    op.drop_table("venues")

    op.drop_index(op.f("ix_cinema_chains_slug"), table_name="cinema_chains")
    op.drop_index(op.f("ix_cinema_chains_name"), table_name="cinema_chains")
    op.drop_index(op.f("ix_cinema_chains_is_active"), table_name="cinema_chains")
    op.drop_index(
        op.f("ix_cinema_chains_headquarters_country_id"),
        table_name="cinema_chains",
    )
    op.drop_index(op.f("ix_cinema_chains_data_source"), table_name="cinema_chains")
    op.drop_index("ix_cinema_chains_active_name", table_name="cinema_chains")
    op.drop_table("cinema_chains")
