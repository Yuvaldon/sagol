import type { CalendarDate, PermissionCheck } from '@contracts'
import type { DataPort } from '../ports'
import { QUERY_KEYS } from '../queries/client'
import { unwrap } from '../queries/results'

// A hint of what the actor may do (D-091), as the cache holds it: one answer for each check, kept by the check itself.

export type Hints = Readonly<Record<string, boolean>>

export const hintKey = (check: PermissionCheck): string => JSON.stringify(check)

/** The query of a list of checks. Policy reads today (D-053), so a new day asks again (D-107). */
export function hintsQuery(data: DataPort, today: CalendarDate | null, checks: readonly PermissionCheck[]) {
  return {
    queryKey: [...QUERY_KEYS.can, today, checks],
    queryFn: async (): Promise<Hints> => {
      const answers = await unwrap(data.session.can(checks))
      return Object.fromEntries(checks.map((check, index) => [hintKey(check), answers[index] === true]))
    },
  }
}
