import type { OrganizationId } from '@contracts'
import type { LinkMatchData } from '@domain'
import { tableOf, type Store } from './store'

/** What matching reads: the organization's soldiers, their private rows and every account row (D-066). */
export async function matchDataOf(database: Store, organizationId: OrganizationId): Promise<LinkMatchData> {
  const [soldiers, soldier_private, soldier_accounts] = await Promise.all([
    tableOf(database, 'soldiers').where('organization_id').equals(organizationId).toArray(),
    tableOf(database, 'soldier_private').where('organization_id').equals(organizationId).toArray(),
    tableOf(database, 'soldier_accounts').where('organization_id').equals(organizationId).toArray(),
  ])
  return { soldiers, soldier_private, soldier_accounts }
}
