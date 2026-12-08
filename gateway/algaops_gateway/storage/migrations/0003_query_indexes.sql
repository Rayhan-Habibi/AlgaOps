-- Query scalability indexes for high-frequency read paths and retention FKs.
-- 1. GET /api/status, GET /api/audit/status, and GET /api/audit/events filter or
--    group audit_events by (type, seq). Without this index, checking the latest
--    'audit.verified' event performs a full table scan of audit_events.
-- 2. GET /api/alerts executes a correlated subquery on feedback(alert_id, id),
--    and retention pruning checks the feedback -> alerts foreign key.

CREATE INDEX IF NOT EXISTS idx_audit_events_type_seq ON audit_events (type, seq);
CREATE INDEX IF NOT EXISTS idx_feedback_alert ON feedback (alert_id, id);
