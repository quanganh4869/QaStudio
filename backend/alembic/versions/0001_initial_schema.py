"""Initial normalized QAStudio schema.

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-12-31 17:05:00
"""
from __future__ import annotations

from alembic import op
from sqlmodel import SQLModel

import app.db.models  # noqa: F401

revision = "0001_initial_schema"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    SQLModel.metadata.create_all(bind=bind)


def downgrade() -> None:
    bind = op.get_bind()
    SQLModel.metadata.drop_all(bind=bind)
