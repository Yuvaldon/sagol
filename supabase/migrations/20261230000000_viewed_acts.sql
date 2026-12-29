-- =============================================================================
-- Who really acted (D-507).
-- On a deploy that offers it, an administrator looks at the app as another soldier
-- and may act as them. Such a write is stored as that soldier's, by the policy of that
-- soldier. The gateway adds one row here in the same transaction: which administrator
-- made it, as whom, by which call, and the ids it changed.
-- Outside `public`, like `live`: no API role may use the schema, and no screen reads it.
-- Production offers no such call, so there the table stays empty.
-- =============================================================================

CREATE SCHEMA IF NOT EXISTS "audit";
REVOKE ALL ON SCHEMA "audit" FROM PUBLIC;

CREATE TABLE IF NOT EXISTS "audit"."viewed_acts" (
	"id" UUID NOT NULL DEFAULT gen_random_uuid(),
	"organization_id" UUID NOT NULL REFERENCES "public"."organizations"("id"),
	"administrator_id" UUID NOT NULL REFERENCES "public"."soldiers"("id"),
	"soldier_id" UUID NOT NULL REFERENCES "public"."soldiers"("id"),
	"call" TEXT NOT NULL,
	"changes" JSONB NOT NULL,                       -- the tables and ids the call changed, never a value
	"created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
	PRIMARY KEY("id"),
	CONSTRAINT "viewed_acts_other_soldier_check" CHECK ("administrator_id" <> "soldier_id")
);
ALTER TABLE "audit"."viewed_acts" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "audit"."viewed_acts" FROM PUBLIC, anon, authenticated;
