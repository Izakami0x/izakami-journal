"""Isolated SQLite benchmark for Concept and Playbook catalog read paths.

This is a diagnostic benchmark, not a pass/fail performance test. It creates a
temporary database, seeds deterministic synthetic catalog data, measures the
same read functions used by the API, and deletes the database on exit.

Run from the repository root:
    python scripts/benchmarks/benchmark_catalog_reads.py

Optional:
    python scripts/benchmarks/benchmark_catalog_reads.py --repeats 30
"""
from __future__ import annotations

import argparse
import math
import platform
import statistics
import tempfile
import time
from pathlib import Path

import sqlalchemy
from sqlalchemy import create_engine, event, insert
from sqlalchemy.orm import Session

from backend.app.catalog import ensure_catalog_defaults, read_concepts, read_playbooks
from backend.app.models import Base, Concept, Playbook, PlaybookConcept


DATASET_SIZES = (
    (16, 1),
    (16, 151),
    (250, 100),
    (500, 250),
)
WARMUP_RUNS = 3


def percentile(values: list[float], fraction: float) -> float:
    ordered = sorted(values)
    index = max(0, math.ceil(fraction * len(ordered)) - 1)
    return ordered[index]


def seed_dataset(database_path: Path, concept_count: int, playbook_count: int):
    engine = create_engine(f"sqlite:///{database_path}")
    Base.metadata.create_all(engine)

    with Session(engine) as db:
        ensure_catalog_defaults(db)

        extra_concepts = []
        for index in range(17, concept_count + 1):
            extra_concepts.append({
                "id": f"BENCH-C{index:04d}",
                "name": f"Benchmark Concept {index:04d}",
                "role": ("REQUIRED", "ANY_OF", "TAG", "VETO")[(index - 17) % 4],
                "display_order": index,
                "is_archived": False,
                "created_at": "2026-01-01T00:00:00+00:00",
                "updated_at": "2026-01-01T00:00:00+00:00",
            })
        if extra_concepts:
            db.execute(insert(Concept), extra_concepts)

        extra_playbooks = []
        for index in range(2, playbook_count + 1):
            extra_playbooks.append({
                "id": f"BENCH-P{index:04d}",
                "name": f"Benchmark Playbook {index:04d}",
                "thesis": "Synthetic benchmark fixture; not product data.",
                "instruments_timeframes": "",
                "entry_trigger": "",
                "stop_loss_rule": "",
                "target_exit_rule": "",
                "written_rules": "",
                "invalidation": "",
                "display_order": index,
                "is_archived": False,
                "created_at": "2026-01-01T00:00:00+00:00",
                "updated_at": "2026-01-01T00:00:00+00:00",
            })
        if extra_playbooks:
            db.execute(insert(Playbook), extra_playbooks)

        # Match the persisted relationship matrix: one row for every
        # Playbook/Concept pair, with a deterministic 20% selected pattern.
        batch: list[dict] = []
        for playbook_index in range(1, playbook_count + 1):
            playbook_id = "PB01" if playbook_index == 1 else f"BENCH-P{playbook_index:04d}"
            for concept_index in range(1, concept_count + 1):
                concept_id = (
                    f"C{concept_index:02d}"
                    if concept_index <= 16
                    else f"BENCH-C{concept_index:04d}"
                )
                # PB01 already has its 16 baseline relationship rows.
                if playbook_index == 1 and concept_index <= 16:
                    continue
                batch.append({
                    "playbook_id": playbook_id,
                    "concept_id": concept_id,
                    "selected": (playbook_index + concept_index) % 5 == 0,
                })
                if len(batch) >= 10_000:
                    db.execute(insert(PlaybookConcept), batch)
                    batch.clear()
        if batch:
            db.execute(insert(PlaybookConcept), batch)
        db.commit()

    return engine


def measure_read(engine, reader, repeats: int) -> tuple[list[float], list[int], int]:
    timings: list[float] = []
    query_counts: list[int] = []
    last_result_count = 0
    query_state = {"count": 0}

    def count_selects(_conn, _cursor, statement, _parameters, _context, _executemany):
        if statement.lstrip().upper().startswith("SELECT"):
            query_state["count"] += 1

    event.listen(engine, "before_cursor_execute", count_selects)
    try:
        for run_index in range(WARMUP_RUNS + repeats):
            query_state["count"] = 0
            started = time.perf_counter()
            with Session(engine) as db:
                result = reader(db)
            elapsed_ms = (time.perf_counter() - started) * 1000
            if run_index >= WARMUP_RUNS:
                timings.append(elapsed_ms)
                query_counts.append(query_state["count"])
                last_result_count = len(result)
    finally:
        event.remove(engine, "before_cursor_execute", count_selects)

    return timings, query_counts, last_result_count


def format_measurement(name: str, timings: list[float], queries: list[int], rows: int) -> str:
    median_ms = statistics.median(timings)
    p95_ms = percentile(timings, 0.95)
    query_range = f"{min(queries)}–{max(queries)}"
    return (
        f"{name:<13} rows={rows:<5} median={median_ms:9.3f} ms  "
        f"p95={p95_ms:9.3f} ms  SELECTs/run={query_range}"
    )


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repeats", type=int, default=15, help="measured runs per read path")
    args = parser.parse_args()
    if args.repeats < 5:
        parser.error("--repeats must be at least 5 to make the percentile useful")

    print("Izakami Journal catalog read benchmark (isolated temporary SQLite)")
    print(f"Python: {platform.python_version()} | SQLAlchemy: {sqlalchemy.__version__}")
    print(f"Platform: {platform.platform()} | warmups: {WARMUP_RUNS} | repeats: {args.repeats}")
    print("No live journal database is opened or modified. No latency pass/fail threshold is assumed.")

    with tempfile.TemporaryDirectory(prefix="izakami-catalog-benchmark-") as temp_dir:
        root = Path(temp_dir)
        for concept_count, playbook_count in DATASET_SIZES:
            db_path = root / f"catalog-c{concept_count}-p{playbook_count}.sqlite3"
            engine = seed_dataset(db_path, concept_count, playbook_count)
            try:
                print(f"\nDataset: {concept_count} Concepts × {playbook_count} Playbooks")
                concept_timings, concept_queries, concept_rows = measure_read(
                    engine, read_concepts, args.repeats
                )
                playbook_timings, playbook_queries, playbook_rows = measure_read(
                    engine, read_playbooks, args.repeats
                )
                print(format_measurement(
                    "read_concepts", concept_timings, concept_queries, concept_rows
                ))
                print(format_measurement(
                    "read_playbooks", playbook_timings, playbook_queries, playbook_rows
                ))
            finally:
                engine.dispose()

    print("\nBenchmark complete. Results are diagnostic measurements for this machine/runtime.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
