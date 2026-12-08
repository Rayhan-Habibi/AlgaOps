"""Verification of SQLite query-scalability indexes (0003) and __main__ entrypoint guards."""

from __future__ import annotations

import importlib
import pathlib

from algaops_gateway.storage.database import Database


def test_migration_0003_eliminates_full_scans_on_hot_status_and_alert_queries(tmp_path: pathlib.Path) -> None:
    db = Database(tmp_path / "index_check.db", durable=False)
    try:
        conn = db.reader()
        versions = [r[0] for r in conn.execute("SELECT version FROM schema_migrations ORDER BY version")]
        assert 3 in versions

        plan_status = " ".join(
            str(r[3])
            for r in conn.execute(
                "EXPLAIN QUERY PLAN SELECT payload FROM audit_events "
                "WHERE type = 'audit.verified' ORDER BY seq DESC LIMIT 1"
            )
        )
        assert "USING INDEX idx_audit_events_type_seq" in plan_status
        assert "SCAN audit_events" not in plan_status or "COVERING INDEX" in plan_status

        plan_group = " ".join(
            str(r[3])
            for r in conn.execute(
                "EXPLAIN QUERY PLAN SELECT type, COUNT(*) FROM audit_events GROUP BY type"
            )
        )
        assert "COVERING INDEX idx_audit_events_type_seq" in plan_group

        plan_alerts = " ".join(
            str(r[3])
            for r in conn.execute(
                "EXPLAIN QUERY PLAN SELECT a.*, "
                "(SELECT verdict FROM feedback f WHERE f.alert_id = a.id ORDER BY f.id DESC LIMIT 1) "
                "AS last_verdict FROM alerts a ORDER BY a.id DESC LIMIT 100"
            )
        )
        assert "USING INDEX idx_feedback_alert" in plan_alerts
    finally:
        db.close()


def test_package_main_entrypoints_are_import_safe() -> None:
    """Importing __main__ modules for introspection/discovery must not trigger SystemExit."""
    gw_main = importlib.import_module("algaops_gateway.__main__")
    sim_main = importlib.import_module("algaops_sim.__main__")
    assert callable(gw_main.main)
    assert callable(sim_main.main)
