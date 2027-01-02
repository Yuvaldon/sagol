-- =============================================================================
-- Roles as templates (D-611).
--
-- 1. roles.reach and roles.reach_level_id: over whom a role is given as a template: its holder, their unit at one
--    level, or the whole organization. NULL: not a template yet. A role that is given to its holder alone everywhere,
--    or to the whole organization everywhere, says so from the start: nothing reads it until a grant follows the role.
-- 2. access_grants takes the anchor `role`: the grant's scope is what its role says.
-- 3. access_grants.paused_at and paused_by: a grant that is switched off. NULL for every grant stored before this.
--
-- An export stays format 7: one without these keys loads with NULL. Nobody holds more or less after this.
-- Non-destructive.
-- =============================================================================

ALTER TABLE "roles" ADD COLUMN IF NOT EXISTS "reach" VARCHAR(20);
ALTER TABLE "roles" ADD COLUMN IF NOT EXISTS "reach_level_id" UUID REFERENCES "unit_levels"("id");
ALTER TABLE "roles" DROP CONSTRAINT IF EXISTS "roles_reach_check";
ALTER TABLE "roles" ADD CONSTRAINT "roles_reach_check" CHECK ("reach" IN ('self', 'level', 'organization'));
ALTER TABLE "roles" DROP CONSTRAINT IF EXISTS "roles_reach_level_check";
ALTER TABLE "roles" ADD CONSTRAINT "roles_reach_level_check"
  CHECK (("reach_level_id" IS NOT NULL) = ("reach" IS NOT NULL AND "reach" = 'level'));

ALTER TABLE "access_grants" DROP CONSTRAINT IF EXISTS "access_grants_anchor_check";
ALTER TABLE "access_grants" ADD CONSTRAINT "access_grants_anchor_check" CHECK ("anchor_type" IN (
  'self', 'organization', 'home_unit', 'home_ancestor_steps', 'home_ancestor_at_level', 'unit', 'soldier', 'role'
));
ALTER TABLE "access_grants" ADD COLUMN IF NOT EXISTS "paused_at" TIMESTAMPTZ;
ALTER TABLE "access_grants" ADD COLUMN IF NOT EXISTS "paused_by" UUID REFERENCES "soldiers"("id");

WITH used AS (
  SELECT "role_id", "anchor_type" FROM "rank_role_bindings" WHERE "archived_at" IS NULL
  UNION ALL
  SELECT "role_id", "anchor_type" FROM "access_grants" WHERE "revoked_at" IS NULL
  UNION ALL
  SELECT "baseline_role_id", 'self' FROM "organizations" WHERE "baseline_role_id" IS NOT NULL
), one AS (
  SELECT "role_id", min("anchor_type") AS "anchor_type" FROM used GROUP BY "role_id" HAVING count(DISTINCT "anchor_type") = 1
)
-- A changed row raises its version (D-012), so a form that was open on it is told.
UPDATE "roles" SET "reach" = one."anchor_type", "version" = "version" + 1, "updated_at" = now()
FROM one
WHERE "roles"."id" = one."role_id" AND "roles"."reach" IS NULL AND one."anchor_type" IN ('self', 'organization');
