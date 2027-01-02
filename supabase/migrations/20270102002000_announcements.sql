-- =============================================================================
-- A message of an administrator to the unit's people (D-576), and the day's summary of what awaits an
-- answer (D-572).
--
-- announcements: one message, to one soldier or to everyone (soldier_id NULL). Taken back, never deleted.
-- announcement_reads: one soldier said they read one message; with it the message comes to them no more.
-- push_summaries: the days whose summary went out, so that each goes once.
-- Only the command gateway reads or writes them (D-203). Never exported.
--
-- Non-destructive.
-- =============================================================================

CREATE TABLE IF NOT EXISTS "announcements" (
	"id" UUID NOT NULL DEFAULT gen_random_uuid(),
	"organization_id" UUID NOT NULL REFERENCES "organizations"("id"),
	"author_id" UUID NOT NULL REFERENCES "soldiers"("id"),
	"soldier_id" UUID REFERENCES "soldiers"("id"),
	"body" VARCHAR(500) NOT NULL,
	"created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
	"archived_at" TIMESTAMPTZ,
	PRIMARY KEY("id")
);

CREATE TABLE IF NOT EXISTS "announcement_reads" (
	"id" UUID NOT NULL DEFAULT gen_random_uuid(),
	"organization_id" UUID NOT NULL REFERENCES "organizations"("id"),
	"announcement_id" UUID NOT NULL REFERENCES "announcements"("id"),
	"soldier_id" UUID NOT NULL REFERENCES "soldiers"("id"),
	"read_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
	PRIMARY KEY("id"),
	CONSTRAINT "announcement_reads_once_key" UNIQUE ("announcement_id", "soldier_id")
);

CREATE TABLE IF NOT EXISTS "push_summaries" (
	"id" UUID NOT NULL DEFAULT gen_random_uuid(),
	"organization_id" UUID NOT NULL REFERENCES "organizations"("id"),
	"day" DATE NOT NULL,
	"sent_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
	PRIMARY KEY("id"),
	CONSTRAINT "push_summaries_day_key" UNIQUE ("organization_id", "day")
);

ALTER TABLE "announcements" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "announcement_reads" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "push_summaries" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "announcements" FROM anon, authenticated;
REVOKE ALL ON TABLE "announcement_reads" FROM anon, authenticated;
REVOKE ALL ON TABLE "push_summaries" FROM anon, authenticated;
