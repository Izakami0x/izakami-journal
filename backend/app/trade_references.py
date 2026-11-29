"""Trade selection and historical reference resolution.

This module deliberately does not create or mutate Trade records. It provides
active catalog options for new selections and stable-ID resolution for history.
"""
from pydantic import BaseModel, ConfigDict, Field, field_validator
from sqlalchemy import select
from sqlalchemy.orm import Session

from .models import Concept, ConceptOption, Playbook, PlaybookConcept


class TradeReferenceResolutionInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    playbook_id: str = Field(min_length=1)
    concept_ids: list[str] = Field(default_factory=list)

    @field_validator("concept_ids")
    @classmethod
    def unique_concept_ids(cls, value: list[str]) -> list[str]:
        if len(value) != len(set(value)):
            raise ValueError("Concept references must not contain duplicate IDs.")
        return value


def read_trade_options(db: Session) -> dict:
    """Return active Concepts and Playbooks offered for a new Trade."""
    concepts = db.scalars(
        select(Concept)
        .where(Concept.is_archived.is_(False))
        .order_by(Concept.display_order, Concept.id)
    ).all()
    playbooks = db.scalars(
        select(Playbook)
        .where(Playbook.is_archived.is_(False))
        .order_by(Playbook.display_order, Playbook.id)
    ).all()
    options_by_concept = {item.id: [] for item in concepts}
    if options_by_concept:
        option_rows = db.execute(
            select(ConceptOption.concept_id, ConceptOption.value)
            .where(ConceptOption.concept_id.in_(options_by_concept))
            .order_by(ConceptOption.concept_id, ConceptOption.position)
        ).all()
        for concept_id, value in option_rows:
            options_by_concept[concept_id].append(value)
    return {
        "concepts": [
            {
                "id": item.id,
                "name": item.name,
                "role": "TAG",
                "display_order": item.display_order,
                "is_archived": item.is_archived,
                "input_type": item.input_type,
                "required_to_save": False,
                "options": options_by_concept[item.id],
            }
            for item in concepts
        ],
        "playbooks": [
            {
                "id": item.id,
                "name": item.name,
                "display_order": item.display_order,
                "is_archived": item.is_archived,
            }
            for item in playbooks
        ],
    }


def resolve_trade_references(
    db: Session, payload: TradeReferenceResolutionInput
) -> dict:
    """Resolve persisted historical references by immutable ID, including archived rows."""
    playbook = db.get(Playbook, payload.playbook_id)
    if playbook is None:
        raise ValueError(f"Unknown Playbook ID: {payload.playbook_id}.")

    concepts_by_id = {}
    if payload.concept_ids:
        concepts_by_id = {
            item.id: item
            for item in db.scalars(
                select(Concept).where(Concept.id.in_(payload.concept_ids))
            )
        }
    missing = [item for item in payload.concept_ids if item not in concepts_by_id]
    if missing:
        raise ValueError(f"Unknown Concept ID(s): {', '.join(missing)}.")
    rules_by_concept = {
        item.concept_id: item
        for item in db.scalars(
            select(PlaybookConcept).where(
                PlaybookConcept.playbook_id == payload.playbook_id,
                PlaybookConcept.concept_id.in_(payload.concept_ids),
                PlaybookConcept.selected.is_(True),
            )
        ).all()
    } if payload.concept_ids else {}
    options_by_concept = {concept_id: [] for concept_id in payload.concept_ids}
    if options_by_concept:
        option_rows = db.execute(
            select(ConceptOption.concept_id, ConceptOption.value)
            .where(ConceptOption.concept_id.in_(options_by_concept))
            .order_by(ConceptOption.concept_id, ConceptOption.position)
        ).all()
        for concept_id, value in option_rows:
            options_by_concept[concept_id].append(value)

    return {
        "playbook": {
            "id": playbook.id,
            "name": playbook.name,
            "display_order": playbook.display_order,
            "is_archived": playbook.is_archived,
        },
        "concepts": [
            {
                "id": concept_id,
                "name": concepts_by_id[concept_id].name,
                "role": (
                    rules_by_concept[concept_id].role
                    if concept_id in rules_by_concept else "TAG"
                ),
                "display_order": concepts_by_id[concept_id].display_order,
                "input_type": concepts_by_id[concept_id].input_type,
                "required_to_save": (
                    rules_by_concept[concept_id].required_to_save
                    if concept_id in rules_by_concept else False
                ),
                "options": options_by_concept[concept_id],
                "is_archived": concepts_by_id[concept_id].is_archived,
            }
            for concept_id in payload.concept_ids
        ],
    }
