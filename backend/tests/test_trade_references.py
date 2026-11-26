# ruff: noqa: I001
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from backend.app.catalog import ensure_catalog_defaults
from backend.app.database import get_db
from backend.app.main import app
from backend.app.models import Base


@pytest.fixture
def client():
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(engine)
    with Session(engine) as db:
        ensure_catalog_defaults(db)

    def override_db():
        with Session(engine) as session:
            yield session

    app.dependency_overrides[get_db] = override_db
    try:
        yield TestClient(app)
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def test_trade_options_exclude_archived_concepts_and_playbooks(client):
    assert client.post("/api/concepts/C02/archive").status_code == 200
    assert client.post("/api/playbooks/PB01/archive").status_code == 200

    response = client.get("/api/trade-options")

    assert response.status_code == 200
    body = response.json()
    concept_ids = {item["id"] for item in body["concepts"]}
    playbook_ids = {item["id"] for item in body["playbooks"]}
    assert "C02" not in concept_ids
    assert "PB01" not in playbook_ids
    assert "C01" in concept_ids
    assert all(not item["is_archived"] for item in body["concepts"])
    assert all(not item["is_archived"] for item in body["playbooks"])


def test_historical_reference_resolution_keeps_archived_ids_and_current_labels(client):
    assert client.patch(
        "/api/concepts/C02", json={"name": "Renamed historical concept"}
    ).status_code == 200
    assert client.patch(
        "/api/playbooks/PB01", json={"name": "Renamed historical playbook"}
    ).status_code == 200
    second_playbook = client.post(
        "/api/playbooks", json={"name": "Temporary ordering fixture"}
    ).json()
    concept_order = [f"C{number:02d}" for number in range(16, 0, -1)]
    concept_reorder = client.put(
        "/api/concepts/order", json={"ordered_ids": concept_order}
    )
    assert concept_reorder.status_code == 200
    assert client.put(
        "/api/playbooks/order",
        json={"ordered_ids": [second_playbook["id"], "PB01"]},
    ).status_code == 200

    assert client.post("/api/concepts/C02/archive").status_code == 200
    assert client.post("/api/playbooks/PB01/archive").status_code == 200

    response = client.post(
        "/api/trade-references/resolve",
        json={"playbook_id": "PB01", "concept_ids": ["C02", "C01"]},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["playbook"] == {
        "id": "PB01",
        "name": "Renamed historical playbook",
        "display_order": 2,
        "is_archived": True,
    }
    assert body["concepts"][0]["id"] == "C02"
    assert body["concepts"][0]["name"] == "Renamed historical concept"
    assert body["concepts"][0]["is_archived"] is True
    assert body["concepts"][0]["display_order"] == 15
    assert body["concepts"][1]["id"] == "C01"
    assert body["concepts"][1]["is_archived"] is False
    assert body["concepts"][1]["display_order"] == 16

    # Restoring the same records changes availability, not their identities.
    assert client.post("/api/concepts/C02/restore").status_code == 200
    assert client.post("/api/playbooks/PB01/restore").status_code == 200
    restored = client.post(
        "/api/trade-references/resolve",
        json={"playbook_id": "PB01", "concept_ids": ["C02"]},
    ).json()

    assert restored["playbook"]["id"] == "PB01"
    assert restored["playbook"]["is_archived"] is False
    assert restored["concepts"][0]["id"] == "C02"
    assert restored["concepts"][0]["is_archived"] is False


@pytest.mark.parametrize(
    "payload",
    [
        {"playbook_id": "missing", "concept_ids": []},
        {"playbook_id": "PB01", "concept_ids": ["missing"]},
    ],
)
def test_reference_resolution_rejects_unknown_ids(client, payload):
    response = client.post("/api/trade-references/resolve", json=payload)
    assert response.status_code == 422


def test_reference_resolution_rejects_duplicate_concept_ids(client):
    response = client.post(
        "/api/trade-references/resolve",
        json={"playbook_id": "PB01", "concept_ids": ["C01", "C01"]},
    )
    assert response.status_code == 422
