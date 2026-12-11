-- Migration 0004: Fault-Signature Diagnostics (AlgaOps v2.1.0 / ABI v3)
-- Nullable columns preserve 100% compatibility with existing v1 databases and rows.

ALTER TABLE windows ADD COLUMN spec_json TEXT;
ALTER TABLE diagnostics ADD COLUMN fault_hypotheses_json TEXT;
ALTER TABLE baselines ADD COLUMN spec_baseline_json TEXT;
ALTER TABLE feedback ADD COLUMN confirmed_fault_code TEXT;
