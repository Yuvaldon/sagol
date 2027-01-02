-- =============================================================================
-- A message to several soldiers (D-585).
--
-- announcements.soldier_ids: whom the message names, when it is more than one. NULL for a message to one (soldier_id) and to
-- everyone, as for every message stored before this. That each is a soldier of the organization is checked by the
-- command gateway.
--
-- Non-destructive.
-- =============================================================================

ALTER TABLE "announcements" ADD COLUMN IF NOT EXISTS "soldier_ids" UUID[];
