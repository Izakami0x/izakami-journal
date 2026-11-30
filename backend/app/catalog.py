"""Workbook baseline Concepts and Playbooks, validation, and persistence."""
from __future__ import annotations

from datetime import UTC, datetime
from typing import Literal
from uuid import uuid4

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from .models import Concept, ConceptOption, Playbook, PlaybookConcept, TradeConceptPresence

ConceptRole = Literal["REQUIRED", "ANY_OF", "TAG", "VETO"]
ConceptInputType = Literal["CHECKBOX", "NUMBER", "TEXT", "DROPDOWN"]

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
    "target_exit_rule": "To be assessed during forward test (see Dashboard › Target test)",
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


def _clean_name(value: str) -> str:
    cleaned = value.strip()
    if not cleaned:
        raise ValueError("Name cannot be empty.")
    return cleaned


class EntityOrderInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    ordered_ids: list[str]

    @field_validator("ordered_ids")
    @classmethod
    def unique_ids(cls, value: list[str]) -> list[str]:
        if len(value) != len(set(value)):
            raise ValueError("An entity ID may appear only once in an order list.")
        return value


class ConceptCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: str
    role: ConceptRole = "TAG"
    input_type: ConceptInputType = "CHECKBOX"
    required_to_save: bool = False
    options: list[str] = Field(default_factory=list)

    @field_validator("options")
    @classmethod
    def validate_options(cls, value: list[str]) -> list[str]:
        normalized = [_clean_name(item) for item in value]
        if len(normalized) != len(set(normalized)):
            raise ValueError("Dropdown options must be unique.")
        return normalized

    @model_validator(mode="after")
    def validate_definition(self):
        _validate_concept_definition(self.input_type, self.options)
        return self

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        return _clean_name(value)


class ConceptUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: str | None = None
    role: ConceptRole | None = None
    input_type: ConceptInputType | None = None
    required_to_save: bool | None = None
    options: list[str] | None = None

    @field_validator("options", mode="before")
    @classmethod
    def validate_options(cls, value):
        if value is None or not isinstance(value, list):
            raise ValueError("Options must be a list of strings.")
        normalized = [_clean_name(item) for item in value]
        if len(normalized) != len(set(normalized)):
            raise ValueError("Dropdown options must be unique.")
        return normalized

    @field_validator("required_to_save", mode="before")
    @classmethod
    def validate_required_to_save(cls, value):
        if value is None or not isinstance(value, bool):
            raise ValueError("Required to save must be a boolean.")
        return value

    @field_validator("name", mode="before")
    @classmethod
    def validate_name(cls, value):
        if value is None:
            raise ValueError("Name cannot be null.")
        return _clean_name(value)

    @model_validator(mode="after")
    def require_change(self):
        if not self.model_fields_set:
            raise ValueError("Provide at least one Concept field to update.")
        for field in ("role", "input_type", "required_to_save"):
            if field in self.model_fields_set and getattr(self, field) is None:
                raise ValueError("Updated Concept fields cannot be null.")
        return self


class PlaybookConceptRuleInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    concept_id: str
    used: bool = True
    role: ConceptRole = "TAG"
    required_to_save: bool = False


class ConceptOptionsUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    options: list[str]

    @field_validator("options")
    @classmethod
    def validate_options(cls, value: list[str]) -> list[str]:
        normalized = [_clean_name(item) for item in value]
        if len(normalized) != len(set(normalized)):
            raise ValueError("Dropdown options must be unique.")
        return normalized


class PlaybookCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: str
    thesis: str = ""
    instruments_timeframes: str = ""
    entry_trigger: str = ""
    stop_loss_rule: str = ""
    target_exit_rule: str = ""
    written_rules: str = ""
    invalidation: str = ""
    selected_concept_ids: list[str] = Field(default_factory=list)
    concept_rules: list[PlaybookConceptRuleInput] | None = None

    @field_validator("concept_rules")
    @classmethod
    def unique_concept_rules(cls, value):
        if value is not None:
            ids = [item.concept_id for item in value]
            if len(ids) != len(set(ids)):
                raise ValueError("A Concept may appear only once in a Playbook.")
        return value

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        return _clean_name(value)

    @field_validator("selected_concept_ids")
    @classmethod
    def unique_concept_ids(cls, value: list[str]) -> list[str]:
        if len(value) != len(set(value)):
            raise ValueError("Concept selections must not contain duplicate IDs.")
        return value


class PlaybookUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: str | None = None
    thesis: str | None = None
    instruments_timeframes: str | None = None
    entry_trigger: str | None = None
    stop_loss_rule: str | None = None
    target_exit_rule: str | None = None
    written_rules: str | None = None
    invalidation: str | None = None
    selected_concept_ids: list[str] | None = None
    concept_rules: list[PlaybookConceptRuleInput] | None = None

    @field_validator("concept_rules")
    @classmethod
    def unique_concept_rules(cls, value):
        if value is not None:
            ids = [item.concept_id for item in value]
            if len(ids) != len(set(ids)):
                raise ValueError("A Concept may appear only once in a Playbook.")
        return value

    @field_validator("name", mode="before")
    @classmethod
    def validate_name(cls, value):
        if value is None:
            raise ValueError("Name cannot be null.")
        return _clean_name(value)

    @field_validator(
        "thesis", "instruments_timeframes", "entry_trigger", "stop_loss_rule",
        "target_exit_rule", "written_rules", "invalidation", "selected_concept_ids",
        "concept_rules", mode="before",
    )
    @classmethod
    def reject_null_fields(cls, value):
        if value is None:
            raise ValueError("Updated fields cannot be null.")
        return value

    @field_validator("selected_concept_ids")
    @classmethod
    def unique_concept_ids(cls, value: list[str] | None) -> list[str] | None:
        if value is not None and len(value) != len(set(value)):
            raise ValueError("Concept selections must not contain duplicate IDs.")
        return value

    @model_validator(mode="after")
    def require_change(self):
        if not self.model_fields_set:
            raise ValueError("Provide at least one Playbook field to update.")
        return self


def _validate_concept_definition(input_type: str, options: list[str]) -> None:
    if input_type != "DROPDOWN" and options:
        raise ValueError("Options are only allowed for Dropdown Concepts.")


def _concept_payload(db: Session, item: Concept) -> dict:
    options = db.scalars(
        select(ConceptOption.value)
        .where(ConceptOption.concept_id == item.id)
        .order_by(ConceptOption.position)
    ).all()
    return {
        "id": item.id, "name": item.name, "role": item.role,
        "display_order": item.display_order, "is_archived": item.is_archived,
        "archived_at": item.archived_at, "input_type": item.input_type,
        "required_to_save": item.required_to_save, "options": list(options),
    }


def _write_concept_options(db: Session, concept_id: str, options: list[str]) -> None:
    db.execute(delete(ConceptOption).where(ConceptOption.concept_id == concept_id))
    db.add_all([
        ConceptOption(concept_id=concept_id, position=index, value=value)
        for index, value in enumerate(options)
    ])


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
                role=db.get(Concept, concept_id).role,
                required_to_save=False,
            ))
    db.commit()


def read_concepts(db: Session, active_only: bool = False) -> list[dict]:
    statement = select(Concept)
    if active_only:
        statement = statement.where(Concept.is_archived.is_(False))
    items = db.scalars(statement.order_by(Concept.display_order, Concept.id)).all()
    options_by_concept: dict[str, list[str]] = {item.id: [] for item in items}
    if options_by_concept:
        option_rows = db.execute(
            select(ConceptOption.concept_id, ConceptOption.value)
            .where(ConceptOption.concept_id.in_(options_by_concept))
            .order_by(ConceptOption.concept_id, ConceptOption.position)
        ).all()
        for concept_id, value in option_rows:
            options_by_concept[concept_id].append(value)
    return [
        {
            "id": item.id, "name": item.name, "role": item.role,
            "display_order": item.display_order, "is_archived": item.is_archived,
            "archived_at": item.archived_at, "input_type": item.input_type,
            "required_to_save": item.required_to_save,
            "options": options_by_concept[item.id],
        }
        for item in items
    ]


def read_playbooks(db: Session, active_only: bool = False) -> list[dict]:
    statement = select(Playbook)
    if active_only:
        statement = statement.where(Playbook.is_archived.is_(False))
    playbooks = db.scalars(
        statement.order_by(Playbook.display_order, Playbook.id)
    ).all()
    selected_by_playbook = {item.id: [] for item in playbooks}
    rules_by_playbook = {item.id: [] for item in playbooks}
    if rules_by_playbook:
        selections = db.execute(
            select(
                PlaybookConcept.playbook_id,
                PlaybookConcept.concept_id,
                PlaybookConcept.selected,
                PlaybookConcept.role,
                PlaybookConcept.required_to_save,
            )
            .where(PlaybookConcept.playbook_id.in_(rules_by_playbook))
            .order_by(PlaybookConcept.playbook_id, PlaybookConcept.concept_id)
        ).all()
        for playbook_id, concept_id, selected, role, required_to_save in selections:
            rules_by_playbook[playbook_id].append({
                "concept_id": concept_id,
                "used": selected,
                "role": role,
                "required_to_save": required_to_save,
            })
            if selected:
                selected_by_playbook[playbook_id].append(concept_id)

    result = []
    for item in playbooks:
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
            "selected_concept_ids": selected_by_playbook[item.id],
            "concept_rules": rules_by_playbook[item.id],
        })
    return result


def create_concept(db: Session, payload: ConceptCreate) -> dict:
    now = datetime.now(UTC).isoformat()
    next_order = (db.scalar(select(func.max(Concept.display_order))) or 0) + 1
    item = Concept(
        id=str(uuid4()),
        name=payload.name,
        role=payload.role,
        input_type=payload.input_type,
        required_to_save=payload.required_to_save,
        display_order=next_order,
        is_archived=False,
        created_at=now,
        updated_at=now,
    )
    try:
        db.add(item)
        db.flush()
        _write_concept_options(db, item.id, payload.options)
        db.commit()
        db.refresh(item)
    except Exception:
        db.rollback()
        raise
    return _concept_payload(db, item)


def update_concept(db: Session, concept_id: str, payload: ConceptUpdate) -> dict:
    item = db.get(Concept, concept_id)
    if item is None:
        raise KeyError(f"Concept '{concept_id}' was not found.")
    changes = payload.model_dump(exclude_unset=True, exclude={"options"})
    current_type = item.input_type
    current_options = db.scalars(
        select(ConceptOption.value).where(ConceptOption.concept_id == item.id)
        .order_by(ConceptOption.position)
    ).all()
    next_type = changes.get("input_type", current_type)
    next_options = payload.options if "options" in payload.model_fields_set else (
        [] if next_type != current_type else list(current_options)
    )
    _validate_concept_definition(next_type, next_options)
    if next_type != current_type:
        existing_presence = db.scalar(
            select(TradeConceptPresence.trade_id)
            .where(TradeConceptPresence.concept_id == item.id)
            .limit(1)
        )
        if existing_presence is not None:
            raise ValueError(
                "Input type cannot change after this Concept is used in a Trade. "
                "Create a new Concept to preserve historical input meaning."
            )
    if next_type == "DROPDOWN" and "options" in payload.model_fields_set:
        used_values = set(db.scalars(
            select(TradeConceptPresence.value).where(
                TradeConceptPresence.concept_id == item.id,
                TradeConceptPresence.value.is_not(None),
            )
        ).all())
        removed_values = used_values - set(next_options)
        if removed_values:
            raise ValueError(
                "Dropdown options already used by Trades cannot be removed: "
                + ", ".join(sorted(removed_values))
            )
    try:
        for field, value in changes.items():
            setattr(item, field, value)
        if "options" in payload.model_fields_set or next_type != current_type:
            _write_concept_options(db, item.id, next_options)
        item.updated_at = datetime.now(UTC).isoformat()
        db.commit()
        db.refresh(item)
    except Exception:
        db.rollback()
        raise
    return _concept_payload(db, item)


def update_concept_options(
    db: Session, concept_id: str, payload: ConceptOptionsUpdate
) -> dict:
    return update_concept(
        db, concept_id, ConceptUpdate(options=payload.options)
    )


def set_concept_archived(db: Session, concept_id: str, archived: bool) -> dict:
    item = db.get(Concept, concept_id)
    if item is None:
        raise KeyError(f"Concept '{concept_id}' was not found.")
    now = datetime.now(UTC).isoformat()
    if archived and not item.is_archived:
        item.archived_at = now
    elif not archived and item.is_archived:
        item.archived_at = None
    item.is_archived = archived
    item.updated_at = now
    db.commit()
    db.refresh(item)
    return _concept_payload(db, item)


def _validate_selection(
    db: Session, selected_ids: list[str], existing_selected: set[str] | None = None
) -> list[Concept]:
    concepts = {
        item.id: item for item in db.scalars(
            select(Concept).where(Concept.id.in_(selected_ids))
        )
    } if selected_ids else {}
    missing = set(selected_ids) - concepts.keys()
    if missing:
        raise ValueError(f"Unknown Concept ID(s): {', '.join(sorted(missing))}.")
    retained_archived = existing_selected or set()
    unavailable = [
        concept_id for concept_id in selected_ids
        if concepts[concept_id].is_archived and concept_id not in retained_archived
    ]
    if unavailable:
        raise ValueError(
            "Archived Concepts cannot be newly selected: " + ", ".join(sorted(unavailable))
        )
    return [concepts[concept_id] for concept_id in selected_ids]


def _write_playbook_selections(
    db: Session, playbook_id: str, selected_ids: set[str]
) -> None:
    concepts = db.scalars(select(Concept).order_by(Concept.display_order, Concept.id)).all()
    existing = {
        item.concept_id: item
        for item in db.scalars(
            select(PlaybookConcept).where(PlaybookConcept.playbook_id == playbook_id)
        ).all()
    }
    for concept in concepts:
        relation = existing.get(concept.id)
        if relation is None:
            relation = PlaybookConcept(
                playbook_id=playbook_id,
                concept_id=concept.id,
                role="TAG",
                required_to_save=False,
            )
            db.add(relation)
        relation.selected = concept.id in selected_ids


def _write_playbook_rules(
    db: Session,
    playbook_id: str,
    rules: list[PlaybookConceptRuleInput],
    existing_selected: set[str] | None = None,
) -> None:
    rule_ids = [item.concept_id for item in rules]
    _validate_selection(db, [item.concept_id for item in rules if item.used], existing_selected)
    concepts = {
        item.id: item
        for item in db.scalars(select(Concept).where(Concept.id.in_(rule_ids))).all()
    } if rule_ids else {}
    missing = set(rule_ids) - concepts.keys()
    if missing:
        raise ValueError(f"Unknown Concept ID(s): {', '.join(sorted(missing))}.")
    existing = {
        item.concept_id: item
        for item in db.scalars(
            select(PlaybookConcept).where(PlaybookConcept.playbook_id == playbook_id)
        ).all()
    }
    for rule in rules:
        relation = existing.get(rule.concept_id)
        if relation is None:
            relation = PlaybookConcept(
                playbook_id=playbook_id,
                concept_id=rule.concept_id,
            )
            db.add(relation)
        relation.selected = rule.used
        relation.role = rule.role
        relation.required_to_save = rule.required_to_save


def create_playbook(db: Session, payload: PlaybookCreate) -> dict:
    selected_ids = (
        [rule.concept_id for rule in payload.concept_rules if rule.used]
        if payload.concept_rules is not None
        else payload.selected_concept_ids
    )
    _validate_selection(db, selected_ids)
    now = datetime.now(UTC).isoformat()
    next_order = (db.scalar(select(func.max(Playbook.display_order))) or 0) + 1
    values = payload.model_dump(exclude={"selected_concept_ids", "concept_rules"})
    item = Playbook(
        id=str(uuid4()),
        **values,
        display_order=next_order,
        is_archived=False,
        created_at=now,
        updated_at=now,
    )
    db.add(item)
    db.flush()
    _write_playbook_selections(db, item.id, set(selected_ids))
    if payload.concept_rules is not None:
        # SessionLocal disables autoflush; persist the initial relationship rows
        # before _write_playbook_rules queries them to update their rule fields.
        db.flush()
        _write_playbook_rules(db, item.id, payload.concept_rules)
    db.commit()
    db.refresh(item)
    return next(row for row in read_playbooks(db) if row["id"] == item.id)


def update_playbook(db: Session, playbook_id: str, payload: PlaybookUpdate) -> dict:
    item = db.get(Playbook, playbook_id)
    if item is None:
        raise KeyError(f"Playbook '{playbook_id}' was not found.")
    values = payload.model_dump(exclude_unset=True)
    selected_ids = values.pop("selected_concept_ids", None)
    values.pop("concept_rules", None)
    concept_rules = (
        payload.concept_rules if "concept_rules" in payload.model_fields_set else None
    )
    if concept_rules is not None:
        current_selected = set(db.scalars(
            select(PlaybookConcept.concept_id).where(
                PlaybookConcept.playbook_id == playbook_id,
                PlaybookConcept.selected.is_(True),
            )
        ).all())
        _write_playbook_rules(db, playbook_id, concept_rules, current_selected)
    elif selected_ids is not None:
        current_selected = set(db.scalars(
            select(PlaybookConcept.concept_id).where(
                PlaybookConcept.playbook_id == playbook_id,
                PlaybookConcept.selected.is_(True),
            )
        ).all())
        _validate_selection(db, selected_ids, current_selected)
        _write_playbook_selections(db, playbook_id, set(selected_ids))
    for field, value in values.items():
        setattr(item, field, value)
    item.updated_at = datetime.now(UTC).isoformat()
    db.commit()
    db.refresh(item)
    return next(row for row in read_playbooks(db) if row["id"] == item.id)


def set_playbook_archived(db: Session, playbook_id: str, archived: bool) -> dict:
    item = db.get(Playbook, playbook_id)
    if item is None:
        raise KeyError(f"Playbook '{playbook_id}' was not found.")
    item.is_archived = archived
    item.updated_at = datetime.now(UTC).isoformat()
    db.commit()
    db.refresh(item)
    return next(row for row in read_playbooks(db) if row["id"] == item.id)


def reorder_concepts(db: Session, ordered_ids: list[str]) -> list[dict]:
    items = db.scalars(select(Concept)).all()
    by_id = {item.id: item for item in items}
    if len(ordered_ids) != len(items) or set(ordered_ids) != set(by_id):
        raise ValueError("Concept order must contain every existing Concept ID exactly once.")
    for order, concept_id in enumerate(ordered_ids, start=1):
        by_id[concept_id].display_order = order
        by_id[concept_id].updated_at = datetime.now(UTC).isoformat()
    db.commit()
    return read_concepts(db)


def reorder_playbooks(db: Session, ordered_ids: list[str]) -> list[dict]:
    items = db.scalars(select(Playbook)).all()
    by_id = {item.id: item for item in items}
    if len(ordered_ids) != len(items) or set(ordered_ids) != set(by_id):
        raise ValueError("Playbook order must contain every existing Playbook ID exactly once.")
    for order, playbook_id in enumerate(ordered_ids, start=1):
        by_id[playbook_id].display_order = order
        by_id[playbook_id].updated_at = datetime.now(UTC).isoformat()
    db.commit()
    return read_playbooks(db)
