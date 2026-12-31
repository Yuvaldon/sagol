-- =============================================================================
-- A note to oneself on a declined request (D-534).
--
-- leave_notes: one row for one person and one leave, written by who declined the request, for themself.
-- Only the command gateway reads or writes it (D-203), and it answers a row to its author alone: no
-- permission opens it, an administrator's included. Never exported; deleted once its author empties it.
--
-- Non-destructive.
-- =============================================================================

CREATE TABLE IF NOT EXISTS "leave_notes" (
	"id" UUID NOT NULL DEFAULT gen_random_uuid(),
	"organization_id" UUID NOT NULL REFERENCES "organizations"("id"),
	"leave_id" UUID NOT NULL REFERENCES "leaves"("id"),
	"author_id" UUID NOT NULL REFERENCES "soldiers"("id"),
	"body" TEXT NOT NULL,
	"updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
	PRIMARY KEY("id"),
	CONSTRAINT "leave_notes_leave_author_key" UNIQUE ("leave_id", "author_id")
);

ALTER TABLE "leave_notes" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "leave_notes" FROM anon, authenticated;
