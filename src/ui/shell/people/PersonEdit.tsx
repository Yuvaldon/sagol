import type { CommandRank } from '@contracts'
import { t } from '@i18n'
import { cardTagsSelected, chosenAfter, fullName, useCommandRanks, type CardEditValues, type CardTags } from '@logic'
import { Plus } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { LineField } from '../../kit/LineField'
import { TagChip } from '../../kit/TagChip'
import { rankOptions } from '../../modules/soldiers/rankOptions'
import { fieldError } from '../../patterns/forms'
import { FailureNotice } from '../../patterns/Notices'
import { ChoiceRow } from '../../primitives/ChoiceRow'
import { heldOf } from '../person/heldTags'
import { EditControls, MoreFields, TagList } from '../person/Profile'
import type { ProfileEdit } from '../person/useProfileEdit'
import { Fact } from './Fact'
import { TagsSheet } from './TagsSheet'

// The edit of a person in their own row (D-547): the heading becomes the two fields of the name, the tags get a cross each and a
// plus before them, and one ✓ saves it all. Each field by its permission: what the reader may not change stays words.

const PLUS = 24
const NO_ROWS: readonly CommandRank[] = []

function EditedTags({ edit }: { readonly edit: ProfileEdit }) {
  const [choosing, setChoosing] = useState(false)
  const card = edit.opened?.tags ?? null
  if (card === null) return null
  const selectedOf = (group: CardTags['groups'][number]) => edit.chosen.get(group.category.id) ?? cardTagsSelected(card, group)
  const toggle = (group: CardTags['groups'][number], tagId: Parameters<typeof chosenAfter>[3], on: boolean) => {
    edit.setChosen(chosenAfter(edit.chosen, card, group, tagId, on))
  }
  return (
    <>
      <ul aria-label={t('soldiers.tagsTitle')} className="flex flex-wrap items-center gap-sm">
        <li>
          <AriaButton
            aria-label={t('profile.tagAdd')}
            onPress={() => {
              setChoosing(true)
            }}
            className="press-room inline-flex h-chip w-touch cursor-pointer items-center justify-center rounded-full text-action-solid outline-focus data-focus-visible:outline-2"
          >
            <Plus aria-hidden size={PLUS} strokeWidth={2.4} />
          </AriaButton>
        </li>
        {card.groups.flatMap((group) =>
          heldOf(group, selectedOf(group)).map((tag) => (
            <li key={tag.id} className="min-w-none">
              <TagChip
                tag={tag}
                onRemove={() => {
                  toggle(group, tag.id, false)
                }}
              />
            </li>
          )),
        )}
      </ul>
      {choosing ? (
        <TagsSheet
          name={edit.soldier.first_name}
          groups={card.groups}
          selectedOf={selectedOf}
          onToggle={toggle}
          onClose={() => {
            setChoosing(false)
          }}
        />
      ) : null}
    </>
  )
}

interface TypedProps {
  readonly edit: ProfileEdit
  readonly field: Exclude<keyof CardEditValues, 'command_rank_id'>
  readonly labelKey: 'soldiers.firstName' | 'soldiers.lastName' | 'soldiers.phone' | 'soldiers.personalId'
  readonly inputMode?: 'numeric' | 'tel'
  /** It stands where the name was. */
  readonly title?: boolean
}

function Typed({ edit, field, labelKey, inputMode, title = false }: TypedProps) {
  return (
    <LineField
      title={title}
      labelKey={labelKey}
      name={field}
      {...(inputMode === undefined ? {} : { inputMode, dir: 'ltr' as const })}
      value={edit.values[field]}
      onChange={(value) => {
        edit.set(field, value)
      }}
      error={fieldError([], field, edit.answered)}
    />
  )
}

function Rank({ edit, title }: { readonly edit: ProfileEdit; readonly title: string | null }) {
  const ranks = useCommandRanks()
  if (!edit.editable.profile) return title === null ? null : <Fact labelKey="screens.rank">{title}</Fact>
  return (
    <ChoiceRow
      inside
      labelKey="screens.rank"
      name="command_rank_id"
      value={edit.values.command_rank_id}
      options={rankOptions(ranks.status === 'ready' ? ranks.value : NO_ROWS, edit.soldier.command_rank_id)}
      onChange={(value) => {
        edit.set('command_rank_id', value)
      }}
      error={fieldError([], 'command_rank_id', edit.answered)}
    />
  )
}

export function PersonEdit({ edit, tags, rank, whereabouts }: { readonly edit: ProfileEdit; readonly tags: Parameters<typeof TagList>[0]['tags']; readonly rank: string | null; readonly whereabouts: ReactNode }) {
  const { editable } = edit
  const place = useRef<HTMLElement>(null)
  // The keyboard comes with what took the heading's place, and the row stands at the top of the page as the edit comes and goes.
  useEffect(() => {
    const row = place.current?.closest('li')
    place.current?.focus({ preventScroll: true })
    row?.scrollIntoView({ block: 'start' })
    return () => {
      row?.scrollIntoView({ block: 'start' })
    }
  }, [])
  return (
    <section ref={place} tabIndex={-1} aria-label={fullName(edit.soldier)} className="flex flex-col gap-md outline-none">
      {editable.profile ? (
        <div className="relative z-3 grid grid-cols-2 gap-sm bg-canvas pt-sm">
          <Typed edit={edit} field="first_name" labelKey="soldiers.firstName" title />
          <Typed edit={edit} field="last_name" labelKey="soldiers.lastName" title />
        </div>
      ) : (
        <h2 className="relative z-3 flex min-h-action items-center bg-canvas px-sm text-heading font-bold">{fullName(edit.soldier)}</h2>
      )}
      <div className="sticky top-none z-3 flex min-h-action items-center justify-between gap-sm bg-canvas px-sm">
        {whereabouts}
        <span className="flex flex-1 justify-end">
          <EditControls edit={edit} />
        </span>
      </div>
      <div className="px-sm">{editable.tags ? <EditedTags edit={edit} /> : <TagList tags={tags} />}</div>
      {editable.private ? (
        <>
          <Typed edit={edit} field="phone" labelKey="soldiers.phone" inputMode="tel" />
          <Typed edit={edit} field="personal_id" labelKey="soldiers.personalId" inputMode="numeric" />
        </>
      ) : null}
      <Rank edit={edit} title={rank} />
      <MoreFields edit={edit} known={false} />
      {edit.failure === null ? null : <FailureNotice error={edit.failure} />}
    </section>
  )
}
