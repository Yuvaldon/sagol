import type { DataChange, Session } from '@contracts'
import type { SqlClient } from './postgresStore'

// Who really acted (D-507). A write an administrator made while looking at the app as another soldier is stored as that
// soldier's, as the app would store it. In the same transaction one row here says which administrator made it, so the
// history can always be told apart. The table is outside `public`: no screen and no API role reads it.

export async function recordViewedAct(
  client: SqlClient,
  session: Session,
  /** The adapter's method, `<kind>.<group>.<method>`, as the function's log names it (D-335). */
  call: string,
  changes: readonly DataChange[],
): Promise<void> {
  if (session.status !== 'linked' || session.administrator_id === undefined) return
  await client.query(
    'INSERT INTO "audit"."viewed_acts" ("organization_id", "administrator_id", "soldier_id", "call", "changes") VALUES ($1, $2, $3, $4, $5::text::jsonb)',
    [
      session.organization_id,
      session.administrator_id,
      session.soldier_id,
      call,
      JSON.stringify(changes),
    ],
  )
}
