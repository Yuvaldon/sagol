import { TWO_SCREENS } from '@config'
import { Appearance, type AuthIdentity, type SoldierId } from '@contracts'
import { t } from '@i18n'
import { fullName, useAppearance, useInstallOffer, usePerson, useSession, useShellPlace, useVersion } from '@logic'
import { useSignOutStep } from '../offline/SignOutStep'
import { CircleUserRound, Download, LogOut, Monitor, Moon, SlidersHorizontal, Sun, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { Button as AriaButton, Dialog, DialogTrigger } from 'react-aria-components'
import { Bison } from '../../kit/Bison'
import { IconSwitch, type IconSwitchOption } from '../../kit/IconSwitch'
import { InfoDialog } from '../../patterns/Dialogs'
import { Popover } from '../../primitives/overlays'
import { ApproveNowSwitch } from '../ApproveNowSwitch'
import { IdentityList } from '../IdentityList'
import { useSettingsSections } from '../manage/rows'
import { NotificationSettings } from '../me/NotificationSettings'
import { useReportPreferenceSave } from '../preferenceFailure'

// The profile (D-536): who is signed in, and the little that is theirs to set, in the one floating menu of the head. Day or
// night, the notices of this phone, and the way out; for who defines the unit, the way to its tools, which no longer have a
// place in the bar.

const TRIGGER_ICON = 25
const ROW_ICON = 19
const SEPARATOR = ' · '
const FOCUS = 'outline-focus -outline-offset-2 data-focus-visible:outline-2'
const ROW = `flex min-h-tab w-full cursor-pointer items-center gap-md rounded-control px-md text-start text-body font-semibold data-hovered:bg-inner data-pressed:bg-inner ${FOCUS}`

const APPEARANCES: readonly IconSwitchOption<Appearance>[] = [
  { id: Appearance.enum.light, labelKey: 'account.appearanceLight', Icon: Sun },
  { id: Appearance.enum.dark, labelKey: 'account.appearanceDark', Icon: Moon },
  { id: Appearance.enum.system, labelKey: 'account.appearanceSystem', Icon: Monitor },
]

function Name({ soldierId, fallback }: { readonly soldierId: SoldierId; readonly fallback: string | null }) {
  const person = usePerson(soldierId)
  const read = person.status === 'ready' ? person.value : null
  return read === null ? fallback : [fullName(read.soldier), ...(read.rank === null ? [] : [read.rank.title])].join(SEPARATOR)
}

/** The name, the rank and the account. A soldier who may not read their own record still has their account's name. */
function Who({ identity }: { readonly identity: AuthIdentity }) {
  const session = useSession()
  const soldierId = session.status === 'ready' && session.value.status === 'linked' ? session.value.soldier_id : null
  return (
    <div className="flex min-w-none flex-col px-md pt-sm pb-xs">
      <p className="truncate text-heading font-bold">{soldierId === null ? identity.display_name : <Name soldierId={soldierId} fallback={identity.display_name} />}</p>
      <p dir="ltr" className="truncate text-end text-small text-text-muted">
        {identity.email}
      </p>
    </div>
  )
}

/** The foot of the profile: the emblem, quiet, and the version under it (D-550). */
function Foot() {
  const version = useVersion()
  return (
    <div className="flex flex-col items-center gap-xs pt-md pb-sm text-text-faint">
      <Bison className="w-touch" />
      {version === null ? null : (
        <p className="text-caption text-text-muted select-text">
          <span className="sr-only">{t('testingTools.version')} </span>
          <bdi className="tabular-nums">{version}</bdi>
        </p>
      )}
    </div>
  )
}

function Row({ label, Icon, onPress }: { readonly label: string; readonly Icon: LucideIcon; readonly onPress: () => void }) {
  return (
    <AriaButton onPress={onPress} className={ROW}>
      <Icon aria-hidden size={ROW_ICON} className="shrink-0 text-text-muted" />
      {label}
    </AriaButton>
  )
}

export function ProfileMenu({ identity }: { readonly identity: AuthIdentity }) {
  const place = useShellPlace()
  const appearance = useAppearance()
  const reportSave = useReportPreferenceSave()
  const { signOut, question } = useSignOutStep(() => {
    // The address keeps its search through sign-in (D-092): whoever signs in next starts on the calendar.
    place.openTab(TWO_SCREENS.home)
  })
  const { offer, install } = useInstallOffer()
  const defines = useSettingsSections().length > 0
  const [open, setOpen] = useState(false)
  const [iosHintOpen, setIosHintOpen] = useState(false)
  const showIosHint = () => {
    setOpen(false)
    setIosHintOpen(true)
  }
  return (
    <>
      <DialogTrigger isOpen={open} onOpenChange={setOpen}>
        <AriaButton
          aria-label={t('screens.profile')}
          className={`inline-flex size-touch shrink-0 cursor-pointer items-center justify-center rounded-full text-text data-pressed:bg-inner ${FOCUS}`}
        >
          <CircleUserRound aria-hidden size={TRIGGER_ICON} strokeWidth={1.8} />
        </AriaButton>
        <Popover placement="bottom end" offset={8} className="glass-menu w-menu max-w-full rounded-card p-xs shadow-menu">
          <Dialog aria-label={t('screens.profile')} className="flex max-h-sheet-height flex-col gap-2xs overflow-y-auto outline-none">
            <Who identity={identity} />
            {appearance.editable ? (
              <div className="flex min-h-tab items-center justify-between gap-md px-md">
                <span className="text-body font-semibold">{t('account.appearance')}</span>
                <IconSwitch
                  labelKey="account.appearance"
                  options={APPEARANCES}
                  value={appearance.appearance}
                  onChange={(next) => {
                    reportSave(appearance.setAppearance(next))
                  }}
                />
              </div>
            ) : null}
            <div className="flex flex-col gap-sm px-md empty:hidden">
              <NotificationSettings plain onIosInstall={showIosHint} />
              <ApproveNowSwitch />
            </div>
            <div className="mt-2xs flex flex-col border-t border-divider-strong pt-2xs">
              {defines ? (
                <Row
                  label={t('navigation.tab')}
                  Icon={SlidersHorizontal}
                  onPress={() => {
                    setOpen(false)
                    place.openPage('tools')
                  }}
                />
              ) : null}
              {offer === 'none' ? null : (
                <Row
                  label={t('account.install')}
                  Icon={Download}
                  onPress={() => {
                    if (offer === 'prompt') void install()
                    else showIosHint()
                  }}
                />
              )}
              <Row
                label={t('account.signOut')}
                Icon={LogOut}
                onPress={() => {
                  setOpen(false)
                  signOut()
                }}
              />
            </div>
            <Foot />
            <IdentityList exclude={identity.auth_user_id} />
          </Dialog>
        </Popover>
      </DialogTrigger>
      {question}
      {iosHintOpen ? (
        <InfoDialog
          titleKey="account.installIosTitle"
          hintKey="account.installIosHint"
          onClose={() => {
            setIosHintOpen(false)
          }}
        />
      ) : null}
    </>
  )
}
