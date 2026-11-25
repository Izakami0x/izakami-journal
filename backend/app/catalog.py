"""Workbook baseline Concepts and Playbooks, plus read models."""
from __future__ import annotations

from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from .models import Concept, Playbook, PlaybookConcept

BASELINE_CONCEPTS = [
    ("C01", "Bias determined (W/D structure)", "REQUIRED"),
    ("C02", "HTF FVG", "ANY_OF"),
    ("C03", "HTF Swing", "ANY_OF"),
    ("C04", "HTF OB", "ANY_OF"),
    ("C05", "FVG (m15)", "ANY_OF"),
    ("C06", "BSL (m15)", "ANY_OF"),
    ("C07", "SSL (m15)", "ANY_OF"),
    ("C08", "Equal Swing (m15)", "ANY_OF"),
    ("C09", "m15 LQ sweep at/near HTF PD array", "REQUIRED"),
    ("C10", "CHoCH on m15 at/near HTF PD array", "REQUIRED"),
    ("C11", "Taken during impulse", "REQUIRED"),
    ("C12", "No high-impact news (CPI)", "REQUIRED"),
    ("C13", "Consolidating market", "VETO"),
    ("C14", "2022 Model entry (m5–m2)", "REQUIRED"),
    ("C15", "Failed Auction", "TAG"),
    ("C16", "(spare)", "TAG"),
]

BASELINE_PLAYBOOK = {
    "id": "PB01",
    "name": "Playbook 1 - Reversal Setup",
    "thesis": (
        "Weekly/Daily bias from market structure (intermediate swings) → "
        "4H/1H PD array as point of interest (FVG or intermediate level) → "
        "m15 liquidity sweep at/near the PD array → m5–m2 entry (2022 Model)."
    ),
    "instruments_timeframes": (
        "(set your symbols) · W/D bias · 4H/1H PD array · m15 sweep · m5–m2 entry"
    ),
    "entry_trigger": (
        "m5–m2 entry using the 2022 Model after the m15 LQ sweep at/near "
        "the HTF PD array"
    ),
    "stop_loss_rule": "(define before the forward test)",
    "target_exit_rule": (
        "To be assessed during forward test (see Dashboard › Target test)"
    ),
    "written_rules": (
        "Take trades during impulse, not correction · Valid setup needs a "
        "CHoCH on m15 at a 4H/1H PD array · No trade before high-impact news, "
        "especially CPI"
    ),
    "invalidation": "Consolidating market",
    "display_order": 1,
}
BASELINE_PLAYBOOK_SELECTIONS = {
    **{f"C{number:02d}": True for number in range(1, 10)},
    "C10": False,
    "C11": True,
    "C12": True,
    "C13": True,
    "C14": True,
    "C15": True,
    "C16": False,
}


def ensure_catalog_defaults(db: Session) -> None:
    """Insert missing workbook baseline configuration without overwriting edits."""
    now = datetime.now(UTC).isoformat()
    for index, (concept_id, name, role) in enumerate(BASELINE_CONCEPTS, start=1):
        if db.get(Concept, concept_id) is None:
            db.add(Concept(
                id=concept_id,
                name=name,
                role=role,
                display_order=index,
                is_archived=False,
                created_at=now,
                updated_at=now,
            ))
    if db.get(Playbook, "PB01") is None:
        db.add(Playbook(
            **BASELINE_PLAYBOOK,
            is_archived=False,
            created_at=now,
            updated_at=now,
        ))
    db.flush()
    for concept_id, selected in BASELINE_PLAYBOOK_SELECTIONS.items():
        relation = db.get(PlaybookConcept, ("PB01", concept_id))
        if relation is None:
            db.add(PlaybookConcept(
                playbook_id="PB01",
                concept_id=concept_id,
                selected=selected,
            ))
    db.commit()


def read_concepts(db: Session) -> list[dict]:
    return [
        {
            "id": item.id,
            "name": item.name,
            "role": item.role,
            "display_order": item.display_order,
            "is_archived": item.is_archived,
        }
        for item in db.scalars(select(Concept).order_by(Concept.display_order, Concept.id))
    ]


def read_playbooks(db: Session) -> list[dict]:
    playbooks = db.scalars(select(Playbook).order_by(Playbook.display_order, Playbook.id))
    result = []
    for item in playbooks:
        selected = db.scalars(
            select(PlaybookConcept.concept_id)
            .where(PlaybookConcept.playbook_id == item.id, PlaybookConcept.selected.is_(True))
            .order_by(PlaybookConcept.concept_id)
        ).all()
        result.append({
            "id": item.id,
            "name": item.name,
            "thesis": item.thesis,
            "instruments_timeframes": item.instruments_timeframes,
            "entry_trigger": item.entry_trigger,
            "stop_loss_rule": item.stop_loss_rule,
            "target_exit_rule": item.target_exit_rule,
            "written_rules": item.written_rules,
            "invalidation": item.invalidation,
            "display_order": item.display_order,
            "is_archived": item.is_archived,
            "selected_concept_ids": selected,
        })
    return result
