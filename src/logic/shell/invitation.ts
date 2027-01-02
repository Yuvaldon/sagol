import { DEVICE_KEYS } from '@config'
import type { Result } from '@contracts'
import { useCallback, useState } from 'react'
import { useDeviceFlag } from '../device/hooks'
import type { PushAvailability } from '../ports'
import { useSession } from '../session/hooks'
import { useInstallOffer } from './hooks'
import { useDeviceNotifications } from './push'

// The invitation to notifications at entry (D-575): once on a phone, for who is signed in and can get them there. The phone's
// own question comes only after this one was answered with a yes, since a phone asks once.

/** What a yes sets off: `steps`, an iPhone that must be shown how to add the app to its home screen; `phone`, the phone itself asks. */
export type InvitationWay = 'steps' | 'phone'

/** Whether to invite, and how. An installed app on a phone that was asked before it was installed is asked again: it is another store. */
export function invitationWay(availability: PushAvailability, answered: boolean): InvitationWay | null {
  if (answered) return null
  if (availability === 'ios_install') return 'steps'
  return availability === 'off' ? 'phone' : null
}

/** What came of a yes: notifications are on, or the phone was told no. */
export type InvitationOutcome = 'on' | 'refused'

export interface NotificationInvitation {
  readonly way: InvitationWay | null
  /** Whether it speaks of the home screen too: to everyone, offered by the browser or not, but who opened the app from there. */
  readonly adds: boolean
  /** Adds the app to the home screen where the browser offers it, then has the phone ask. */
  readonly accept: () => Promise<Result<InvitationOutcome>>
  /** The steps were seen, or "not now": it does not come again on this phone. */
  readonly answer: () => void
  readonly isPending: boolean
}

export function useNotificationInvitation(): NotificationInvitation {
  const session = useSession()
  const device = useDeviceNotifications()
  const { offer, installed, install } = useInstallOffer()
  const answered = useDeviceFlag(DEVICE_KEYS.notificationsAnswered)
  const [isPending, setPending] = useState(false)
  const linked = session.status === 'ready' && session.value.status === 'linked'
  const { set } = answered
  const answer = useCallback(() => {
    set(true)
  }, [set])
  const accept = async (): Promise<Result<InvitationOutcome>> => {
    setPending(true)
    try {
      // First the home screen: its question needs the press that is still fresh.
      if (offer === 'prompt') await install()
      const result = await device.enable()
      if (!result.ok) return result
      return { ok: true, value: device.isOn() ? 'on' : 'refused' }
    } finally {
      setPending(false)
      answer()
    }
  }
  return { way: linked ? invitationWay(device.availability, answered.value || isPending) : null, adds: !installed, accept, answer, isPending }
}
