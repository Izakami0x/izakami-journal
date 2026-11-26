# ruff: noqa: I001
from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import Session

from backend.app.catalog import (
    BASELINE_PLAYBOOK_SELECTIONS,
    ensure_catalog_defaults,
    read_concepts,
    read_playbooks,
)
from backend.app.models import (
    Base, Concept, EvidenceLink, Playbook, PlaybookConcept, Trade,
    TradeConceptPresence,
)


def make_db():
    engine = create_engine("sqlite://")
    Base.metadata.create_all(engine)
    return engine


def test_baseline_catalog_matches_authoritative_workbook():
    engine = make_db()
    try:
        with Session(engine) as db:
            ensure_catalog_defaults(db)
            concepts = read_concepts(db)
            playbooks = read_playbooks(db)

            assert len(concepts) == 16
            assert [item["id"] for item in concepts] == [
                f"C{number:02d}" for number in range(1, 17)
            ]
            assert concepts[0]["name"] == "Bias determined (W/D structure)"
            assert concepts[0]["role"] == "REQUIRED"
            assert concepts[1]["role"] == "ANY_OF"
            assert concepts[12]["role"] == "VETO"
            assert concepts[14]["name"] == "Failed Auction"
            assert concepts[15]["name"] == "(spare)"
            assert len(playbooks) == 1
            assert playbooks[0]["id"] == "PB01"
            assert playbooks[0]["name"] == "Playbook 1 - Reversal Setup"
            assert playbooks[0]["selected_concept_ids"] == [
                concept_id for concept_id, selected in BASELINE_PLAYBOOK_SELECTIONS.items()
                if selected
            ]
            assert "CHoCH on m15" in playbooks[0]["written_rules"]
            assert "C10" not in playbooks[0]["selected_concept_ids"]
            assert db.scalar(select(func.count()).select_from(Playbook)) == 1
    finally:
        engine.dispose()


def test_catalog_seeding_is_idempotent_and_preserves_user_edits():
    engine = make_db()
    try:
        with Session(engine) as db:
            ensure_catalog_defaults(db)
            concept = db.get(Concept, "C01")
            playbook = db.get(Playbook, "PB01")
            concept.name = "Owner-edited concept"
            playbook.name = "Owner-edited playbook"
            db.commit()

            ensure_catalog_defaults(db)

            assert db.get(Concept, "C01").name == "Owner-edited concept"
            assert db.get(Playbook, "PB01").name == "Owner-edited playbook"
            assert len(read_concepts(db)) == 16
            assert len(read_playbooks(db)) == 1
    finally:
        engine.dispose()


def test_baseline_seed_does_not_create_trade_records_or_blank_playbooks():
    engine = make_db()
    try:
        with Session(engine) as db:
            ensure_catalog_defaults(db)
            assert db.scalar(select(func.count()).select_from(Playbook)) == 1
            assert db.scalar(select(func.count()).select_from(PlaybookConcept)) == 16
            table_names = set(Base.metadata.tables)
            assert {"trade", "trade_concept_presence", "evidence_link"}.issubset(
                table_names
            )
            assert db.scalar(select(func.count()).select_from(Trade)) == 0
            assert db.scalar(select(func.count()).select_from(TradeConceptPresence)) == 0
            assert db.scalar(select(func.count()).select_from(EvidenceLink)) == 0
            assert not any(f"PB{number:02d}" in {
                item["id"] for item in read_playbooks(db)
            } for number in range(2, 11))
    finally:
        engine.dispose()
