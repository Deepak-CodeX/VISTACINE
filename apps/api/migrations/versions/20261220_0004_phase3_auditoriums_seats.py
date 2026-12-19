"""Phase 3 Milestone 3 auditorium and seating architecture models.

Revision ID: 20261220_0004
Revises: 20261219_0003
Create Date: 2026-12-20 01:05:00
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "20261220_0004"
down_revision: str | Sequence[str] | None = "20261219_0003"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "auditoriums",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("venue_id", sa.Uuid(), nullable=False),
        sa.Column("slug", sa.String(length=120), nullable=False),
        sa.Column("screen_number", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("primary_format", sa.String(length=40), nullable=False),
        sa.Column("operating_status", sa.String(length=32), nullable=False),
        sa.Column("declared_capacity", sa.Integer(), nullable=False),
        sa.Column("layout_rows", sa.Integer(), nullable=False),
        sa.Column("layout_columns", sa.Integer(), nullable=False),
        sa.Column("has_balcony", sa.Boolean(), nullable=False),
        sa.Column("projection_system", sa.String(length=120), nullable=True),
        sa.Column("audio_system", sa.String(length=120), nullable=True),
        sa.Column("screen_width_meters", sa.Numeric(precision=5, scale=2), nullable=True),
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
            "screen_number >= 1",
            name=op.f("ck_auditoriums_screen_number_positive"),
        ),
        sa.CheckConstraint(
            "declared_capacity > 0",
            name=op.f("ck_auditoriums_declared_capacity_positive"),
        ),
        sa.CheckConstraint("layout_rows > 0", name=op.f("ck_auditoriums_layout_rows_positive")),
        sa.CheckConstraint(
            "layout_columns > 0",
            name=op.f("ck_auditoriums_layout_columns_positive"),
        ),
        sa.CheckConstraint(
            "screen_width_meters IS NULL OR screen_width_meters > 0",
            name=op.f("ck_auditoriums_screen_width_positive"),
        ),
        sa.CheckConstraint(
            "primary_format IN ("
            "'standard_2d', 'imax', 'dolby_cinema', '4dx', "
            "'luxe', 'directors_salon', 'laser_projection'"
            ")",
            name=op.f("ck_auditoriums_primary_format_valid"),
        ),
        sa.CheckConstraint(
            "operating_status IN ('active', 'coming_soon', 'temporarily_closed', 'inactive')",
            name=op.f("ck_auditoriums_operating_status_valid"),
        ),
        sa.CheckConstraint(
            "data_source IN ('fixture', 'tmdb', 'operator')",
            name=op.f("ck_auditoriums_data_source_valid"),
        ),
        sa.ForeignKeyConstraint(
            ["venue_id"],
            ["venues.id"],
            name=op.f("fk_auditoriums_venue_id_venues"),
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_auditoriums")),
        sa.UniqueConstraint("venue_id", "slug", name="uq_auditoriums_venue_slug"),
        sa.UniqueConstraint(
            "venue_id",
            "screen_number",
            name="uq_auditoriums_venue_screen_number",
        ),
        sa.UniqueConstraint(
            "external_provider",
            "external_id",
            name="uq_auditoriums_external_provider_external_id",
        ),
    )
    op.create_index(
        op.f("ix_auditoriums_data_source"),
        "auditoriums",
        ["data_source"],
        unique=False,
    )
    op.create_index(
        op.f("ix_auditoriums_operating_status"),
        "auditoriums",
        ["operating_status"],
        unique=False,
    )
    op.create_index(
        op.f("ix_auditoriums_primary_format"),
        "auditoriums",
        ["primary_format"],
        unique=False,
    )
    op.create_index(op.f("ix_auditoriums_venue_id"), "auditoriums", ["venue_id"], unique=False)
    op.create_index(
        "ix_auditoriums_venue_status_screen",
        "auditoriums",
        ["venue_id", "operating_status", "screen_number"],
        unique=False,
    )

    op.create_table(
        "seats",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("auditorium_id", sa.Uuid(), nullable=False),
        sa.Column("seat_code", sa.String(length=16), nullable=False),
        sa.Column("row_label", sa.String(length=4), nullable=False),
        sa.Column("seat_number", sa.Integer(), nullable=False),
        sa.Column("row_index", sa.Integer(), nullable=False),
        sa.Column("col_index", sa.Integer(), nullable=False),
        sa.Column("section", sa.String(length=32), nullable=False),
        sa.Column("seat_category", sa.String(length=32), nullable=False),
        sa.Column("is_accessible", sa.Boolean(), nullable=False),
        sa.Column("companion_seat_code", sa.String(length=16), nullable=True),
        sa.Column("is_aisle_left", sa.Boolean(), nullable=False),
        sa.Column("is_aisle_right", sa.Boolean(), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False),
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
            "seat_number >= 1 AND seat_number <= 999",
            name=op.f("ck_seats_seat_number_range"),
        ),
        sa.CheckConstraint("row_index >= 0", name=op.f("ck_seats_row_index_non_negative")),
        sa.CheckConstraint("col_index >= 0", name=op.f("ck_seats_col_index_non_negative")),
        sa.CheckConstraint(
            "section IN ('orchestra', 'mezzanine', 'balcony')",
            name=op.f("ck_seats_section_valid"),
        ),
        sa.CheckConstraint(
            "seat_category IN ('standard', 'premium', 'recliner', 'couple', 'accessible')",
            name=op.f("ck_seats_seat_category_valid"),
        ),
        sa.CheckConstraint(
            "seat_category != 'accessible' OR is_accessible",
            name=op.f("ck_seats_accessible_category_flag"),
        ),
        sa.ForeignKeyConstraint(
            ["auditorium_id"],
            ["auditoriums.id"],
            name=op.f("fk_seats_auditorium_id_auditoriums"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_seats")),
        sa.UniqueConstraint("auditorium_id", "seat_code", name="uq_seats_auditorium_seat_code"),
        sa.UniqueConstraint(
            "auditorium_id",
            "row_index",
            "col_index",
            name="uq_seats_auditorium_grid_coord",
        ),
    )
    op.create_index(op.f("ix_seats_auditorium_id"), "seats", ["auditorium_id"], unique=False)
    op.create_index(
        "ix_seats_auditorium_section_category",
        "seats",
        ["auditorium_id", "section", "seat_category"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_seats_auditorium_section_category", table_name="seats")
    op.drop_index(op.f("ix_seats_auditorium_id"), table_name="seats")
    op.drop_table("seats")

    op.drop_index("ix_auditoriums_venue_status_screen", table_name="auditoriums")
    op.drop_index(op.f("ix_auditoriums_venue_id"), table_name="auditoriums")
    op.drop_index(op.f("ix_auditoriums_primary_format"), table_name="auditoriums")
    op.drop_index(op.f("ix_auditoriums_operating_status"), table_name="auditoriums")
    op.drop_index(op.f("ix_auditoriums_data_source"), table_name="auditoriums")
    op.drop_table("auditoriums")
