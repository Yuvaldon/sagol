-- =============================================================================
-- A change a soldier asks for on a leave of their own that was approved (D-557).
--
-- leaves.asked_change: the days asked for, as {"start_date", "end_date"}, while they wait for an answer. The leave
-- itself stays approved on its own days until then. NULL when nothing is asked, as for every leave stored before this.
-- Its value is checked by the command gateway. An export stays format 7: one without the key loads with NULL.
--
-- Non-destructive.
-- =============================================================================

ALTER TABLE "leaves" ADD COLUMN IF NOT EXISTS "asked_change" JSONB;
