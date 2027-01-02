import type { RoleId, SoldierId } from '@contracts'
import { isOn, untilOf, useAccessCentre, useAccessView, useGivers, type AccessView, type GiveDraft, type PersonAccess } from '@logic'
import { Pencil } from 'lucide-react'
import { useState } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { Fact } from '../../people/Fact'
import { GiveSheet } from './GiveSheet'
import { untilText } from './words'

// What a soldier holds, in their card (D-612): the template's name, and under it what was added until a day. A press gives another.

const ICON = 18
const WORD = ' '
const COMMA = ', '

/** A change of what stands for good, or a first one. */
function draftOf(person: PersonAccess): GiveDraft {
  const fixed = person.held.find((one) => one.grant !== null && one.grant.valid_to === null)
  return { who: [person.soldier.id], role: fixed?.role_id ?? null, dated: false, until: null, changes: fixed?.grant ?? null }
}

function Held({ person, view }: { readonly person: PersonAccess; readonly view: AccessView }) {
  const { giveTo } = useGivers()
  const [giving, setGiving] = useState(false)
  const nameOf = (id: RoleId) => view.templates.find((template) => template.role.id === id)?.role.name ?? ''
  const on = person.held.filter(isOn)
  const everyone = view.templates.find((template) => template.isDefault)
  const standing = on.filter((one) => untilOf(one, view.timezone) === null && one.role_id !== everyone?.role.id).map((one) => nameOf(one.role_id))
  // Under what was switched off, and under what is only until a day, is what everyone has.
  const fixed = standing.length > 0 || everyone === undefined ? standing : [everyone.role.name]
  const dated = on.flatMap((one) => {
    const until = untilOf(one, view.timezone)
    return until === null ? [] : [[nameOf(one.role_id), untilText(until)].join(WORD)]
  })
  if (fixed.length + dated.length === 0) return null
  const value = (
    <span className="flex min-w-none flex-col items-end text-end">
      <span className="max-w-full truncate text-body font-bold">{fixed.join(COMMA)}</span>
      {dated.map((line) => (
        <span key={line} className="max-w-full truncate text-small text-text-muted tabular-nums">
          {line}
        </span>
      ))}
    </span>
  )
  return (
    <>
      <Fact labelKey="access.title">
        {giveTo(person.soldier.id) ? (
          <AriaButton
            onPress={() => {
              setGiving(true)
            }}
            className="flex min-h-touch min-w-none cursor-pointer items-center gap-md rounded-control outline-focus data-focus-visible:outline-2"
          >
            {value}
            <Pencil aria-hidden size={ICON} className="shrink-0 text-text-muted" />
          </AriaButton>
        ) : (
          <span className="min-w-none pe-control">{value}</span>
        )}
      </Fact>
      {giving ? (
        <GiveSheet
          view={view}
          start={draftOf(person)}
          onClose={() => {
            setGiving(false)
          }}
        />
      ) : null}
    </>
  )
}

/** Absent for whoever does not see the permissions, and while they are read. */
export function AccessFact({ soldierId }: { readonly soldierId: SoldierId }) {
  const { allowed } = useAccessCentre()
  const view = useAccessView()
  if (!allowed || view.status !== 'ready') return null
  const person = view.value.people.find((one) => one.soldier.id === soldierId)
  return person === undefined ? null : <Held person={person} view={view.value} />
}
