import type { RoleId, SoldierId } from '@contracts'
import { t } from '@i18n'
import {
  daysFrom,
  givable,
  monthSpan,
  replacedBy,
  useCommandRanks,
  useGivers,
  useGiving,
  useOverlayLayer,
  useToday,
  weeksOf,
  type AccessView,
  type GiveDraft,
} from '@logic'
import { CalendarDays, Check } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { Month } from '../../../kit/Month'
import { FormSheet, RoundSend, WhomLine } from '../../../patterns/FormSheet'
import { PeoplePicker } from '../../../patterns/PeoplePicker'
import { peopleText } from '../../../patterns/people'
import { Segmented } from '../../../primitives/Segmented'
import { useNotices } from '../../notices'
import { ChoiceCapsules } from './ChoiceCapsules'
import { untilText } from './words'

// Giving a permission (D-612), written as a request is (D-544): for whom, which template, for good or until a day, and one round
// button. Before it is pressed one line says what it takes the place of, by name where it is not the same for everyone chosen.

const ICON = 20
const SEPARATOR = '· '
const COMMA = ', '

export interface GiveSheetProps {
  readonly view: AccessView
  readonly start: GiveDraft
  readonly onClose: () => void
}

/** What stands now, before the word of what becomes of it. */
function Before({ draft, view }: { readonly draft: GiveDraft; readonly view: AccessView }) {
  const replaced = replacedBy(draft, view.people)
  if (replaced === null) return null
  const nameOf = (id: RoleId) => view.templates.find((template) => template.role.id === id)?.role.name ?? ''
  const whose = replaced.who === null ? null : peopleText(replaced.who, view.people.map((person) => person.soldier))
  return (
    <p role="status" className="flex min-w-none items-baseline gap-xs px-md text-body text-text-muted">
      {t(draft.dated ? 'access.give.addedTo' : 'access.give.instead')}
      <span className="shrink-0 font-bold text-text">{replaced.roles.map(nameOf).join(COMMA)}</span>
      {whose === null ? null : <span className="min-w-none truncate">{[SEPARATOR, whose].join('')}</span>}
    </p>
  )
}

/** The day it is over at the end of. */
function UntilMonth({ until, onDay }: { readonly until: GiveDraft['until']; readonly onDay: (day: NonNullable<GiveDraft['until']>) => void }) {
  const today = useToday()
  const [offset, setOffset] = useState(0)
  const span = useMemo(() => (today === null ? null : monthSpan(today, offset)), [today, offset])
  const weeks = useMemo(() => (span === null ? [] : weeksOf(daysFrom(span.first, span.days).map((date) => ({ date })))), [span])
  if (today === null || span === null) return null
  return (
    <Month
      month={span.first}
      weeks={weeks}
      today={today}
      previousKey="access.give.previousMonth"
      nextKey="access.give.nextMonth"
      onPrevious={
        offset === 0
          ? null
          : () => {
              setOffset(offset - 1)
            }
      }
      onNext={() => {
        setOffset(offset + 1)
      }}
      select={{ covers: (day) => day === until, allows: (day) => day >= today, onDay, ranges: until === null ? [] : [{ start: today, end: until }] }}
    />
  )
}

export function GiveSheet({ view, start, onClose }: GiveSheetProps) {
  const notices = useNotices()
  const { people } = useGivers()
  const ranks = useCommandRanks()
  const { give } = useGiving()
  const [draft, setDraft] = useState<GiveDraft>(start)
  /** The list of people: first of all where nobody was chosen yet, and then over the form that is being written. */
  const [picking, setPicking] = useState<'first' | 'over' | null>(start.who.length === 0 ? 'first' : null)
  const [month, setMonth] = useState(false)
  const stopPicking = () => {
    setPicking(null)
  }
  // Back from the first list leaves the form, which has nothing in it yet.
  useOverlayLayer(picking === 'over', stopPicking)
  const change = (next: Partial<GiveDraft>) => {
    setDraft({ ...draft, ...next })
  }
  const ready = givable(draft, view.people, view.timezone) && !give.isPending
  // A role that does not say over whom is not a template yet, and one with an end is never the default.
  const choices = view.templates.filter((template) => template.role.reach !== null && !(draft.dated && template.isDefault))
  const submit = async () => {
    if (!ready) return
    const result = await give.run({ draft, timezone: view.timezone })
    if (!result.ok) {
      const unplaced = result.error.code === 'validation_failed' && result.error.issues.some((issue) => issue.code === 'invalid_value' && issue.path.at(-1) === 'grantee_soldier_id')
      notices.fail(result.error, unplaced ? 'access.give.outOfReach' : undefined)
      return
    }
    onClose()
    notices.say(t('access.saved'))
  }
  return (
    <FormSheet label={t('access.new')} onClose={picking === 'over' ? stopPicking : onClose}>
      {picking === null ? null : (
        <PeoplePicker
          ask={t('access.give.whom')}
          people={people}
          chosen={draft.who}
          onChange={(who: readonly SoldierId[]) => {
            change({ who })
          }}
          onDone={stopPicking}
          {...(ranks.status === 'ready' ? { ranks: ranks.value } : {})}
        />
      )}
      {picking === null ? (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            void submit()
          }}
          className="flex flex-col gap-md"
        >
          <WhomLine
            ask={t('access.give.whom')}
            before={t('access.give.for')}
            names={peopleText(draft.who, people)}
            onPress={() => {
              setPicking('over')
            }}
          />
          <ChoiceCapsules
            label={t('access.template')}
            choices={choices.map(({ role }) => ({ id: role.id, name: role.name }))}
            value={draft.role}
            onChange={(id) => {
              change({ role: choices.find((template) => template.role.id === id)?.role.id ?? null })
            }}
          />
          <Before draft={draft} view={view} />
          {month ? (
            <UntilMonth
              until={draft.until}
              onDay={(until) => {
                change({ until })
                setMonth(false)
              }}
            />
          ) : null}
          <div className="flex min-h-touch items-center justify-between gap-sm">
            <Segmented
              labelKey="access.give.length"
              options={[
                { id: 'fixed', label: 'access.give.fixed' },
                { id: 'dated', label: 'access.give.dated' },
              ]}
              value={draft.dated ? 'dated' : 'fixed'}
              onChange={(id) => {
                const dated = id === 'dated'
                change({ dated, role: dated && view.templates.some((template) => template.isDefault && template.role.id === draft.role) ? null : draft.role })
                setMonth(dated && draft.until === null)
              }}
            />
            {draft.dated ? (
              <AriaButton
                aria-expanded={month}
                onPress={() => {
                  setMonth(!month)
                }}
                className={`inline-flex h-touch min-w-none flex-1 cursor-pointer items-center gap-snug rounded-full px-xs text-input font-bold tabular-nums outline-focus outline-offset-2 data-focus-visible:outline-2 ${month ? 'text-action-solid' : ''}`}
              >
                <CalendarDays aria-hidden size={ICON} className="shrink-0" />
                <span className="truncate">{draft.until === null ? t('access.until') : untilText(draft.until)}</span>
              </AriaButton>
            ) : null}
            <RoundSend label={t('access.give.save')} isDisabled={!ready}>
              <Check aria-hidden size={ICON} strokeWidth={2.6} />
            </RoundSend>
          </div>
        </form>
      ) : null}
    </FormSheet>
  )
}
