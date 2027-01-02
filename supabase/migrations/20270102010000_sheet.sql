-- =============================================================================
-- The sync to the company's sheet (D-600).
--
-- sheet_links: the organization's one link to a sheet, whether it writes, and what its last run found.
-- sheet_people: whom each soldier is in the sheet.
-- sheet_rows: what was last written for each leave, which tells a change of ours from someone else's.
-- Only the command gateway and the sync's own run read or write them (D-203). Never exported.
--
-- Non-destructive.
-- =============================================================================

CREATE TABLE IF NOT EXISTS "sheet_links" (
	"id" UUID NOT NULL DEFAULT gen_random_uuid(),
	"organization_id" UUID NOT NULL REFERENCES "organizations"("id"),
	"sheet_id" VARCHAR(100) NOT NULL,
	"is_active" BOOLEAN NOT NULL,
	"started_at" TIMESTAMPTZ,
	"names" JSONB NOT NULL,
	"steps" JSONB NOT NULL,
	"differences" JSONB NOT NULL,
	"failure" VARCHAR(20),
	"failing_since" TIMESTAMPTZ,
	"checked_at" TIMESTAMPTZ,
	"equal_at" TIMESTAMPTZ,
	"asked_at" TIMESTAMPTZ,
	"leased_until" TIMESTAMPTZ,
	"created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
	"created_by" UUID NOT NULL REFERENCES "soldiers"("id"),
	"changed_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
	"changed_by" UUID NOT NULL REFERENCES "soldiers"("id"),
	PRIMARY KEY("id"),
	CONSTRAINT "sheet_links_organization_key" UNIQUE ("organization_id"),
	CONSTRAINT "sheet_links_failure_check" CHECK ("failure" IS NULL OR "failure" IN ('unreachable', 'refused', 'layout', 'full', 'other_file', 'internal'))
);

CREATE TABLE IF NOT EXISTS "sheet_people" (
	"id" UUID NOT NULL DEFAULT gen_random_uuid(),
	"organization_id" UUID NOT NULL REFERENCES "organizations"("id"),
	"soldier_id" UUID NOT NULL REFERENCES "soldiers"("id"),
	"sheet_name" VARCHAR(200),
	"is_marked" BOOLEAN NOT NULL,
	"is_overruled" BOOLEAN NOT NULL,
	PRIMARY KEY("id"),
	CONSTRAINT "sheet_people_soldier_key" UNIQUE ("soldier_id"),
	CONSTRAINT "sheet_people_name_key" UNIQUE ("organization_id", "sheet_name")
);

CREATE TABLE IF NOT EXISTS "sheet_rows" (
	"leave_id" UUID NOT NULL REFERENCES "leaves"("id"),
	"organization_id" UUID NOT NULL REFERENCES "organizations"("id"),
	"sheet_name" VARCHAR(200) NOT NULL,
	"start_date" DATE NOT NULL,
	"end_date" DATE NOT NULL,
	"status" VARCHAR(20) NOT NULL,
	"written_at" TIMESTAMPTZ NOT NULL,
	"sending" JSONB,
	PRIMARY KEY("leave_id"),
	CONSTRAINT "sheet_rows_status_check" CHECK ("status" IN ('approved', 'rejected', 'other'))
);

ALTER TABLE "sheet_links" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sheet_people" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sheet_rows" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "sheet_links" FROM anon, authenticated;
REVOKE ALL ON TABLE "sheet_people" FROM anon, authenticated;
REVOKE ALL ON TABLE "sheet_rows" FROM anon, authenticated;
