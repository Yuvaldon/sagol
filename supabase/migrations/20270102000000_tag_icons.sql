-- =============================================================================
-- A tag's icon (D-546).
--
-- tags.icon_key: one key of the closed list in src/config/tags, checked by the command gateway as a color key is
-- (D-074, D-113). NULL for a tag without an icon, as every tag stored before this is. An export stays format 7: one
-- without the key loads with NULL.
--
-- Non-destructive.
-- =============================================================================

ALTER TABLE "tags" ADD COLUMN IF NOT EXISTS "icon_key" VARCHAR(40);
