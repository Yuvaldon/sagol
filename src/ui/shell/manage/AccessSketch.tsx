// A SKETCH FOR PICTURES ONLY (throwaway branch, never merged): the access centre, on the app's real parts, with invented
// people held in the screen. Its words are written here and not in i18n, and its decisions are not in logic, because
// nothing of it is the app's.
import { SHELL } from '@config'
import type { CalendarDate } from '@contracts'
import { daysFrom, monthSpan, useToday, weeksOf } from '@logic'
import { ArrowRight, CalendarDays, Check, ChevronDown, ChevronLeft, Copy, Ellipsis, Pencil, Plus, Search, SlidersHorizontal, Trash2, X } from 'lucide-react'
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { Button as AriaButton, Checkbox, CheckboxGroup, Heading, Input, Radio, RadioGroup, SearchField, Switch, Tab, TabList, TabPanel, Tabs, TextField, ToggleButton, ToggleButtonGroup } from 'react-aria-components'
import { useUnfolded } from '../../board/day/openRow'
import { ChosenRow } from '../../kit/ChosenRow'
import { GlassCapsule, GlassCircle } from '../../kit/Glass'
import { Month } from '../../kit/Month'
import { OptionsMenu } from '../../kit/OptionsMenu'
import { dayText } from '../../patterns/dates'
import { FormSheet, RoundSend, WhomLine } from '../../patterns/FormSheet'
import { Button } from '../../primitives/Button'
import { Segmented } from '../../primitives/Segmented'
import { SwitchTrack } from '../../primitives/SwitchField'
import { CapsuleButton } from './CapsuleButton'
import { useNotices } from '../notices'
import { PageFrame, PageHeading } from '../PageFrame'

const FOCUS = 'outline-focus -outline-offset-2 data-focus-visible:outline-2'
const CAPSULE = 'inline-flex h-bar shrink-0 cursor-pointer items-center rounded-full bg-inner px-lg text-body font-semibold text-text outline-focus -outline-offset-2 data-focus-visible:outline-2 data-selected:bg-action-solid data-selected:text-on-action'

const RANKS = ['מ״פ', 'סמ״פ', 'מ״מ', 'סמל', 'מ״כ', 'לוחם'] as const
type Rank = (typeof RANKS)[number]
interface One {
  readonly id: string
  readonly name: string
  readonly rank: Rank
}
const named = (rank: Rank, names: string): One[] => names.split(', ').map((name) => ({ id: name, name, rank }))
const PEOPLE: readonly One[] = [
  ...named('מ״פ', 'שי אדרי'),
  ...named('סמ״פ', 'גיא בן חיים'),
  ...named('מ״מ', 'אורן ברק, עידן רז, ליאור נחום'),
  ...named('סמל', 'נועם לוי, משה ישראלי, טל זמיר'),
  ...named('מ״כ', 'עידו אזולאי, איתי כהן, אלון חדד, רותם שגיא, יובל אלמוג, ניר הראל, עומר פרץ, דור אשכנזי, אסף קורן'),
  ...named('לוחם', 'אורי ביטון, אריאל פרידמן, דניאל אברהם, יואב דהן, יונתן מזרחי, יעל סלע, נדב גבאי, עמית רוזן, רועי שפירא, תומר מלכה, איתמר קליין, אלכסנדר בן דוד אוחיון, ברק סויסה, גל מימון, חן ועקנין, ידין גולן, ינון צרפתי, מתן עמר, סהר אביטל, עדי שטרן, פלג רביבו, שחר טל'),
].toSorted((a, b) => a.name.localeCompare(b.name, 'he'))

// One scale for every row, each step with the ones before it; a row leaves out a step that it has nothing for.
const STEPS = ['ללא', 'צפייה', 'עריכה', 'אישור'] as const
const ASKS = [
  { key: 'who', name: 'על מי', choices: ['עצמו', 'כיתה', 'מחלקה', 'פלוגה'], steps: [0, 1, 2, 3] },
  { key: 'leaves', name: 'בקשות', choices: STEPS, steps: [0, 1, 2, 3] },
  { key: 'people', name: 'חיילים', choices: STEPS, steps: [0, 1, 2] },
  { key: 'joins', name: 'הצטרפות', choices: STEPS, steps: [0, 1, 3] },
  { key: 'setup', name: 'הגדרות היחידה', choices: STEPS, steps: [0, 1, 2] },
  { key: 'access', name: 'הרשאות', choices: STEPS, steps: [0, 1, 2] },
] as const
type Able = readonly number[]
interface Template {
  readonly id: string
  readonly name: string
  readonly able: Able
}
const DEFAULT = 'חייל'
const ADMIN = 'מנהל'
const START: readonly Template[] = [
  { id: DEFAULT, name: DEFAULT, able: [0, 2, 1, 0, 0, 0] },
  { id: 'מ״כ', name: 'מ״כ', able: [2, 1, 1, 0, 0, 0] },
  { id: 'מ״מ', name: 'מ״מ', able: [2, 3, 2, 3, 0, 0] },
  { id: 'מ״פ', name: 'מ״פ', able: [3, 3, 2, 3, 2, 0] },
  { id: ADMIN, name: ADMIN, able: [3, 3, 2, 3, 2, 2] },
]
interface Dated {
  readonly who: string
  readonly template: string
  readonly until: CalendarDate
}
interface World {
  readonly templates: readonly Template[]
  readonly fixed: Readonly<Record<string, string>>
  readonly dated: readonly Dated[]
  /** Assignments that were switched off: 'who template'. */
  readonly off: readonly string[]
}
const day = (text: string) => text as CalendarDate
const WORLD: World = {
  templates: START,
  fixed: Object.fromEntries(
    PEOPLE.flatMap(({ id, rank }) => (rank === 'מ״פ' || rank === 'סמ״פ' ? [[id, 'מ״פ']] : rank === 'מ״מ' ? [[id, 'מ״מ']] : rank === 'סמל' || rank === 'מ״כ' ? [[id, 'מ״כ']] : [])).concat([['אורן ברק', ADMIN]]),
  ),
  dated: [{ who: 'עידן רז', template: 'מ״פ', until: day('2026-11-14') }, { who: 'אורי ביטון', template: 'מ״כ', until: day('2026-11-21') }],
  off: ['טל זמיר מ״כ'],
}

const fixedOf = (world: World, id: string) => world.fixed[id] ?? DEFAULT
const holders = (world: World, template: string) => PEOPLE.filter(({ id }) => fixedOf(world, id) === template)
const counted = (count: number) => (count === 1 ? 'חייל אחד' : `${String(count)} חיילים`)
const namesText = (ids: readonly string[]) => (ids.length === 0 ? null : ids.length <= 2 ? ids.join(', ') : `${ids[0] ?? ''} ועוד ${String(ids.length - 1)}`)

/** The head of an inner page, as `PageTop` draws it, with a name that is data. */
function Top({ title, onBack, tools = null, detail = null }: { readonly detail?: string | null; readonly title: string; readonly onBack: () => void; readonly tools?: ReactNode }) {
  return (
    <header className="-ms-md flex min-h-touch items-center gap-2xs">
      <GlassCircle quiet labelKey="shell.back" onPress={onBack}>
        <ArrowRight aria-hidden size={SHELL.cornerIconPx} />
      </GlassCircle>
      <PageHeading className="min-w-none truncate text-title font-bold tracking-tight">{title}</PageHeading>
      {detail === null ? null : <span className="me-auto ps-sm pt-xs text-small text-text-muted">{detail}</span>}
      {tools}
    </header>
  )
}

/** The capsule at the foot, as the calendar's own: what it adds, and a plus. */
function GiveCapsule({ words, onPress }: { readonly words: string; readonly onPress: () => void }) {
  return (
    <AriaButton
      data-sketch="give"
      onPress={onPress}
      style={{ width: '72%' }}
      className={`glass-bar pointer-events-auto flex h-action cursor-pointer items-center justify-between gap-md rounded-full ps-xl pe-md text-start text-body text-text-muted ${FOCUS}`}
    >
      <span className="min-w-none truncate">{words}</span>
      <Plus aria-hidden size={24} strokeWidth={SHELL.tabStroke.action} className="shrink-0 text-action-solid" />
    </AriaButton>
  )
}

/** A row that opens in its place, as everywhere in the app. */
function Opening({ head, open, onToggle, children }: { readonly head: ReactNode; readonly open: boolean; readonly onToggle: () => void; readonly children: ReactNode }) {
  const { shown, folding } = useUnfolded(open)
  return (
    <li className="border-b border-divider last:border-b-0">
      <AriaButton aria-expanded={open} onPress={onToggle} className={`flex min-h-tab w-full min-w-none cursor-pointer items-center gap-md rounded-control px-sm text-start ${FOCUS}`}>
        {head}
        <ChevronDown aria-hidden size={20} strokeWidth={2.2} className={`shrink-0 text-text-faint transition-transform duration-drawer ease-standard ${open ? 'rotate-180' : ''}`} />
      </AriaButton>
      {shown ? (
        <div data-unfold className="unfold" inert={folding} {...(folding ? { 'data-folding': '' } : {})}>
          <div>{children}</div>
        </div>
      ) : null}
    </li>
  )
}

const TITLE =
  'flex cursor-pointer items-center gap-xs -mx-sm rounded-control px-sm py-xs text-title font-bold tracking-tight text-text-faint outline-focus outline-offset-2 data-focus-visible:outline-2 data-selected:text-text'

/** What one assignment is: its template, until when, whether it counts, what it includes, and what may be done with it. */
function Held({ template, until, on, onToggle, onChange, onDrop }: { readonly template: Template; readonly until: CalendarDate | null; readonly on: boolean; readonly onToggle: ((on: boolean) => void) | null; readonly onChange: () => void; readonly onDrop: (() => void) | null }) {
  return (
    <div className="flex flex-col border-b border-divider pb-lg last:border-b-0">
      <div className="flex min-h-touch items-center justify-between gap-md px-sm">
        <span className="flex min-w-none items-baseline gap-sm">
          <span className="truncate text-body font-bold">{template.name}</span>
          {until === null ? null : <span className="shrink-0 text-small text-text-muted tabular-nums">עד {dayText(until)}</span>}
        </span>
        {onToggle === null ? (
          <span className="shrink-0 text-small text-text-muted">ברירת מחדל</span>
        ) : (
          <Switch isSelected={on} onChange={onToggle} className="group flex min-h-touch shrink-0 cursor-pointer items-center gap-sm text-control font-semibold text-text outline-none">
            <span className={on ? '' : 'text-text-muted'}>{on ? 'פעיל' : 'לא פעיל'}</span>
            <SwitchTrack />
          </Switch>
        )}
      </div>
      <dl className={`flex flex-col pb-md ${on ? '' : 'text-text-faint'}`}>
        {ASKS.map((ask, index) => {
          const level = template.able[index] ?? 0
          return level === 0 && ask.key !== 'who' ? null : (
            <div key={ask.key} className="flex items-baseline justify-between gap-md px-sm py-2xs">
              <dt className={`text-body ${on ? 'text-text-muted' : ''}`}>{ask.name}</dt>
              <dd className="text-body font-semibold">{ask.choices[level]}</dd>
            </div>
          )
        })}
      </dl>
      <div className={`grid gap-sm px-sm ${onDrop === null ? '' : 'grid-cols-2'}`}>
        <Button variant="tile" onPress={onChange}>
          שינוי
        </Button>
        {onDrop === null ? null : (
          <Button variant="tile" onPress={onDrop}>
            ביטול שיוך
          </Button>
        )}
      </div>
    </div>
  )
}

interface Acts {
  readonly change: (draft: Draft) => void
  readonly toggle: (key: string, on: boolean) => void
  readonly dropFixed: (who: string) => void
  readonly dropDated: (row: Dated) => void
}

/** One list: whoever holds more than the default, each once, and a small date beside who holds something until then. */
function PeopleList({ world, query, only, open, onOpen, acts }: { readonly world: World; readonly query: string; readonly only: string | null; readonly open: string | null; readonly onOpen: (id: string | null) => void; readonly acts: Acts }) {
  const people = PEOPLE.filter(({ id, name }) => {
    const held = [fixedOf(world, id), ...world.dated.filter((row) => row.who === id).map((row) => row.template)]
    if (only !== null) return held.includes(only)
    return query === '' ? held.some((one) => one !== DEFAULT) : name.includes(query)
  })
  return (
    <ul className="flex flex-col">
      {people.map(({ id, name }) => {
        const fixed = fixedOf(world, id)
        const dated = world.dated.filter((row) => row.who === id)
        const isOn = (template: string) => !world.off.includes(`${id} ${template}`)
        const shown = [...(fixed === DEFAULT && dated.length > 0 ? [] : [fixed]), ...dated.map((row) => row.template)]
        const quiet = shown.every((one) => !isOn(one))
        const until = dated.find((row) => isOn(row.template))?.until ?? null
        const opened = open === id
        return (
          <Opening
            key={id}
            open={opened}
            onToggle={() => { onOpen(opened ? null : id) }}
            head={
              <span className="flex min-h-action min-w-none flex-1 items-center justify-between gap-md">
                <span className="flex min-w-none items-baseline gap-sm">
                  <span className={`truncate text-heading ${opened ? 'font-bold' : ''} ${quiet ? 'text-text-muted' : ''}`}>{name}</span>
                  {opened ? null : <span className={`shrink-0 text-small ${quiet ? 'text-text-faint' : 'text-text-muted'}`}>{shown.join(' + ')}</span>}
                </span>
                {opened || (until === null && !quiet) ? null : <span className="shrink-0 text-small text-text-muted tabular-nums">{quiet ? 'לא פעיל' : until === null ? null : `עד ${dayText(until)}`}</span>}
              </span>
            }
          >
            <div className="flex flex-col gap-sm pb-sm">
              {fixed === DEFAULT && dated.length > 0 ? null : (
                <Held
                  template={world.templates.find((one) => one.id === fixed) ?? START[0]!}
                  until={null}
                  on={isOn(fixed)}
                  onToggle={fixed === DEFAULT ? null : (on) => { acts.toggle(`${id} ${fixed}`, on) }}
                  onChange={() => { acts.change({ who: [id], template: fixed, dated: false, until: null }) }}
                  onDrop={fixed === DEFAULT ? null : () => { acts.dropFixed(id) }}
                />
              )}
              {dated.map((row) => (
                <Held
                  key={row.template}
                  template={world.templates.find((one) => one.id === row.template) ?? START[0]!}
                  until={row.until}
                  on={isOn(row.template)}
                  onToggle={(on) => { acts.toggle(`${id} ${row.template}`, on) }}
                  onChange={() => { acts.change({ who: [id], template: row.template, dated: true, until: row.until }) }}
                  onDrop={() => { acts.dropDated(row) }}
                />
              ))}
            </div>
          </Opening>
        )
      })}
    </ul>
  )
}

type Rows = CSSProperties & Record<'--rows', number>

/** The app's list of choosing people, with one line added: the ranks. What is not in sight is not pressed with everyone. */
function Picker({ chosen, onChange, onDone }: { readonly chosen: readonly string[]; readonly onChange: (ids: readonly string[]) => void; readonly onDone: () => void }) {
  const [query, setQuery] = useState('')
  const [rank, setRank] = useState<Rank | null>(null)
  const found = PEOPLE.filter((one) => (rank === null || one.rank === rank) && one.name.includes(query))
  const all = found.length > 0 && found.every(({ id }) => chosen.includes(id))
  const rows: Rows = { '--rows': 8 }
  return (
    <div className="flex min-h-none flex-col gap-sm">
      <div className="flex min-h-touch items-center justify-between ps-md">
        <Heading slot="title" level={2} className="text-body font-bold">
          {chosen.length === 0 ? 'עבור מי?' : counted(chosen.length)}
        </Heading>
        <AriaButton
          data-sketch="all"
          onPress={() => {
            const ids = found.map(({ id }) => id)
            onChange(all ? chosen.filter((id) => !ids.includes(id)) : [...chosen, ...ids.filter((id) => !chosen.includes(id))])
          }}
          className={`inline-flex min-h-touch cursor-pointer items-center rounded-full px-md text-body font-bold text-action-solid ${FOCUS}`}
        >
          {all ? 'ניקוי' : 'כולם'}
        </AriaButton>
      </div>
      <ToggleButtonGroup
        aria-label="תפקיד"
        selectionMode="single"
        selectedKeys={rank === null ? [] : [rank]}
        onSelectionChange={(keys) => {
          setRank(RANKS.find((one) => keys.has(one)) ?? null)
        }}
        className="no-bar -mx-md flex gap-xs overflow-x-auto px-md"
      >
        {RANKS.map((one) => (
          <ToggleButton key={one} id={one} className={CAPSULE}>
            {one}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
      <CheckboxGroup aria-label="למי?" value={[...chosen]} onChange={(ids) => { onChange([...chosen.filter((id) => ids.includes(id)), ...ids.filter((id) => !chosen.includes(id))]) }} className="pick-list flex flex-col overflow-y-auto overscroll-contain px-md" style={rows}>
        {found.map(({ id, name, rank: held }) => (
          <Checkbox key={id} value={id} className="group flex min-h-pick shrink-0 cursor-pointer items-center gap-md border-b border-divider text-heading text-text outline-focus -outline-offset-2 last:border-none data-focus-visible:outline-2 data-selected:font-bold">
            <span aria-hidden className="flex size-tick shrink-0 items-center justify-center rounded-full border border-line text-on-action group-data-selected:border-action-solid group-data-selected:bg-action-solid">
              <Check size={15} strokeWidth={3} className="invisible group-data-selected:visible" />
            </span>
            <span className="flex min-w-none items-baseline gap-sm">
              <span className="min-w-none truncate">{name}</span>
              <span className="shrink-0 text-small font-normal text-text-muted">{held}</span>
            </span>
          </Checkbox>
        ))}
      </CheckboxGroup>
      <div className="flex items-center gap-sm">
        <SearchField aria-label="חיפוש חייל" value={query} onChange={setQuery} className="flex h-touch min-w-none flex-1 items-center gap-sm rounded-full bg-inner px-lg outline-focus has-data-focus-visible:outline-2">
          <Search aria-hidden size={20} className="shrink-0 text-text-muted" />
          <Input placeholder="חיפוש חייל" className="h-full w-full min-w-none flex-1 bg-transparent text-input text-text outline-none placeholder:text-text-muted" />
        </SearchField>
        <AriaButton aria-label="נבחרו" data-sketch="picked" onPress={onDone} className={`inline-flex size-touch shrink-0 cursor-pointer items-center justify-center rounded-full bg-action-solid text-on-action ${FOCUS}`}>
          <Check aria-hidden size={20} strokeWidth={2.6} />
        </AriaButton>
      </div>
    </div>
  )
}

interface Draft {
  readonly who: readonly string[]
  readonly template: string | null
  readonly dated: boolean
  readonly until: CalendarDate | null
}

/** Giving, as a request is written: whom, what, until when, and one round button. */
function GiveSheet({ world, start, onClose, onGive }: { readonly world: World; readonly start: Draft; readonly onClose: () => void; readonly onGive: (draft: Draft) => void }) {
  const [draft, setDraft] = useState(start)
  const [picking, setPicking] = useState(start.who.length === 0)
  const [month, setMonth] = useState(false)
  const today = useToday() ?? day('2026-11-11')
  const span = useMemo(() => monthSpan(today, 0), [today])
  const weeks = useMemo(() => weeksOf(daysFrom(span.first, span.days).map((date) => ({ date }))), [span])
  const { who, template, dated, until } = draft
  const chosen = world.templates.find(({ id }) => id === template) ?? null
  const before = [...new Set(who.map((id) => fixedOf(world, id)))].filter((id) => id !== template)
  const ready = who.length > 0 && chosen !== null && (!dated || until !== null) && (dated || before.length > 0)
  // Whoever loses what they hold is named, where not everyone pressed is the same.
  const moved = who.filter((id) => fixedOf(world, id) !== template)
  const one = before.length === 1
  return (
    <FormSheet label="הרשאה" onClose={picking ? () => { setPicking(false) } : onClose}>
      {picking ? (
        <Picker chosen={who} onChange={(next) => { setDraft({ ...draft, who: next }) }} onDone={() => { setPicking(false) }} />
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            if (ready) onGive(draft)
          }}
          className="flex flex-col gap-md"
        >
          <WhomLine ask="עבור מי?" before="עבור" names={namesText(who)} onPress={() => { setPicking(true) }} />
          <RadioGroup aria-label="הרשאה" value={template} onChange={(id) => { setDraft({ ...draft, template: id }) }} orientation="horizontal" className="no-bar -mx-md flex gap-xs overflow-x-auto px-md">
            {world.templates.filter(({ id }) => !(dated && id === DEFAULT)).map(({ id, name }) => (
              <Radio key={id} value={id} className={CAPSULE}>
                {name}
              </Radio>
            ))}
          </RadioGroup>
          {chosen === null || before.length === 0 ? null : (
            <p role="status" className="flex min-w-none items-baseline gap-xs px-md text-body text-text-muted">
              {dated ? 'נוסף על' : 'במקום'}
              <span className="shrink-0 font-bold text-text">{before.join(', ')}</span>
              {one && moved.length < who.length ? <span className="min-w-none truncate">· {namesText(moved)}</span> : null}
            </p>
          )}
          {month ? (
            <Month
              month={span.first}
              weeks={weeks}
              today={today}
              previousKey="today.previousMonth"
              nextKey="today.nextMonth"
              onPrevious={null}
              onNext={() => undefined}
              select={{
                covers: (date) => date === until,
                allows: (date) => date >= today,
                onDay: (date) => {
                  setDraft({ ...draft, until: date })
                  setMonth(false)
                },
                ranges: until === null ? [] : [{ start: today, end: until }],
              }}
            />
          ) : null}
          <div className="flex min-h-touch items-center justify-between gap-sm">
            <Segmented<'fixed' | 'dated'>
              labelKey="request.rhythm"
              options={[
                { id: 'fixed', label: { text: 'קבוע' } },
                { id: 'dated', label: { text: 'זמני' } },
              ] as never}
              value={dated ? 'dated' : 'fixed'}
              onChange={(id) => {
                setDraft({ ...draft, dated: id === 'dated' })
                setMonth(id === 'dated' && until === null)
              }}
            />
            {dated ? (
              <AriaButton data-sketch="until" onPress={() => { setMonth(!month) }} className={`inline-flex h-touch min-w-none flex-1 cursor-pointer items-center gap-snug rounded-full px-xs text-input font-bold tabular-nums ${FOCUS} ${month ? 'text-action-solid' : ''}`}>
                <CalendarDays aria-hidden size={20} className="shrink-0" />
                <span className="truncate">{until === null ? 'עד…' : `עד ${dayText(until)}`}</span>
              </AriaButton>
            ) : null}
            <RoundSend label="לתת" isDisabled={!ready}>
              <Check aria-hidden size={20} strokeWidth={2.6} />
            </RoundSend>
          </div>
        </form>
      )}
    </FormSheet>
  )
}

/** A new template is a name on top of one that exists. */
function NewSheet({ world, onClose, onMake }: { readonly world: World; readonly onClose: () => void; readonly onMake: (name: string, like: string) => void }) {
  const [like, setLike] = useState('מ״כ')
  const [name, setName] = useState('')
  return (
    <FormSheet label="תבנית חדשה" onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          if (name.trim() !== '') onMake(name.trim(), like)
        }}
        className="flex flex-col gap-md"
      >
        <p className="px-md text-body font-semibold text-text-muted">על בסיס</p>
        <RadioGroup aria-label="על בסיס" value={like} onChange={setLike} orientation="horizontal" className="no-bar -mx-md flex gap-xs overflow-x-auto px-md">
          {world.templates.map(({ id, name: words }) => (
            <Radio key={id} value={id} className={CAPSULE}>
              {words}
            </Radio>
          ))}
        </RadioGroup>
        <div className="flex items-center gap-sm">
          <TextField aria-label="שם" value={name} onChange={setName} autoFocus className="min-w-none flex-1">
            <Input placeholder="שם התבנית" autoComplete="off" className="h-tab w-full min-w-none rounded-full bg-inner px-lg text-input text-text outline-focus placeholder:text-text-muted data-focused:outline-2" />
          </TextField>
          <RoundSend label="המשך" isDisabled={name.trim() === ''}>
            <Check aria-hidden size={20} strokeWidth={2.6} />
          </RoundSend>
        </div>
      </form>
    </FormSheet>
  )
}

function TemplatePage({ world, template, onBack, onSave, onPeople }: {
  readonly world: World
  readonly template: Template
  readonly onBack: () => void
  readonly onSave: (able: Able) => void
  readonly onPeople: () => void
}) {
  const [able, setAble] = useState(template.able)
  const [open, setOpen] = useState<string | null>(null)
  const changed = able.some((level, index) => level !== template.able[index])
  const count = holders(world, template.id).length + world.dated.filter((row) => row.template === template.id).length
  const byDefault = template.id === DEFAULT
  return (
    <PageFrame
      tray={
        changed ? (
          <div data-sketch="save" className="glass-bar pointer-events-auto flex h-action w-full items-center gap-xs rounded-full ps-xl pe-snug text-body">
            <span className="min-w-none flex-1 truncate font-semibold">שמירה · {counted(count)}</span>
            <AriaButton aria-label="ביטול" onPress={() => { setAble(template.able) }} className={`inline-flex size-touch shrink-0 cursor-pointer items-center justify-center rounded-full text-text-muted ${FOCUS}`}>
              <X aria-hidden size={20} />
            </AriaButton>
            <AriaButton aria-label="שמירה" onPress={() => { onSave(able) }} className={`inline-flex size-touch shrink-0 cursor-pointer items-center justify-center rounded-full bg-action-solid text-on-action ${FOCUS}`}>
              <Check aria-hidden size={20} strokeWidth={2.6} />
            </AriaButton>
          </div>
        ) : null
      }
    >
      <Top
        title={template.name}
        detail={byDefault ? 'ברירת מחדל' : ''}
        onBack={onBack}
        tools={
          <OptionsMenu
            labelKey="common.actions"
            icon={<Ellipsis aria-hidden size={22} />}
            rows={[]}
            footer={[
              { key: 'name', label: 'שינוי שם', icon: <Pencil aria-hidden size={18} className="shrink-0 text-text-muted" />, onPress: () => undefined },
              { key: 'copy', label: 'שכפול', icon: <Copy aria-hidden size={18} className="shrink-0 text-text-muted" />, onPress: () => undefined },
              ...(byDefault || template.id === ADMIN ? [] : [{ key: 'drop', label: 'מחיקה', icon: <Trash2 aria-hidden size={18} className="shrink-0 text-text-muted" />, onPress: () => undefined }]),
            ]}
          />
        }
      />
      <ul className="flex flex-col">
        {ASKS.map((ask, index) => {
          const level = able[index] ?? 0
          const opened = open === ask.key
          const quiet = level === 0 && ask.key !== 'who'
          return (
            <Opening
              key={ask.key}
              open={opened}
              onToggle={() => { setOpen(opened ? null : ask.key) }}
              head={
                <span className="flex min-w-none flex-1 items-center justify-between gap-md">
                  <span className={`shrink-0 text-heading ${opened ? 'font-bold' : ''}`}>{ask.name}</span>
                  {opened ? null : <span className={`min-w-none truncate text-body ${quiet ? 'text-text-faint' : 'font-semibold'} ${level === template.able[index] ? '' : 'text-action-solid'}`}>{ask.choices[level]}</span>}
                </span>
              }
            >
              <div className="px-sm pt-xs pb-lg">
                <Segmented<string>
                  labelKey="roles.permissions"
                  wide
                  options={ask.steps.map((step) => ({ id: String(step), label: { text: ask.choices[step] } })) as never}
                  value={String(level)}
                  onChange={(value) => { setAble(able.map((one, at) => (at === index ? Number(value) : one))) }}
                />
              </div>
            </Opening>
          )
        })}
      </ul>
      <AriaButton data-sketch="people" onPress={onPeople} className={`flex min-h-touch cursor-pointer items-center justify-between gap-md rounded-control px-sm text-body text-text-muted tabular-nums ${FOCUS}`}>
        {counted(count)}
        <ChevronLeft aria-hidden size={18} className="shrink-0 text-text-faint" />
      </AriaButton>
    </PageFrame>
  )
}

export function AccessSketch({ onClose }: { readonly onClose: () => void }) {
  const notices = useNotices()
  const [world, setWorld] = useState(WORLD)
  const [tab, setTab] = useState<'people' | 'templates'>('people')
  const [at, setAt] = useState<string | null>(null)
  const [giving, setGiving] = useState<Draft | null>(null)
  const [making, setMaking] = useState(false)
  const [open, setOpen] = useState<string | null>(null)
  const [only, setOnly] = useState<string | null>(null)
  const [query, setQuery] = useState<string | null>(null)
  const template = world.templates.find(({ id }) => id === at) ?? null
  // The card of a person leads here with that person in hand.
  useEffect(() => {
    const who = sessionStorage.getItem('sketch-who')
    if (who === null) return
    sessionStorage.removeItem('sketch-who')
    setGiving({ who: [who], template: fixedOf(WORLD, who), dated: false, until: null })
  }, [])
  const acts: Acts = {
    change: setGiving,
    toggle: (key, on) => { setWorld({ ...world, off: on ? world.off.filter((one) => one !== key) : [...world.off, key] }) },
    dropFixed: (who) => { setWorld({ ...world, fixed: { ...world.fixed, [who]: DEFAULT } }) },
    dropDated: (row) => { setWorld({ ...world, dated: world.dated.filter((one) => one !== row) }) },
  }
  const sheets = (
    <>
      {giving === null ? null : (
        <GiveSheet
          world={world}
          start={giving}
          onClose={() => { setGiving(null) }}
          onGive={({ who, template: given, dated, until }) => {
            if (given === null) return
            setWorld(
              dated && until !== null
                ? { ...world, dated: [...world.dated.filter((row) => !(who.includes(row.who) && row.template === given)), ...who.map((id) => ({ who: id, template: given, until }))] }
                : { ...world, fixed: { ...world.fixed, ...Object.fromEntries(who.map((id) => [id, given])) } },
            )
            setGiving(null)
            notices.say('ההרשאה נשמרה')
          }}
        />
      )}
      {making ? (
        <NewSheet
          world={world}
          onClose={() => { setMaking(false) }}
          onMake={(name, like) => {
            const able = world.templates.find(({ id }) => id === like)?.able ?? []
            setWorld({ ...world, templates: [...world.templates.slice(0, -1), { id: name, name, able }, ...world.templates.slice(-1)] })
            setMaking(false)
            setAt(name)
          }}
        />
      ) : null}
    </>
  )
  if (template !== null) {
    return (
      <TemplatePage
        key={template.id + template.able.join()}
        world={world}
        template={template}
        onBack={() => { setAt(null) }}
        onSave={(able) => { setWorld({ ...world, templates: world.templates.map((one) => (one.id === template.id ? { ...one, able } : one)) }) }}
        onPeople={() => { setOnly(template.id); setQuery(null); setOpen(null); setTab('people'); setAt(null) }}
      />
    )
  }
  const filter = [
    {
      key: 'template',
      labelKey: 'workspace.groupKeys.rank' as const,
      value: only ?? 'הכול',
      changed: only !== null,
      chips: only === null ? [] : [{ key: only, text: only, reset: () => { setOnly(null) } }],
      choices: { selected: only ?? '', options: [{ key: '', label: 'הכול' }, ...world.templates.map(({ id, name }) => ({ key: id, label: name }))], onChange: (key: string) => { setOnly(key === '' ? null : key) } },
    },
  ]
  return (
    <>
      <PageFrame
        tray={
          tab === 'people' ? (
            <GiveCapsule words="הרשאה חדשה" onPress={() => { setGiving({ who: [], template: null, dated: false, until: null }) }} />
          ) : (
            <GiveCapsule words="תבנית חדשה" onPress={() => { setMaking(true) }} />
          )
        }
      >
        <Tabs selectedKey={tab} onSelectionChange={(key) => { setTab(key === 'templates' ? 'templates' : 'people') }} className="contents">
          <header className="-ms-md flex min-h-touch items-center gap-2xs">
            <GlassCircle quiet labelKey="shell.back" onPress={onClose}>
              <ArrowRight aria-hidden size={SHELL.cornerIconPx} />
            </GlassCircle>
            <PageHeading className="sr-only">הרשאות</PageHeading>
            <TabList aria-label="הרשאות" className="flex min-w-none flex-1 items-center gap-lg px-sm">
              <Tab id="people" className={TITLE}>הרשאות</Tab>
              <Tab id="templates" className={TITLE}>תבניות</Tab>
            </TabList>
            {tab === 'people' ? (
              <GlassCapsule>
                <CapsuleButton labelKey="manage.people.search" pressed={query !== null} onPress={() => { setQuery(query === null ? '' : null) }}>
                  <Search aria-hidden size={20} />
                </CapsuleButton>
                <OptionsMenu labelKey="manage.people.options" icon={<SlidersHorizontal aria-hidden size={20} />} rows={filter as never} footer={[]} />
              </GlassCapsule>
            ) : null}
          </header>
          <TabPanel key={tab} id={tab} className="flex flex-col gap-md outline-none">
            {tab === 'people' ? (
              <>
                <ChosenRow rows={filter as never} onClear={() => { setOnly(null) }} className="px-xs" />
                {query === null ? null : (
                  <SearchField aria-label="חיפוש חייל" autoFocus value={query} onChange={setQuery} className="flex h-touch min-w-none items-center gap-sm rounded-full bg-inner px-lg outline-focus has-data-focus-visible:outline-2">
                    <Search aria-hidden size={20} className="shrink-0 text-text-muted" />
                    <Input placeholder="חיפוש חייל" className="h-full w-full min-w-none flex-1 bg-transparent text-input text-text outline-none placeholder:text-text-muted" />
                  </SearchField>
                )}
                <PeopleList world={world} query={query ?? ''} only={only} open={open} onOpen={setOpen} acts={acts} />
              </>
            ) : (
              <ul className="flex flex-col">
                {world.templates.map((one) => (
                  <li key={one.id} className="border-b border-divider last:border-b-0">
                    <AriaButton onPress={() => { setAt(one.id) }} className={`flex min-h-action w-full min-w-none cursor-pointer items-center gap-md rounded-control px-sm py-sm text-start ${FOCUS}`}>
                      <span className="flex min-w-none flex-1 items-baseline gap-sm">
                        <span className="truncate text-heading">{one.name}</span>
                        {one.id === DEFAULT ? <span className="shrink-0 text-small text-text-muted">ברירת מחדל</span> : null}
                      </span>
                      <span className="shrink-0 text-body text-text-muted tabular-nums">{holders(world, one.id).length + world.dated.filter((row) => row.template === one.id).length}</span>
                      <ChevronLeft aria-hidden size={18} className="shrink-0 text-text-faint" />
                    </AriaButton>
                  </li>
                ))}
              </ul>
            )}
          </TabPanel>
        </Tabs>
      </PageFrame>
      {sheets}
    </>
  )
}
