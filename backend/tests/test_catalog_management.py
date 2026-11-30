# ruff: noqa: I001
from datetime import UTC, datetime
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event, select
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from backend.app.catalog import (
    PlaybookConceptRuleInput,
    PlaybookCreate,
    create_playbook,
    ensure_catalog_defaults,
)
from backend.app.database import get_db
from backend.app.main import app
from backend.app.models import Base, Concept, Playbook, PlaybookConcept


@pytest.fixture
def catalog_engine():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    with Session(engine) as db:
        ensure_catalog_defaults(db)
    yield engine
    engine.dispose()


@pytest.fixture
def client(catalog_engine):
    def override_db():
        with Session(catalog_engine) as session:
            yield session

    app.dependency_overrides[get_db] = override_db
    try:
        yield TestClient(app)
    finally:
        app.dependency_overrides.clear()


def seed(client):
    response = client.get("/api/concepts")
    assert response.status_code == 200
    return response.json()


def test_create_concept_assigns_uuid_and_appends_order(client):
    concepts = seed(client)
    response = client.post(
        "/api/concepts", json={"name": "  Liquidity void  ", "role": "TAG"}
    )

    assert response.status_code == 201
    created = response.json()
    UUID(created["id"])
    assert created["id"] not in {item["id"] for item in concepts}
    assert created["name"] == "Liquidity void"
    assert created["role"] == "TAG"
    assert created["display_order"] == 17
    assert created["is_archived"] is False


def test_create_concept_rejects_blank_name_and_unknown_role(client):
    assert client.post(
        "/api/concepts", json={"name": "  ", "role": "REQUIRED"}
    ).status_code == 422
    assert client.post(
        "/api/concepts", json={"name": "Valid", "role": "OPTIONAL"}
    ).status_code == 422


def test_update_concept_changes_editable_fields_without_changing_identity(client):
    created = client.post(
        "/api/concepts", json={"name": "Initial", "role": "TAG"}
    ).json()

    response = client.patch(
        f"/api/concepts/{created['id']}",
        json={"name": "Renamed", "role": "VETO"},
    )

    assert response.status_code == 200
    assert response.json()["id"] == created["id"]
    assert response.json()["name"] == "Renamed"
    assert response.json()["role"] == "VETO"


def test_concept_archive_and_restore_preserve_identity_and_playbook_relationships(client):
    concepts = seed(client)
    before = client.get("/api/playbooks").json()[0]
    assert "C01" in before["selected_concept_ids"]

    archived = client.post("/api/concepts/C01/archive")
    assert archived.status_code == 200
    assert archived.json()["is_archived"] is True
    first_archived_at = archived.json()["archived_at"]
    assert first_archived_at
    assert client.get("/api/concepts").json()[0]["archived_at"] == first_archived_at
    repeated_archive = client.post("/api/concepts/C01/archive")
    assert repeated_archive.status_code == 200
    assert repeated_archive.json()["archived_at"] == first_archived_at
    after = client.get("/api/playbooks").json()[0]
    assert "C01" in after["selected_concept_ids"]

    restored = client.post("/api/concepts/C01/restore")
    assert restored.status_code == 200
    assert restored.json()["id"] == concepts[0]["id"]
    assert restored.json()["is_archived"] is False
    assert restored.json()["archived_at"] is None
    assert client.get("/api/concepts").json()[0]["archived_at"] is None


def test_create_playbook_assigns_uuid_and_persists_selected_concepts(client):
    concepts = seed(client)
    selected_ids = [concepts[0]["id"], concepts[1]["id"]]

    response = client.post(
        "/api/playbooks",
        json={
            "name": "Continuation",
            "thesis": "Test thesis",
            "selected_concept_ids": selected_ids,
        },
    )

    assert response.status_code == 201
    created = response.json()
    UUID(created["id"])
    assert created["id"] != "PB01"
    assert created["name"] == "Continuation"
    assert created["thesis"] == "Test thesis"
    assert created["selected_concept_ids"] == selected_ids
    assert created["is_archived"] is False


def test_playbook_create_rejects_archived_unknown_and_duplicate_concepts(client):
    seed(client)
    assert client.post("/api/concepts/C01/archive").status_code == 200

    archived = client.post(
        "/api/playbooks",
        json={"name": "Invalid", "selected_concept_ids": ["C01"]},
    )
    unknown = client.post(
        "/api/playbooks",
        json={"name": "Invalid", "selected_concept_ids": ["missing-id"]},
    )
    duplicate = client.post(
        "/api/playbooks",
        json={"name": "Invalid", "selected_concept_ids": ["C02", "C02"]},
    )

    assert archived.status_code == 422
    assert "Archived Concepts" in archived.json()["detail"]
    assert unknown.status_code == 422
    assert duplicate.status_code == 422


def test_playbook_update_preserves_retained_archived_concept_and_allows_removal(client):
    seed(client)
    client.post("/api/concepts/C01/archive")

    retained = client.patch(
        "/api/playbooks/PB01",
        json={"name": "Reversal setup revised", "selected_concept_ids": ["C01", "C02"]},
    )
    assert retained.status_code == 200
    assert retained.json()["selected_concept_ids"] == ["C01", "C02"]

    removed = client.patch(
        "/api/playbooks/PB01",
        json={"selected_concept_ids": ["C02"]},
    )
    assert removed.status_code == 200
    assert removed.json()["selected_concept_ids"] == ["C02"]


def test_playbook_update_cannot_add_archived_concept_or_change_id(client):
    seed(client)
    client.post("/api/concepts/C16/archive")

    response = client.patch(
        "/api/playbooks/PB01",
        json={"selected_concept_ids": ["C01", "C16"]},
    )

    assert response.status_code == 422
    assert "C16" in response.json()["detail"]
    assert client.get("/api/playbooks").json()[0]["id"] == "PB01"


def test_playbook_archive_and_restore_preserve_concept_relationships(client):
    seed(client)
    archived = client.post("/api/playbooks/PB01/archive")
    assert archived.status_code == 200
    assert archived.json()["is_archived"] is True
    assert "C01" in archived.json()["selected_concept_ids"]

    restored = client.post("/api/playbooks/PB01/restore")
    assert restored.status_code == 200
    assert restored.json()["is_archived"] is False
    assert "C01" in restored.json()["selected_concept_ids"]


def test_update_requires_at_least_one_field_and_unknown_ids_return_404(client):
    seed(client)
    assert client.patch("/api/concepts/C01", json={}).status_code == 422
    assert client.patch("/api/playbooks/PB01", json={}).status_code == 422
    assert client.patch(
        "/api/concepts/not-found", json={"name": "Changed"}
    ).status_code == 404
    assert client.post("/api/playbooks/not-found/archive").status_code == 404


def test_catalog_writes_keep_relationship_rows_consistent(catalog_engine, client):
    seed(client)
    response = client.post(
        "/api/playbooks",
        json={"name": "All flags", "selected_concept_ids": ["C01", "C03"]},
    )
    assert response.status_code == 201
    playbook_id = response.json()["id"]

    with Session(catalog_engine) as db:
        rows = db.scalars(
            select(PlaybookConcept).where(PlaybookConcept.playbook_id == playbook_id)
        ).all()
        assert len(rows) == 16
        selected = {row.concept_id for row in rows if row.selected}
        assert selected == {"C01", "C03"}
        assert db.get(Playbook, playbook_id) is not None
        assert db.get(Concept, "C01") is not None


def test_concept_reorder_requires_complete_unique_id_list_and_persists_order(client):
    concepts = client.get("/api/concepts").json()
    reversed_ids = [item["id"] for item in reversed(concepts)]

    response = client.put("/api/concepts/order", json={"ordered_ids": reversed_ids})
    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == reversed_ids
    assert [item["display_order"] for item in response.json()] == list(
        range(1, len(concepts) + 1)
    )

    incomplete = client.put(
        "/api/concepts/order", json={"ordered_ids": reversed_ids[:-1]}
    )
    duplicate = client.put(
        "/api/concepts/order",
        json={"ordered_ids": [*reversed_ids[:-1], reversed_ids[0]]},
    )
    assert incomplete.status_code == 422
    assert duplicate.status_code == 422
    assert [item["id"] for item in client.get("/api/concepts").json()] == reversed_ids


def test_playbook_reorder_supports_all_records_without_fixed_limit(client):
    seed(client)
    created = client.post(
        "/api/playbooks", json={"name": "Second playbook"}
    ).json()
    ordered_ids = [created["id"], "PB01"]

    response = client.put("/api/playbooks/order", json={"ordered_ids": ordered_ids})

    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == ordered_ids
    assert [item["display_order"] for item in response.json()] == [1, 2]
    assert client.put(
        "/api/playbooks/order", json={"ordered_ids": ["PB01", "unknown"]}
    ).status_code == 422


def test_new_concept_is_selectable_in_an_existing_playbook(client):
    seed(client)
    created_concept = client.post(
        "/api/concepts", json={"name": "Owner-defined concept", "role": "ANY_OF"}
    )
    assert created_concept.status_code == 201
    concept_id = created_concept.json()["id"]

    updated_playbook = client.patch(
        "/api/playbooks/PB01",
        json={"selected_concept_ids": ["C01", concept_id]},
    )

    assert updated_playbook.status_code == 200
    assert updated_playbook.json()["id"] == "PB01"
    assert set(updated_playbook.json()["selected_concept_ids"]) == {"C01", concept_id}
    reread_selected_ids = client.get("/api/playbooks").json()[0]["selected_concept_ids"]
    assert set(reread_selected_ids) == {"C01", concept_id}


def test_new_concept_is_selectable_in_a_new_playbook(client):
    created_concept = client.post(
        "/api/concepts", json={"name": "Owner-defined concept", "role": "ANY_OF"}
    )
    assert created_concept.status_code == 201
    concept_id = created_concept.json()["id"]

    created_playbook = client.post(
        "/api/playbooks",
        json={"name": "Uses new concept", "selected_concept_ids": [concept_id]},
    )

    assert created_playbook.status_code == 201
    assert created_playbook.json()["selected_concept_ids"] == [concept_id]


def test_catalog_reads_and_reordering_support_large_collections_without_a_product_cap(
    catalog_engine, client
):
    now = datetime.now(UTC).isoformat()
    extra_concepts = [
        Concept(
            id=str(uuid4()),
            name=f"Additional concept {index}",
            role="TAG",
            display_order=16 + index,
            is_archived=False,
            created_at=now,
            updated_at=now,
        )
        for index in range(1, 151)
    ]
    extra_playbooks = [
        Playbook(
            id=str(uuid4()),
            name=f"Additional playbook {index}",
            thesis="",
            instruments_timeframes="",
            entry_trigger="",
            stop_loss_rule="",
            target_exit_rule="",
            written_rules="",
            invalidation="",
            display_order=1 + index,
            is_archived=False,
            created_at=now,
            updated_at=now,
        )
        for index in range(1, 151)
    ]
    with Session(catalog_engine) as db:
        db.add_all(extra_concepts)
        db.add_all(extra_playbooks)
        db.commit()

    concepts = client.get("/api/concepts").json()
    playbooks = client.get("/api/playbooks").json()
    assert len(concepts) == 166
    assert len(playbooks) == 151

    reordered_concepts = client.put(
        "/api/concepts/order",
        json={"ordered_ids": [item["id"] for item in reversed(concepts)]},
    )
    reordered_playbooks = client.put(
        "/api/playbooks/order",
        json={"ordered_ids": [item["id"] for item in reversed(playbooks)]},
    )
    assert reordered_concepts.status_code == 200
    assert len(reordered_concepts.json()) == 166
    assert reordered_playbooks.status_code == 200
    assert len(reordered_playbooks.json()) == 151


def test_active_only_catalog_reads_hide_archived_entities_but_default_reads_preserve_history(
    client,
):
    seed(client)
    new_playbook = client.post(
        "/api/playbooks", json={"name": "Active test playbook"}
    ).json()
    assert client.post("/api/concepts/C01/archive").status_code == 200
    assert client.post(f"/api/playbooks/{new_playbook['id']}/archive").status_code == 200

    all_concepts = client.get("/api/concepts").json()
    active_concepts = client.get("/api/concepts?active_only=true").json()
    all_playbooks = client.get("/api/playbooks").json()
    active_playbooks = client.get("/api/playbooks?active_only=true").json()

    assert any(item["id"] == "C01" and item["is_archived"] for item in all_concepts)
    assert all(item["id"] != "C01" for item in active_concepts)
    assert any(item["id"] == new_playbook["id"] and item["is_archived"] for item in all_playbooks)
    assert all(item["id"] != new_playbook["id"] for item in active_playbooks)

def test_playbook_reads_keep_query_count_constant_for_large_collections(
    catalog_engine, client
):
    seed(client)
    now = datetime.now(UTC).isoformat()
    extra_playbooks = [
        Playbook(
            id=str(uuid4()),
            name=f"Query-count playbook {index}",
            thesis="",
            instruments_timeframes="",
            entry_trigger="",
            stop_loss_rule="",
            target_exit_rule="",
            written_rules="",
            invalidation="",
            display_order=index + 1,
            is_archived=False,
            created_at=now,
            updated_at=now,
        )
        for index in range(1, 151)
    ]
    with Session(catalog_engine) as db:
        db.add_all(extra_playbooks)
        db.commit()

    select_statements = []

    def count_selects(_connection, _cursor, statement, _parameters, _context, _many):
        if statement.lstrip().upper().startswith("SELECT"):
            select_statements.append(statement)

    event.listen(catalog_engine, "before_cursor_execute", count_selects)
    try:
        response = client.get("/api/playbooks")
    finally:
        event.remove(catalog_engine, "before_cursor_execute", count_selects)

    assert response.status_code == 200
    assert len(response.json()) == 151
    assert len(select_statements) == 2


def test_concept_input_definition_create_update_and_safe_type_switch(client):
    created = client.post(
        "/api/concepts",
        json={
            "name": "Session type",
            "role": "TAG",
            "input_type": "DROPDOWN",
            "required_to_save": True,
            "options": ["London", "New York", "Asia"],
        },
    )
    assert created.status_code == 201, created.text
    concept = created.json()
    assert concept["input_type"] == "DROPDOWN"
    assert concept["required_to_save"] is True
    assert concept["options"] == ["London", "New York", "Asia"]

    updated = client.patch(
        f"/api/concepts/{concept['id']}",
        json={"options": ["Asia", "London"]},
    )
    assert updated.status_code == 200, updated.text
    assert updated.json()["options"] == ["Asia", "London"]

    switched = client.patch(
        f"/api/concepts/{concept['id']}",
        json={"input_type": "NUMBER"},
    )
    assert switched.status_code == 200, switched.text
    assert switched.json()["input_type"] == "NUMBER"
    assert switched.json()["options"] == []
    assert switched.json()["required_to_save"] is True


def test_concept_input_definition_validation(client):
    invalid = [
        {
            "name": "Duplicate dropdown",
            "role": "TAG",
            "input_type": "DROPDOWN",
            "options": ["A", "A"],
        },
        {
            "name": "Blank dropdown option",
            "role": "TAG",
            "input_type": "DROPDOWN",
            "options": ["A", " "],
        },
        {"name": "Options on checkbox", "role": "TAG", "input_type": "CHECKBOX", "options": ["A"]},
    ]
    for payload in invalid:
        assert client.post("/api/concepts", json=payload).status_code == 422

    text_concept = client.post(
        "/api/concepts",
        json={"name": "Market condition", "input_type": "TEXT"},
    )
    assert text_concept.status_code == 201, text_concept.text
    assert text_concept.json()["input_type"] == "TEXT"
    assert text_concept.json()["options"] == []
    assert client.patch(
        f"/api/concepts/{text_concept.json()['id']}",
        json={"options": ["not allowed"]},
    ).status_code == 422

    empty_dropdown = client.post(
        "/api/concepts",
        json={"name": "Dropdown options configured later", "input_type": "DROPDOWN"},
    )
    assert empty_dropdown.status_code == 201
    assert empty_dropdown.json()["options"] == []

    dropdown = client.post(
        "/api/concepts",
        json={
            "name": "Valid dropdown",
            "role": "TAG",
            "input_type": "DROPDOWN",
            "options": ["A", "B"],
        },
    ).json()
    assert client.patch(
        f"/api/concepts/{dropdown['id']}",
        json={"input_type": "CHECKBOX", "options": ["A"]},
    ).status_code == 422


def test_existing_concepts_default_to_checkbox_not_required_and_no_options(client):
    concepts = seed(client)
    assert all(item["input_type"] == "CHECKBOX" for item in concepts)
    assert all(item["required_to_save"] is False for item in concepts)
    assert all(item["options"] == [] for item in concepts)

def test_playbook_concept_roles_and_required_flags_are_independent(client):
    seed(client)
    first = client.patch(
        "/api/playbooks/PB01",
        json={
            "concept_rules": [
                {
                    "concept_id": "C01",
                    "used": True,
                    "role": "REQUIRED",
                    "required_to_save": True,
                }
            ]
        },
    )
    assert first.status_code == 200
    first_rule = next(
        item for item in first.json()["concept_rules"] if item["concept_id"] == "C01"
    )
    assert first_rule == {
        "concept_id": "C01",
        "used": True,
        "role": "REQUIRED",
        "required_to_save": True,
    }

    second = client.post(
        "/api/playbooks",
        json={
            "name": "Independent role setup",
            "concept_rules": [
                {
                    "concept_id": "C01",
                    "used": True,
                    "role": "TAG",
                    "required_to_save": False,
                }
            ],
        },
    )
    assert second.status_code == 201
    second_rule = next(
        item for item in second.json()["concept_rules"] if item["concept_id"] == "C01"
    )
    assert second_rule["role"] == "TAG"
    assert second_rule["required_to_save"] is False

    reread = client.get("/api/playbooks").json()
    baseline = next(item for item in reread if item["id"] == "PB01")
    independent = next(item for item in reread if item["id"] == second.json()["id"])
    baseline_rule = next(item for item in baseline["concept_rules"] if item["concept_id"] == "C01")
    independent_rule = next(
        item for item in independent["concept_rules"] if item["concept_id"] == "C01"
    )
    assert baseline_rule["role"] == "REQUIRED"
    assert baseline_rule["required_to_save"] is True
    assert independent_rule["role"] == "TAG"
    assert independent_rule["required_to_save"] is False


def test_dropdown_options_are_managed_separately_from_concept_definition(client):
    created = client.post(
        "/api/concepts",
        json={"name": "Market session", "input_type": "DROPDOWN"},
    )
    assert created.status_code == 201
    concept_id = created.json()["id"]
    assert created.json()["options"] == []

    updated = client.put(
        f"/api/concepts/{concept_id}/options",
        json={"options": ["London", "New York", "Asia"]},
    )
    assert updated.status_code == 200
    assert updated.json()["options"] == ["London", "New York", "Asia"]

    duplicate = client.put(
        f"/api/concepts/{concept_id}/options",
        json={"options": ["London", "London"]},
    )
    assert duplicate.status_code == 422
    assert client.get("/api/concepts").json()[-1]["options"] == [
        "London", "New York", "Asia"
    ]

def test_create_playbook_rules_with_autoflush_disabled(catalog_engine):
    with Session(catalog_engine, autoflush=False) as db:
        concepts = db.scalars(
            select(Concept).order_by(Concept.display_order, Concept.id)
        ).all()
        selected_ids = ["C14"]
        rules = [
            PlaybookConceptRuleInput(
                concept_id=concept.id,
                used=concept.id in selected_ids,
                role="REQUIRED" if concept.id in selected_ids else "TAG",
                required_to_save=False,
            )
            for concept in concepts
        ]

        created = create_playbook(
            db,
            PlaybookCreate(
                name="Autoflush-disabled regression",
                selected_concept_ids=selected_ids,
                concept_rules=rules,
            ),
        )

        assert created["selected_concept_ids"] == selected_ids
        assert len(created["concept_rules"]) == len(concepts)
        selected_rule = next(
            rule for rule in created["concept_rules"]
            if rule["concept_id"] == "C14"
        )
        assert selected_rule["used"] is True
        assert selected_rule["role"] == "REQUIRED"

