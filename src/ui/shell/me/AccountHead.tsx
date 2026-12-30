import type { AuthIdentity } from '@contracts'
import { t } from '@i18n'
import { PageHead, PageHeading } from '../PageFrame'

/** The name the account carries, for a soldier whose own record is not read. */
export function AccountHead({ identity }: { readonly identity: AuthIdentity }) {
  const named = identity.display_name !== null && identity.display_name !== ''
  return (
    <PageHead>
      <PageHeading className="truncate text-title font-bold tracking-tight">{named ? identity.display_name : t('shell.tabMe')}</PageHeading>
    </PageHead>
  )
}
