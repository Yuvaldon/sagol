import { NOTIFICATIONS } from '@config'
import type { NotificationKind, NotificationPace, Result } from '@contracts'
import { heardKinds } from '@domain'
import { useMutation } from '@tanstack/react-query'
import { useSyncExternalStore } from 'react'
import type { PushAvailability, PushPort, DataPort } from '../ports'
import { usePorts } from '../runtime/context'
import { useIsViewing } from '../session/viewed'
import { useMyPreferences, useUpdateMyPreferences, type PreferenceSaved } from '../session/preferences'

// Phone notifications on this device (D-356, D-358): the browser's answer, and the server's record of the install.

const DONE: Result<null> = { ok: true, value: null }
const UNAVAILABLE: Result<null> = { ok: false, error: { code: 'unavailable' } }

/** Unsubscribes the browser, then forgets the install on the server; nothing to do when the browser had none. */
async function forgetDevice(push: PushPort, data: DataPort): Promise<Result<null>> {
  const endpoint = await push.disable()
  if (endpoint === null) return DONE
  const result = await data.commands.notifications.unsubscribe({ endpoint })
  return result.ok ? DONE : result
}

async function enableDevice(push: PushPort, data: DataPort): Promise<Result<null>> {
  const install = await push.enable()
  // No permission: the browser's answer is the state the switch shows (denied or off).
  if (install === null) return DONE
  const result = await data.commands.notifications.subscribe(install)
  if (result.ok) return DONE
  // The server refused it: the browser keeps no subscription the server does not know.
  await push.disable().catch(() => null)
  return result
}

export interface DeviceNotifications {
  readonly availability: PushAvailability
  /** Asks the browser, then records the install; a refused permission is not a failure. */
  readonly enable: () => Promise<Result<null>>
  /** Unsubscribes the browser, then the server (D-356). */
  readonly disable: () => Promise<Result<null>>
  readonly isPending: boolean
  /** Whether they are on now, asked of the browser after a change and not of the last render. */
  readonly isOn: () => boolean
}

/** The "התראות במכשיר הזה" switch (D-356). */
export function useDeviceNotifications(): DeviceNotifications {
  const { push, data } = usePorts()
  const answer = useSyncExternalStore(push.subscribe, push.current)
  // The browser is the administrator's, not the soldier's they look as: nothing is offered for it then (D-507).
  const availability = useIsViewing() ? 'unsupported' : answer
  const mutation = useMutation({
    mutationFn: (on: boolean): Promise<Result<null>> =>
      (on ? enableDevice(push, data) : forgetDevice(push, data)).catch(() => UNAVAILABLE),
  })
  return {
    availability,
    enable: () => mutation.mutateAsync(true),
    disable: () => mutation.mutateAsync(false),
    isPending: mutation.isPending,
    isOn: () => push.current() === 'on',
  }
}

/**
 * Sign-out's first step (D-358): best effort, so a failure here never keeps the soldier signed in, and bounded, so a
 * push service that hangs never does either (D-433). Both requests leave at once, while the session still holds
 * (D-438): the server forgets the endpoint the browser holds even when the browser's own unsubscribe never answers,
 * and nothing is sent after the limit, when the session may be gone.
 */
export async function forgetThisDevice(push: PushPort, data: DataPort): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const limit = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, NOTIFICATIONS.signOutUnsubscribeTimeoutMs)
  })
  // A browser that cannot say what it holds still unsubscribes: only the server's half needs the endpoint.
  const forgotten = push
    .installed()
    .catch(() => null)
    .then((install) =>
      Promise.allSettled([
        (async () => push.disable())(),
        (async () => (install === null ? null : data.commands.notifications.unsubscribe({ endpoint: install.endpoint })))(),
      ]),
    )
    .then(
      () => undefined,
      () => undefined,
    )
  return Promise.race([forgotten, limit]).finally(() => {
    clearTimeout(timer)
  })
}

/**
 * Sends the browser's current install again, so the server holds the endpoint the browser renewed on its own (D-434).
 * Best effort: the switch still reads the browser's answer, and a dead endpoint ends on its next 404 or 410 (D-358).
 */
export async function resendThisDevice(push: PushPort, data: DataPort): Promise<void> {
  try {
    const install = await push.installed()
    if (install !== null) await data.commands.notifications.subscribe(install)
  } catch {
    // Nothing to do: the next start sends it again.
  }
}

export interface NotificationKinds {
  /** NULL while the preferences cannot be read, so the choice is not offered (D-076). */
  readonly kinds: Readonly<Record<NotificationKind, boolean>> | null
  /** Whether each kind is chosen on its own; otherwise the phone's one switch is all there is (D-589). */
  readonly perKind: boolean
  readonly setKind: (kind: NotificationKind, on: boolean) => Promise<PreferenceSaved>
  /** How what awaits the soldier's approval is told (D-571): the pace, or `off`. NULL as above. */
  readonly awaiting: AwaitingChoice | null
  readonly setAwaiting: (choice: AwaitingChoice) => Promise<PreferenceSaved>
}

/** One choice of three, of a kind that is on or off and, when it is on, has a pace. */
export type AwaitingChoice = NotificationPace | 'off'

/** Which kinds the soldier wants, on every device they subscribed (D-358). */
export function useNotificationKinds(): NotificationKinds {
  const preferences = useMyPreferences()
  const save = useUpdateMyPreferences()
  const kinds = preferences.status === 'ready' ? preferences.value.notifications : null
  const heard = kinds === null ? null : heardKinds(kinds, NOTIFICATIONS.perKind)
  return {
    kinds: heard,
    perKind: NOTIFICATIONS.perKind,
    // Over the row as stored at save time: two quick switches both stay.
    setKind: (kind, on) => save.run((stored) => ({ notifications: { ...stored.notifications, [kind]: on } })),
    awaiting: kinds === null || heard === null ? null : heard.awaiting_me ? kinds.awaiting_pace : 'off',
    setAwaiting: (choice) =>
      save.run((stored) => ({
        // Turned off, the pace is kept for when it comes back.
        notifications: { ...stored.notifications, awaiting_me: choice !== 'off', ...(choice === 'off' ? {} : { awaiting_pace: choice }) },
      })),
  }
}
