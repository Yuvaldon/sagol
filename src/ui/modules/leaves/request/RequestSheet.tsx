import type { AppError, CalendarDate, LeaveType } from '@contracts'
import { t, type I18nKey } from '@i18n'
import {
  pressedDay,
  requestSpan,
  steppedEvery,
  weekFits,
  withRepeats,
  withRhythmOf,
  type DaySelection,
  type RequestDayPart,
  type RequestRhythm,
  type RequestUntil,
  type RequestValues,
} from '@logic'
import { CalendarDays, ChevronLeft, Minus, Plus } from 'lucide-react'
import { useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Button as AriaButton, Dialog, Input, Modal, Switch, TextField, ToggleButton, ToggleButtonGroup, type Key } from 'react-aria-components'
import { dayText, formatDate } from '../../../patterns/dates'
import { useKeyboardRoom } from '../../../patterns/keyboardRoom'
import { FailureNotice } from '../../../patterns/Notices'
import { IconButton } from '../../../primitives/Button'
import { ModalOverlay } from '../../../primitives/overlays'
import { SwitchTrack } from '../../../primitives/SwitchField'
import { RequestMonth } from './RequestMonth'
import { TypeLine } from './TypeLine'

// The one request form (D-544), for a new request and for a change of one. It opens small: what it is, its kind in one line,
// and its days as a line of text. A press on a day opens the month in the place of the kinds and of the keyboard, and with it
// whether it comes back. Nothing opens over it. What may be asked and when it can be sent is the logic's.

const ICON = 20
const FOCUS = 'outline-focus outline-offset-2 data-focus-visible:outline-2'
const ROW = 'flex min-h-touch items-center justify-between gap-sm px-md text-input font-semibold'
const COMMA = ', '
const WORD = ' '
const ONE_DAY = 1
const TWO_DAYS = 2

const RHYTHMS: readonly { readonly id: RequestRhythm; readonly labelKey: I18nKey }[] = [
  { id: 'week', labelKey: 'request.everyWeek' },
  { id: 'days', labelKey: 'request.everyDays' },
]

type Room = CSSProperties & Record<'--keyboard' | '--keyboard-closed', string>

/** The surface a request is written on, above the keyboard. */
export function RequestSurface({ label, onClose, children }: { readonly label: string; readonly onClose: () => void; readonly children: ReactNode }) {
  const keyboard = useKeyboardRoom()
  const room: Room = { '--keyboard': `${String(keyboard)}px`, '--keyboard-closed': keyboard === 0 ? '1' : '0' }
  return (
    <ModalOverlay
      isOpen
      isDismissable
      onOpenChange={(shown) => {
        if (!shown) onClose()
      }}
      style={room}
      className="enter-scrim over-keyboard fixed inset-screen flex items-end justify-center bg-scrim px-sm"
    >
      <Modal className="enter-surface above-keyboard flex w-full max-w-drawer flex-col overflow-hidden rounded-notices bg-surface shadow-float">
        <Dialog aria-label={label} className="flex min-h-none flex-col overflow-y-auto p-md outline-none">
          {children}
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}

function everyText(days: number): string {
  if (days === ONE_DAY) return t('request.everyDay')
  if (days === TWO_DAYS) return t('request.everyTwoDays')
  return [t('request.every'), String(days), t('request.daysWord')].join(WORD)
}

function untilText({ day, roundEnd }: RequestUntil): string {
  if (roundEnd) return day === null ? t('request.repeatsToRoundEnd') : [t('request.repeatsToRoundEnd'), formatDate(day, 'dayMonthDigits')].join(COMMA)
  return day === null ? t('request.repeatsUntilAsk') : [t('request.repeatsUntil'), dayText(day)].join(WORD)
}

interface RepeatRowsProps {
  readonly values: RequestValues
  readonly until: RequestUntil
  readonly part: RequestDayPart
  readonly onValues: (values: RequestValues) => void
  readonly onPart: (part: RequestDayPart) => void
}

/** Whether it comes back, how often, and until when. */
function RepeatRows({ values, until, part, onValues, onPart }: RepeatRowsProps) {
  const active = part === 'until'
  const choose = (keys: Set<Key>) => {
    const chosen = RHYTHMS.find(({ id }) => keys.has(id))
    if (chosen !== undefined) onValues(withRhythmOf(values, chosen.id))
  }
  return (
    <>
      <Switch
        isSelected={values.repeats}
        onChange={(repeats) => {
          onValues(withRepeats(values, repeats))
          if (!repeats && active) onPart('end')
        }}
        className={`group cursor-pointer text-text outline-none ${ROW}`}
      >
        {t('request.repeats')}
        <SwitchTrack />
      </Switch>
      {values.repeats ? (
        <>
          <ToggleButtonGroup
            aria-label={t('request.rhythm')}
            selectionMode="single"
            disallowEmptySelection
            selectedKeys={[values.rhythm]}
            onSelectionChange={choose}
            className="flex h-touch shrink-0 rounded-full bg-inner p-xs"
          >
            {RHYTHMS.map(({ id, labelKey }) => (
              <ToggleButton
                key={id}
                id={id}
                isDisabled={id === 'week' && !weekFits(values)}
                className="flex flex-1 cursor-pointer items-center justify-center rounded-full text-body font-semibold text-text-muted outline-focus data-disabled:text-text-faint data-focus-visible:outline-2 data-selected:bg-tab-active data-selected:text-action-solid"
              >
                {t(labelKey)}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
          {values.rhythm === 'week' ? null : (
            <div className={ROW}>
              <span aria-live="polite" className="tabular-nums">
                {everyText(values.every_days)}
              </span>
              <span className="flex gap-xs">
                <IconButton
                  labelKey="request.fewerDays"
                  isDisabled={steppedEvery(values, -1).every_days === values.every_days}
                  onPress={() => {
                    onValues(steppedEvery(values, -1))
                  }}
                >
                  <Minus aria-hidden size={ICON} />
                </IconButton>
                <IconButton
                  labelKey="request.moreDays"
                  isDisabled={steppedEvery(values, 1).every_days === values.every_days}
                  onPress={() => {
                    onValues(steppedEvery(values, 1))
                  }}
                >
                  <Plus aria-hidden size={ICON} />
                </IconButton>
              </span>
            </div>
          )}
          <AriaButton
            aria-pressed={active}
            onPress={() => {
              onPart(active ? 'end' : 'until')
            }}
            className={`cursor-pointer rounded-full tabular-nums ${ROW} ${FOCUS} ${active ? 'text-action-solid' : until.day === null && !until.roundEnd ? 'text-text-faint' : 'text-text'}`}
          >
            {untilText(until)}
            <ChevronLeft aria-hidden size={ICON} className="shrink-0" />
          </AriaButton>
        </>
      ) : null}
    </>
  )
}

/** Its days as a line of text, each pressed to choose it on the month. */
function DaysLine({ values, part, onPart }: { readonly values: RequestValues; readonly part: RequestDayPart | null; readonly onPart: (part: RequestDayPart | null) => void }) {
  // Each is named by what it is and then by what is written on it, so whoever speaks to the phone may say either.
  const side = (which: 'start' | 'end', text: string, label: string, quiet: boolean) => (
    <AriaButton
      aria-label={[label, text].join(WORD)}
      aria-expanded={part === which}
      onPress={() => {
        onPart(part === which ? null : which)
      }}
      className={`inline-flex h-touch min-w-none cursor-pointer items-center rounded-full px-2xs text-input tabular-nums ${FOCUS} ${part === which ? 'font-bold text-action-solid' : quiet ? 'font-semibold text-text-muted' : 'font-bold text-text'}`}
    >
      <span className="truncate">{text}</span>
    </AriaButton>
  )
  const first = dayText(values.start)
  const last = values.end === null ? null : dayText(values.end)
  return (
    <div className="flex min-w-none flex-1 items-center gap-2xs ps-md">
      <CalendarDays aria-hidden size={ICON} className="me-2xs shrink-0 text-text" />
      {side('start', first, t('request.firstDay'), false)}
      {side(
        'end',
        last === null ? t('request.untilAsk') : [t('request.until'), last].join(WORD),
        t('request.lastDay'),
        last === null,
      )}
    </div>
  )
}

export interface RequestSheetProps {
  /** Above the words: whom it is for, or what is changed. */
  readonly head: ReactNode
  readonly values: RequestValues
  readonly onValues: (values: RequestValues) => void
  /** What may be asked for; none where the kind is not asked. */
  readonly types: readonly LeaveType[]
  /** Whether it has words of its own: a turn of the round has none (D-347). */
  readonly asksReason: boolean
  /** Whether it may come back: a new request may, and a change is of one leave. */
  readonly mayRepeat: boolean
  /** Opens on the month, where its days are what is changed. */
  readonly opensDays?: boolean
  readonly earliest: CalendarDate
  readonly today: CalendarDate
  readonly times: readonly DaySelection[]
  readonly until: RequestUntil
  /** What the reader has to know before sending, in words. */
  readonly note: string | null
  readonly failure: AppError | null
  readonly failureAction?: ReactNode
  readonly ready: boolean
  readonly send: { readonly label: string; readonly icon: ReactNode; readonly isPending: boolean; readonly onPress: () => void }
}

export function RequestSheet({
  head,
  values,
  onValues,
  types,
  asksReason,
  mayRepeat,
  opensDays = false,
  earliest,
  today,
  times,
  until,
  note,
  failure,
  failureAction,
  ready,
  send,
}: RequestSheetProps) {
  const [part, setPart] = useState<RequestDayPart | null>(opensDays ? 'start' : null)
  const input = useRef<HTMLInputElement>(null)
  const blocked = !ready || send.isPending
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        if (blocked) input.current?.focus()
        else send.onPress()
      }}
      className="flex flex-col gap-sm"
    >
      {head}
      {failure === null ? null : <FailureNotice error={failure}>{failureAction}</FailureNotice>}
      {asksReason ? (
        <TextField
          aria-label={t('screens.reason')}
          value={values.reason}
          onChange={(reason) => {
            onValues({ ...values, reason })
          }}
          autoFocus={!opensDays}
        >
          <Input
            ref={input}
            name="reason"
            autoComplete="off"
            enterKeyHint="send"
            placeholder={t('screens.reason')}
            // The keyboard comes in the month's place, and never over it.
            onFocus={() => {
              setPart(null)
            }}
            className="h-tab w-full min-w-none rounded-full bg-inner px-lg text-input text-text outline-focus placeholder:text-text-muted data-focused:outline-2"
          />
        </TextField>
      ) : null}
      {part === null ? (
        <TypeLine
          types={types}
          value={values.leave_type_id}
          onChange={(leave_type_id) => {
            onValues({ ...values, leave_type_id })
          }}
        />
      ) : (
        <>
          <RequestMonth
            values={values}
            part={part}
            earliest={earliest}
            today={today}
            times={times}
            until={until.day}
            onDay={(day) => {
              const pressed = pressedDay(values, part, day)
              onValues(pressed.values)
              setPart(pressed.part)
            }}
          />
          {mayRepeat ? <RepeatRows values={values} until={until} part={part} onValues={onValues} onPart={setPart} /> : null}
        </>
      )}
      {note === null ? null : (
        <p role="status" className="px-md text-small text-text-muted">
          {note}
        </p>
      )}
      {/* Stays in sight where the month is taller than the screen. */}
      <div className="sticky -bottom-md -mx-md -mb-md flex items-center gap-xs bg-surface px-md pt-2xs pb-md">
        <DaysLine values={values} part={part} onPart={setPart} />
        <AriaButton
          type="submit"
          aria-label={send.label}
          isDisabled={blocked}
          className={`inline-flex size-touch shrink-0 cursor-pointer items-center justify-center rounded-full bg-action-solid text-on-action data-disabled:bg-inner data-disabled:text-text-faint ${FOCUS}`}
        >
          {send.icon}
        </AriaButton>
      </div>
      <span className="sr-only" aria-live="polite">
        {[requestSpan(values).start, requestSpan(values).end].map((day) => dayText(day)).join(WORD)}
      </span>
    </form>
  )
}
