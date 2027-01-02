import { AnnouncementId, type AnnouncementRef, type Result, type SendAnnouncementInput, type SentAnnouncement, type Soldier, type SoldierId, type UnreadAnnouncement } from '@contracts'
import { namedOf } from '@domain'
import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { QUERY_KEYS } from '../queries/client'
import { useCommand } from '../queries/command'
import { loaded, type Loaded } from '../queries/loaded'
import { unwrap } from '../queries/results'
import { useSoldiers } from '../roster/hooks'
import { usePorts } from '../runtime/context'
import { useSession } from '../session/hooks'

// Messages of an administrator to the unit's people (D-576). A reader has the oldest they have not read, one at a time; who
// sends has what was sent and how many read it. The server alone decides who is which.

const UNREAD = [...QUERY_KEYS.announcements, 'unread'] as const
const SENT = [...QUERY_KEYS.announcements, 'sent'] as const

export interface UnreadMessage {
  /** The next message to read; NULL when none waits. */
  readonly message: UnreadAnnouncement | null
  /** It was read. It goes at once; a server that could not be told brings it again at the next entry. */
  readonly read: () => void
}

export function useUnreadMessage(): UnreadMessage {
  const { data } = usePorts()
  const unread: Loaded<readonly UnreadAnnouncement[]> = loaded(
    useQuery({ queryKey: UNREAD, queryFn: () => unwrap(data.repositories.announcements.unread()) }),
  )
  const [put, setPut] = useState<readonly AnnouncementId[]>([])
  const { run } = useCommand([UNREAD], data.commands.announcements.read)
  const message = unread.status === 'ready' ? (unread.value.find((one) => !put.includes(one.id)) ?? null) : null
  return {
    message,
    read: () => {
      if (message === null) return
      setPut((before) => [...before, message.id])
      void run({ id: message.id })
    },
  }
}

type Recipients = Pick<SendAnnouncementInput, 'soldier_id' | 'soldier_ids'>

/**
 * Whom a message goes to, of the `people` it could: everyone when all of them were chosen, and then also who joins the unit
 * before they read it; else the one or the several (D-585). NULL for nobody.
 */
export function recipientsOf(chosen: readonly SoldierId[], people: readonly SoldierId[]): Recipients | null {
  const [only] = chosen
  if (only === undefined) return null
  if (chosen.length === 1) return { soldier_id: only, soldier_ids: null }
  return { soldier_id: null, soldier_ids: people.every((id) => chosen.includes(id)) ? null : [...chosen] }
}

/** Whom a message was sent to; NULL for everyone. */
export const sentTo = namedOf

/** Whom a message may be written to: everyone in the unit but who writes it. */
export function useMessagePeople(): Loaded<readonly Soldier[]> {
  const session = useSession()
  const soldiers = useSoldiers()
  const own = session.status === 'ready' && session.value.status === 'linked' ? session.value.soldier_id : null
  return useMemo(() => (soldiers.status === 'ready' ? { status: 'ready', value: soldiers.value.filter((soldier) => soldier.id !== own) } : soldiers), [soldiers, own])
}

export interface SentMessages {
  /** What was sent, the newest first. */
  readonly sent: Loaded<readonly SentAnnouncement[]>
  /** Whoever may not send is refused the list (D-576): the door to it is then not shown. */
  readonly maySend: boolean
  readonly send: (body: string, to: Recipients) => Promise<Result<unknown>>
  readonly isSending: boolean
  readonly takeBack: (message: AnnouncementRef) => Promise<Result<unknown>>
}

export function useSentMessages(): SentMessages {
  const { data } = usePorts()
  const sent: Loaded<readonly SentAnnouncement[]> = loaded(useQuery({ queryKey: SENT, queryFn: () => unwrap(data.repositories.announcements.sent()) }))
  const sending = useCommand([SENT], data.commands.announcements.send)
  const takingBack = useCommand([SENT], data.commands.announcements.takeBack)
  return {
    sent,
    maySend: sent.status === 'ready',
    send: (body, to) => sending.run({ id: AnnouncementId.parse(crypto.randomUUID()), ...to, body }),
    isSending: sending.isPending,
    takeBack: ({ id }) => takingBack.run({ id }),
  }
}
