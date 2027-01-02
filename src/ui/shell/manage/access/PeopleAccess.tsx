import { ACCESS_AREAS, type AccessGrant, type RoleId } from '@contracts'
import { t } from '@i18n'
import { fullName, holdsMore, isOn, matchesName, reachOf, saidOf, untilOf, useGivers, useGiving, useUnitLevels, type AccessTemplate, type AccessView, type GiveDraft, type PersonAccess } from '@logic'
import { useState } from 'react'
import { Switch } from 'react-aria-components'
import { SmallDialog } from '../../../patterns/Dialogs'
import { Button } from '../../../primitives/Button'
import { SwitchTrack } from '../../../primitives/SwitchField'
import { useNotices } from '../../notices'
import { OpeningRow } from './OpeningRow'
import { AREA_KEYS, STEP_KEYS, reachText, untilText } from './words'

// The people and what each holds (D-612): one list, whoever was given something, and a small date beside who holds something until
// a day. A row opens in its place to what it includes, its switch, and what may be done with it.

type Held = PersonAccess['held'][number]

const PLUS = ' + '
const SEPARATOR = ' · '
const NO_LEVELS: readonly never[] = []

function Includes({ held, template, view, on }: { readonly held: Held; readonly template: AccessTemplate; readonly view: AccessView; readonly on: boolean }) {
  const levels = useUnitLevels()
  // What comes by rank covers what the rank says, and not what the template does.
  const ranked = held.source === 'rank' && template.role.reach !== 'self'
  const reach = ranked ? null : reachOf(template.role, view.reaches, levels.status === 'ready' ? levels.value : NO_LEVELS)
  const rows = [
    { key: 'reach', name: t('access.reach.title'), value: reachText(reach) },
    ...ACCESS_AREAS.filter((area) => template.levels[area] !== 'none').map((area) => ({ key: area, name: t(AREA_KEYS[area]), value: t(STEP_KEYS[template.levels[area]]) })),
  ]
  return (
    <dl className={`flex flex-col pb-md ${on ? '' : 'text-text-faint'}`}>
      {rows.map(({ key, name, value }) => (
        <div key={key} className="flex items-baseline justify-between gap-md px-sm py-2xs text-body">
          <dt className={on ? 'text-text-muted' : ''}>{name}</dt>
          <dd className="min-w-none truncate font-semibold">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

interface PartProps {
  readonly person: PersonAccess
  readonly held: Held
  readonly template: AccessTemplate
  readonly view: AccessView
  readonly onChange: (draft: GiveDraft) => void
}

/** One thing a person holds: until when, whether it counts, what it includes, and what may be done with it. */
function HeldPart({ person, held, template, view, onChange }: PartProps) {
  const notices = useNotices()
  const { giveTo, takeFrom } = useGivers()
  const { setActive, end } = useGiving()
  const [ending, setEnding] = useState(false)
  const { soldier } = person
  const { grant } = held
  const on = isOn(held)
  const until = untilOf(held, view.timezone)
  const may = giveTo(soldier.id)
  const mayEnd = grant !== null && takeFrom(grant)
  const turn = (one: AccessGrant, active: boolean) => {
    void setActive.run({ grant: one, active }).then((result) => {
      if (!result.ok) notices.fail(result.error)
    })
  }
  return (
    <div className="flex flex-col border-b border-divider pb-lg last:border-b-0">
      <div className="flex min-h-touch items-center justify-between gap-md px-sm">
        <span className="flex min-w-none items-baseline gap-sm">
          <span className="truncate text-body font-bold">{template.role.name}</span>
          {until === null ? null : <span className="shrink-0 text-small text-text-muted tabular-nums">{untilText(until)}</span>}
        </span>
        {grant === null ? (
          <span className="shrink-0 text-small text-text-muted">{t(held.source === 'rank' ? 'access.byRank' : 'access.default')}</span>
        ) : (
          <Switch
            isSelected={on}
            isDisabled={setActive.isPending || (on ? !mayEnd : !may)}
            onChange={(active) => {
              turn(grant, active)
            }}
            className="group flex min-h-touch shrink-0 cursor-pointer items-center gap-sm text-control font-semibold text-text outline-none data-disabled:cursor-default"
          >
            <span className={on ? '' : 'text-text-muted'}>{t(on ? 'access.on' : 'access.off')}</span>
            <SwitchTrack />
          </Switch>
        )}
      </div>
      <Includes held={held} template={template} view={view} on={on} />
      {may || mayEnd ? (
        <div className="grid auto-cols-fr grid-flow-col gap-sm px-sm">
          {may ? (
            <Button
              variant="tile"
              onPress={() => {
                onChange({ who: [soldier.id], role: held.role_id, dated: until !== null, until, changes: grant })
              }}
            >
              {t('access.change')}
            </Button>
          ) : null}
          {mayEnd ? (
            <Button
              variant="tile"
              onPress={() => {
                setEnding(true)
              }}
            >
              {t('access.end')}
            </Button>
          ) : null}
        </div>
      ) : null}
      {ending && grant !== null ? (
        <SmallDialog
          role="alertdialog"
          tone="danger"
          titleKey="access.endTitle"
          confirmKey="access.end"
          isPending={end.isPending}
          onCancel={() => {
            setEnding(false)
          }}
          onConfirm={() => {
            void end.run(grant).then((result) => {
              setEnding(false)
              if (result.ok) notices.say(t('access.ended'))
              else notices.fail(result.error)
            })
          }}
        >
          <p className="text-body font-semibold">{[fullName(soldier), template.role.name].join(SEPARATOR)}</p>
        </SmallDialog>
      ) : null}
    </div>
  )
}

/** The name, what they hold, and at the end of the line until when, or that it is off. */
function Head({ person, view, open }: { readonly person: PersonAccess; readonly view: AccessView; readonly open: boolean }) {
  const { held, on } = saidOf(person, view.templates)
  const names = held.flatMap((one) => view.templates.find((template) => template.role.id === one.role_id)?.role.name ?? [])
  const quiet = held.length > 0 && !on
  const until = person.held.filter(isOn).map((one) => untilOf(one, view.timezone)).find((day) => day !== null) ?? null
  const mark = quiet ? t('access.off') : until === null ? null : untilText(until)
  return (
    <span className="flex min-w-none flex-1 items-center justify-between gap-md">
      <span className="flex min-w-none items-baseline gap-sm">
        <span className={`max-w-full shrink-0 truncate text-heading ${open ? 'font-bold' : ''} ${quiet ? 'text-text-muted' : ''}`}>{fullName(person.soldier)}</span>
        {open ? null : <span className={`min-w-none truncate text-small ${quiet ? 'text-text-faint' : 'text-text-muted'}`}>{names.join(PLUS)}</span>}
      </span>
      {open || mark === null ? null : <span className="shrink-0 text-small text-text-muted tabular-nums">{mark}</span>}
    </span>
  )
}

export interface PeopleAccessProps {
  readonly view: AccessView
  readonly query: string
  /** Only who holds this template. */
  readonly only: RoleId | null
  readonly onChange: (draft: GiveDraft) => void
}

export function PeopleAccess({ view, query, only, onChange }: PeopleAccessProps) {
  const templateOf = (roleId: RoleId) => view.templates.find((template) => template.role.id === roleId)
  const people = view.people.filter((person) => {
    if (!matchesName(person.soldier, query)) return false
    if (only !== null) return person.held.some((one) => one.role_id === only)
    // The search finds everyone; the list alone shows who was given something.
    return query !== '' || holdsMore(person, view.templates)
  })
  if (people.length === 0) {
    return (
      <p role="status" className="px-sm py-lg text-body text-text-muted">
        {t(query === '' ? 'access.nobody' : 'access.notFound')}
      </p>
    )
  }
  return (
    <ul aria-label={t('access.peopleLabel')} className="flex flex-col">
      {people.map((person) => (
        <OpeningRow key={person.soldier.id} id={person.soldier.id} tall head={(open) => <Head person={person} view={view} open={open} />}>
          <div className="flex flex-col gap-sm pb-sm">
            {person.held.map((held) => {
              const template = templateOf(held.role_id)
              return template === undefined ? null : <HeldPart key={held.grant?.id ?? held.role_id} person={person} held={held} template={template} view={view} onChange={onChange} />
            })}
          </div>
        </OpeningRow>
      ))}
    </ul>
  )
}
