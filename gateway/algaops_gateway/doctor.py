"""Read-only operational self-health diagnostics (`algaops-gateway doctor` & `GET /api/doctor`).

Executes non-destructive subsystem checks across:
  1. C11 core library & ABI parity
  2. Ascon-Hash256 runtime NIST SP 800-232 Known-Answer Test (empty-message vector)
  3. Policy configuration & cryptographic hash
  4. SQLite connectivity, WAL/FK pragmas, schema migrations, and scalability indexes
  5. Audit chain head vs DB & external `checkpoints.jsonl` anchor consistency
  6. Storage footprint & retention capacity estimation
  7. Dashboard static bundle readiness
  8. Plant read-only & network binding posture
"""

from __future__ import annotations

import sqlite3
import time
from collections import Counter
from pathlib import Path
from typing import Any

from .audit.ascon import Hasher
from .audit.checkpoint import checkpoint_file_size, read_checkpoint_file
from .config import REPO_ROOT, GatewayConfig
from .core.engine import Policy
from .core.libalgaops import ABI_VERSION, CoreLibrary

NIST_EMPTY_MSG_ASCON_HEX = "0b3be5850f2f6b98caf29f8fdea89b64a1fa70aa249b8f839bd53baa304d92b2"
REQUIRED_INDEXES = (
    "idx_windows_node_time",
    "idx_diag_node_time",
    "idx_diag_window",
    "idx_audit_events_type_seq",
    "idx_feedback_alert",
)


def _data_label(sources: Counter[str]) -> str:
    synthetic = sources.get("simulator", 0) + sources.get("replay", 0)
    hardware = sources.get("hardware", 0)
    if synthetic and hardware:
        return "MIXED: DEMO/SYNTHETIC + LIVE HARDWARE"
    if synthetic:
        return "DEMO / SYNTHETIC"
    if hardware:
        return "LIVE HARDWARE"
    return "NO DATA"


def run_doctor(
    *,
    config: GatewayConfig,
    lib: CoreLibrary,
    policy: Policy,
    conn: sqlite3.Connection | None,
    db_path: Path,
    dashboard_dir: Path | None = None,
) -> dict[str, Any]:
    """Run all read-only subsystem health checks and return a structured report."""
    checks: list[dict[str, Any]] = []

    # 1. C11 Core Library & ABI
    checks.append({
        "name": "core_library",
        "status": "ok",
        "detail": {
            "version": lib.version,
            "abi_version": ABI_VERSION,
            "path": str(lib.path),
        },
    })

    # 2. Ascon-Hash256 Runtime KAT Self-Test
    kat_digest = Hasher(lib).hexdigest(b"")
    kat_ok = kat_digest == NIST_EMPTY_MSG_ASCON_HEX
    checks.append({
        "name": "ascon_self_test",
        "status": "ok" if kat_ok else "fail",
        "detail": {
            "standard": "NIST SP 800-232 (Ascon-Hash256 Count=1)",
            "expected": NIST_EMPTY_MSG_ASCON_HEX,
            "observed": kat_digest,
        },
    })

    # 3. Policy Configuration
    checks.append({
        "name": "policy",
        "status": "ok",
        "detail": {
            "name": policy.meta.get("name"),
            "version": policy.meta.get("version"),
            "hash": policy.hash,
            "steady_method": policy.effective.get("health.steady_method"),
            "trust_score_threshold": policy.effective.get("trust.score_threshold"),
        },
    })

    # 4. SQLite Database, Pragmas, Migrations & Indexes
    sources: Counter[str] = Counter()
    if conn is None:
        checks.append({
            "name": "database",
            "status": "warn",
            "detail": {"path": str(db_path), "exists": False, "note": "Database not created yet."},
        })
        checks.append({
            "name": "audit_anchors",
            "status": "warn",
            "detail": {"note": "Skipped because database does not exist yet."},
        })
        checks.append({
            "name": "storage_footprint",
            "status": "ok",
            "detail": {"total_bytes": 0, "windows_stored": 0},
        })
    else:
        journal_row = conn.execute("PRAGMA journal_mode").fetchone()
        fk_row = conn.execute("PRAGMA foreign_keys").fetchone()
        journal = str(journal_row[0]).lower() if journal_row else "unknown"
        fk_on = bool(fk_row[0]) if fk_row else False

        migrations = [
            int(r[0])
            for r in conn.execute("SELECT version FROM schema_migrations ORDER BY version")
        ]
        present_indexes = {
            str(r[0])
            for r in conn.execute(
                "SELECT name FROM sqlite_master WHERE type = 'index' AND name IS NOT NULL"
            )
        }
        missing_idx = [ix for ix in REQUIRED_INDEXES if ix not in present_indexes]
        is_mem = str(db_path) == ":memory:"
        wal_ok = is_mem or journal == "wal"
        db_status = "ok" if (wal_ok and fk_on and not missing_idx and 3 in migrations) else "warn"
        checks.append({
            "name": "database",
            "status": db_status,
            "detail": {
                "path": str(db_path),
                "journal_mode": journal,
                "foreign_keys": fk_on,
                "migrations_applied": migrations,
                "missing_indexes": missing_idx,
            },
        })

        # 5. Audit Chain Head & External Checkpoint Anchor Consistency
        # Capture checkpoint file size BEFORE querying SQLite so concurrent gateway
        # appends cannot look like DB truncation (checkpoint.py invariant).
        cp_path = config.resolve(config.storage.checkpoint_file)
        cp_size = checkpoint_file_size(cp_path)
        head_row = conn.execute(
            "SELECT seq, hash FROM audit_events ORDER BY seq DESC LIMIT 1"
        ).fetchone()
        head_seq = int(head_row["seq"]) if head_row else 0
        head_hash = str(head_row["hash"]) if head_row else ("0" * 64)

        cp_file = read_checkpoint_file(cp_path) if cp_size > 0 else None
        ext_cps = [c for c in (cp_file.checkpoints if cp_file else [])]
        skipped_lines = cp_file.skipped_lines if cp_file else 0

        anchor_issues: list[str] = []
        if skipped_lines > 0:
            anchor_issues.append(f"{skipped_lines} unreadable line(s) in external checkpoint file")

        for cp in ext_cps[-10:]:
            if cp.seq > head_seq:
                # Re-check current head in case checkpoint was written right at boundary
                cur_head = conn.execute(
                    "SELECT seq FROM audit_events ORDER BY seq DESC LIMIT 1"
                ).fetchone()
                cur_seq = int(cur_head[0]) if cur_head else 0
                if cp.seq > cur_seq:
                    anchor_issues.append(
                        f"external checkpoint seq {cp.seq} exceeds DB audit head {cur_seq} (possible truncation)"
                    )
                    break
            ev_row = conn.execute(
                "SELECT hash FROM audit_events WHERE seq = ?", (cp.seq,)
            ).fetchone()
            if ev_row is not None and str(ev_row["hash"]) != cp.hash:
                anchor_issues.append(
                    f"checkpoint hash mismatch at seq {cp.seq}"
                )

        if any("mismatch" in x or "truncation" in x for x in anchor_issues):
            anchor_status = "fail"
        elif anchor_issues:
            anchor_status = "warn"
        else:
            anchor_status = "ok"

        checks.append({
            "name": "audit_anchors",
            "status": anchor_status,
            "detail": {
                "head_seq": head_seq,
                "head_hash": head_hash,
                "checkpoint_file": str(cp_path),
                "external_checkpoints": len(ext_cps),
                "issues": anchor_issues,
            },
        })

        # 6. Storage Footprint & Capacity Estimation
        win_count = int(conn.execute("SELECT COUNT(*) FROM windows").fetchone()[0])
        total_bytes = 0
        for suffix in ("", "-wal", "-shm"):
            p = Path(f"{db_path}{suffix}")
            if p.is_file():
                total_bytes += p.stat().st_size
        bytes_per_window = round(total_bytes / win_count, 1) if win_count > 0 and total_bytes > 0 else None
        # At 1.28 s cadence = 67,500 windows / node-day
        est_mb_per_node_day = (
            round((bytes_per_window * 67_500) / (1024 * 1024), 2)
            if bytes_per_window is not None
            else None
        )
        checks.append({
            "name": "storage_footprint",
            "status": "ok",
            "detail": {
                "total_bytes": total_bytes,
                "windows_stored": win_count,
                "avg_bytes_per_window": bytes_per_window,
                "projected_mb_per_node_day": est_mb_per_node_day,
                "retention_days": config.storage.retention_days,
            },
        })

        for r in conn.execute("SELECT data_source, COUNT(*) FROM nodes GROUP BY data_source"):
            sources[r[0]] += int(r[1])

    # 7. Dashboard Static Bundle
    dist_dir = (
        dashboard_dir
        if dashboard_dir is not None
        else (
            config.resolve(config.api.dashboard_dir)
            if config.api.dashboard_dir
            else REPO_ROOT / "dashboard" / "dist"
        )
    )
    index_exists = (Path(dist_dir) / "index.html").is_file()
    checks.append({
        "name": "dashboard_bundle",
        "status": "ok" if index_exists else "warn",
        "detail": {
            "dashboard_dir": str(dist_dir),
            "index_html_present": index_exists,
        },
    })

    # 8. Plant Read-Only & Network Binding Posture
    is_loopback = config.api.host in ("127.0.0.1", "::1", "localhost")
    has_token = config.api_token() is not None
    net_ok = is_loopback or has_token
    checks.append({
        "name": "safety_posture",
        "status": "ok" if net_ok else "warn",
        "detail": {
            "read_only_plant_posture": True,
            "api_host": config.api.host,
            "loopback_only": is_loopback,
            "api_token_configured": has_token,
            "data_label": _data_label(sources),
        },
    })

    statuses = {c["status"] for c in checks}
    if "fail" in statuses:
        overall = "fail"
    elif "warn" in statuses:
        overall = "warn"
    else:
        overall = "ok"

    return {
        "generated_ms": time.time_ns() // 1_000_000,
        "gateway_id": config.gateway_id,
        "overall": overall,
        "checks": checks,
    }
