import { NotificationKind } from '@contracts'
import { t } from '@i18n'
import { useDeviceNotifications, useNotificationKinds, type AwaitingChoice } from '@logic'
import { Bell } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { Card } from '../../kit/Card'
import { Segmented, type SegmentedOption } from '../../primitives/Segmented'
import { SwitchField } from '../../primitives/SwitchField'
import { useInboxAccess } from '../inboxAccess'
import { useReportPreferenceSave } from '../preferenceFailure'
import { dynamicWords } from './pace'

// "התראות" on "אני" (D-356): this device's switch, then the kinds the soldier wants on all of their devices. The card
// exists only where the browser can push and the app has its key (D-076); iOS offers push to the installed app only,
// so there the card points at installing it. One switch for the phone, and under it, for who answers others, how what waits is told;
// the switch of each kind shows where the kinds are chosen apart (D-589).

const PACES: readonly SegmentedOption<AwaitingChoice>[] = [
  { id: 'each', label: 'notifications.awaitingEach' },
  { id: 'dynamic', label: 'notifications.awaitingDynamic' },
  { id: 'off', label: 'notifications.awaitingOff' },
]

/** When a request that awaits the soldier's approval is told (D-571): one choice of three. */
function Awaiting() {
  const { awaiting, setAwaiting, perKind } = useNotificationKinds()
  const reportSave = useReportPreferenceSave()
  if (awaiting === null) return null
  return (
    <div className="flex flex-col gap-xs">
      {perKind ? <p className="text-control font-semibold">{t('notifications.kindAwaitingMe')}</p> : null}
      <Segmented
        labelKey="notifications.kindAwaitingMe"
        options={perKind ? PACES : PACES.filter(({ id }) => id !== 'off')}
        value={awaiting}
        wide
        onChange={(choice) => {
          reportSave(setAwaiting(choice))
        }}
      />
      {awaiting === 'dynamic' ? <p className="text-small text-text-muted">{dynamicWords()}</p> : perKind ? null : <p className="text-small text-text-muted">{t('notifications.eachWords')}</p>}
    </div>
  )
}

/** On its own card, or as plain rows inside a menu (`plain`, D-536). */
function Ground({ plain, children }: { readonly plain: boolean; readonly children: ReactNode }) {
  return plain ? children : <Card titleKey="notifications.group">{children}</Card>
}

export function NotificationSettings({ onIosInstall, plain = false }: { readonly onIosInstall: () => void; readonly plain?: boolean }) {
  const device = useDeviceNotifications()
  const { kinds, setKind, perKind } = useNotificationKinds()
  const approves = useInboxAccess()
  const reportSave = useReportPreferenceSave()
  const { availability } = device
  if (availability === 'unsupported' || availability === 'checking') return null

  if (availability === 'ios_install') {
    return (
      <Ground plain={plain}>
        <AriaButton
          onPress={onIosInstall}
          className="flex min-h-touch w-full cursor-pointer items-center gap-sm rounded-control text-start text-small outline-focus outline-offset-2 data-focus-visible:outline-2"
        >
          <Bell aria-hidden size={16} className="shrink-0 text-text-muted" />
          {t('notifications.iosInstall')}
        </AriaButton>
      </Ground>
    )
  }

  const on = availability === 'on'
  const denied = availability === 'denied'
  return (
    <Ground plain={plain}>
      <SwitchField
        labelKey={perKind ? 'notifications.device' : 'notifications.group'}
        name="notifications_device"
        value={on}
        isDisabled={denied || device.isPending}
        onChange={(value) => {
          // A refused permission is no failure: the switch shows the browser's answer.
          reportSave(value ? device.enable() : device.disable())
        }}
      />
      {denied ? <p className="text-small text-text-muted">{t('notifications.denied')}</p> : null}
      {on && perKind ? (
        <SwitchField
          labelKey="notifications.kindMyRequest"
          name={`notifications_${NotificationKind.enum.my_request}`}
          value={kinds?.my_request === true}
          isDisabled={kinds === null}
          onChange={(value) => {
            reportSave(setKind(NotificationKind.enum.my_request, value))
          }}
        />
      ) : null}
      {on && approves ? <Awaiting /> : null}
    </Ground>
  )
}
