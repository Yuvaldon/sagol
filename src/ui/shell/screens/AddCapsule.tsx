import { NEW_ENTITY, PANEL_IDS, SHELL } from '@config'
import type { AppError, CalendarDate, LeaveTypeId } from '@contracts'
import { t } from '@i18n'
import { askedDay, spanFrom, steppedSpan, usePanel, useQuickRequest, useToday, type DaySelection, type QuickRequest } from '@logic'
import { ArrowUp, Minus, PanelTopOpen, Plus } from 'lucide-react'
import { useRef, useState, type CSSProperties } from 'react'
import { Button as AriaButton, Dialog, Input, Modal, Radio, RadioGroup, TextField } from 'react-aria-components'
import { useWrittenRequests } from '../../modules/leaves/written'
import { daysShortText, formatDate } from '../../patterns/dates'
import { useKeyboardRoom } from '../../patterns/keyboardRoom'
import { FailureNotice } from '../../patterns/Notices'
import { RuleGateDialog } from '../../patterns/rules/RuleGate'
import { useRuleGate } from '../../patterns/rules/ruleAnswer'
import { IconButton } from '../../primitives/Button'
import { ModalOverlay } from '../../primitives/overlays'
import { iconOf } from '../../theme/icons'
import { useShellChrome } from '../chrome'
import { useNotices } from '../notices'

// The capsule that adds a request on the chosen day (D-536), as a phone's own calendar adds an event: a press puts the
// cursor in it, and the reason is what is written. Over the keyboard, one line with its days, whose end moves, and the way to
// send; the full form is one press away, with all of it filled. What may be asked, and whether it can be sent, is the
// logic's (`useQuickRequest`).

const PLUS = 24
const ICON = 20
const TYPE_ICON = 16
const FOCUS = 'outline-focus outline-offset-2 data-focus-visible:outline-2'

/** The capsule at rest: the day it adds on, and a plus. */
export function CapsuleFace({ day, className, onPress }: { readonly day: CalendarDate; readonly className: string; readonly onPress: () => void }) {
  return (
    <AriaButton
      onPress={onPress}
      className={`${className} glass-bar pointer-events-auto flex cursor-pointer items-center justify-between gap-md overflow-hidden rounded-full ps-xl pe-md text-start text-body text-text-muted ${FOCUS}`}
    >
      <span className="min-w-none truncate tabular-nums">{[t('screens.addOn'), formatDate(day, 'dayMonth')].join('')}</span>
      <Plus aria-hidden size={PLUS} strokeWidth={SHELL.tabStroke.action} className="shrink-0 text-action-solid" />
    </AriaButton>
  )
}

type Room = CSSProperties & Record<'--keyboard' | '--keyboard-closed', string>

interface Draft {
  readonly days: DaySelection
  readonly reason: string
  readonly typeId: LeaveTypeId
}

function Composer({ quick, day, onClose }: { readonly quick: QuickRequest; readonly day: CalendarDate; readonly onClose: () => void }) {
  const { open } = usePanel()
  const written = useWrittenRequests()
  const notices = useNotices()
  const gate = useRuleGate()
  const keyboard = useKeyboardRoom()
  const [first] = quick.types
  const [draft, setDraft] = useState<Draft | null>(() => (first === undefined ? null : { days: spanFrom(day), reason: '', typeId: first.id }))
  const [refused, setRefused] = useState<AppError | null>(null)
  const input = useRef<HTMLInputElement>(null)
  if (draft === null) return null
  const { days, reason, typeId } = draft
  const ready = quick.ready(draft)
  const change = (part: Partial<Draft>) => {
    setRefused(null)
    setDraft({ ...draft, ...part })
  }
  const send = () => {
    if (!ready || quick.isPending) {
      input.current?.focus()
      return
    }
    void gate.run(
      (acknowledged) => quick.run(draft, acknowledged),
      (result) => {
        if (result.ok) {
          notices.say(t('screens.added'))
          onClose()
        } else setRefused(result.error)
      },
    )
  }
  const room: Room = { '--keyboard': `${String(keyboard)}px`, '--keyboard-closed': keyboard === 0 ? '1' : '0' }
  return (
    <>
      <ModalOverlay
        isOpen
        isDismissable
        onOpenChange={(shown) => {
          if (!shown) onClose()
        }}
        style={room}
        className="enter-scrim over-keyboard fixed inset-screen flex items-end justify-center bg-scrim px-sm"
      >
        <Modal className="enter-surface w-full max-w-drawer rounded-notices bg-surface shadow-float">
          <Dialog aria-label={t('leaves.new')} className="outline-none">
            <form
              onSubmit={(event) => {
                event.preventDefault()
                send()
              }}
              className="flex flex-col gap-sm p-md"
            >
              {refused === null ? null : <FailureNotice error={refused} />}
              <TextField
                aria-label={t('screens.reason')}
                value={reason}
                onChange={(next) => {
                  change({ reason: next })
                }}
                autoFocus
              >
                <Input
                  ref={input}
                  name="reason"
                  autoComplete="off"
                  enterKeyHint="send"
                  placeholder={t('screens.reason')}
                  className="h-tab w-full min-w-none rounded-full bg-inner px-lg text-input outline-focus placeholder:text-text-muted data-focus-visible:outline-2"
                />
              </TextField>
              {quick.types.length < 2 ? null : (
                <RadioGroup
                  aria-label={t('leaves.type')}
                  value={typeId}
                  onChange={(key) => {
                    const type = quick.types.find((candidate) => candidate.id === key)
                    if (type !== undefined) change({ typeId: type.id })
                  }}
                  orientation="horizontal"
                  className="no-bar -mx-md flex gap-xs overflow-x-auto px-md"
                >
                  {quick.types.map((type) => {
                    const Icon = iconOf(type.icon_key)
                    return (
                      <Radio
                        key={type.id}
                        value={type.id}
                        className={`inline-flex h-touch shrink-0 cursor-pointer items-center gap-xs rounded-full border border-divider-strong px-md text-body font-semibold text-text-muted outline-focus -outline-offset-2 data-focus-visible:outline-2 data-selected:border-transparent data-selected:bg-action-soft data-selected:text-on-action-soft`}
                      >
                        {Icon === null ? null : <Icon aria-hidden size={TYPE_ICON} strokeWidth={2.2} className="shrink-0" />}
                        {type.name}
                      </Radio>
                    )
                  })}
                </RadioGroup>
              )}
              <div className="flex items-center gap-xs">
                <div className="flex min-w-none flex-1 items-center">
                  <IconButton
                    labelKey="screens.dayLess"
                    isDisabled={days.start === days.end}
                    onPress={() => {
                      change({ days: steppedSpan(days, -1) })
                    }}
                  >
                    <Minus aria-hidden size={ICON} />
                  </IconButton>
                  <p aria-live="polite" className="min-w-none truncate text-center text-body font-bold tabular-nums">
                    {daysShortText(days.start, days.end)}
                  </p>
                  <IconButton
                    labelKey="screens.dayMore"
                    onPress={() => {
                      change({ days: steppedSpan(days, 1) })
                    }}
                  >
                    <Plus aria-hidden size={ICON} />
                  </IconButton>
                </div>
                <IconButton
                  labelKey="screens.fullForm"
                  onPress={() => {
                    const span = { start_date: days.start, end_date: days.end }
                    written.hold({ days: span, request: { reason, leave_type_id: typeId } })
                    onClose()
                    open(PANEL_IDS.leaves, { entity: NEW_ENTITY, draft: span })
                  }}
                >
                  <PanelTopOpen aria-hidden size={ICON} />
                </IconButton>
                <AriaButton
                  type="submit"
                  aria-label={t('leaves.submit')}
                  isDisabled={!ready || quick.isPending}
                  className={`inline-flex size-touch shrink-0 cursor-pointer items-center justify-center rounded-full bg-action-solid text-on-action data-disabled:bg-inner data-disabled:text-text-faint ${FOCUS}`}
                >
                  <ArrowUp aria-hidden size={ICON} strokeWidth={2.4} />
                </AriaButton>
              </div>
            </form>
          </Dialog>
        </Modal>
      </ModalOverlay>
      <RuleGateDialog gate={gate} isPending={quick.isPending} />
    </>
  )
}

export function AddCapsule({ className }: { readonly className: string }) {
  const quick = useQuickRequest()
  const today = useToday()
  const { day } = useShellChrome()
  const [writing, setWriting] = useState(false)
  if (quick === null || today === null) return null
  const asked = askedDay(day, today)
  return (
    <>
      <CapsuleFace
        day={asked}
        className={className}
        onPress={() => {
          setWriting(true)
        }}
      />
      {writing ? (
        <Composer
          quick={quick}
          day={asked}
          onClose={() => {
            setWriting(false)
          }}
        />
      ) : null}
    </>
  )
}
