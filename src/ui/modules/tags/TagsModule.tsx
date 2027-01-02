import { NEW_ENTITY, PANEL_IDS, tagLookOf } from '@config'
import type { AppError, Tag, TagCategory } from '@contracts'
import { t } from '@i18n'
import {
  archivedRows,
  inCategory,
  liveCategories,
  newTagValues,
  shownTag,
  tagFormIssues,
  tagFormValues,
  tagIconsOf,
  tagSections,
  tagsOfCategory,
  usePanel,
  useTagCategories,
  useTagCommands,
  useTagPermissions,
  useTags,
  withIcon,
  type ShownTag,
} from '@logic'
import { useForm } from '@tanstack/react-form'
import { Archive, ArrowDown, ArrowUp, Plus } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'
import { useArchiveStep } from '../../patterns/ArchiveStep'
import { Button as AriaButton, Heading } from 'react-aria-components'
import { ActionMenu, type RowAction } from '../../patterns/ActionMenu'
import { ArchivedSection } from '../../patterns/ArchivedSection'
import { CreateInPlace } from '../../patterns/CreateInPlace'
import { EntityForm } from '../../patterns/EntityForm'
import { EmptyNotice, FailureNotice, LoadingNotice } from '../../patterns/Notices'
import { CLEAN_FORM, fieldError, formStateOf, validatorResult } from '../../patterns/forms'
import { Button } from '../../primitives/Button'
import { TextField } from '../../primitives/fields'
import { TagChip } from '../../kit/TagChip'
import { CategorySwitch } from './CategorySwitch'
import { TagCategoryInPlace } from './TagCategoriesModule'
import { TagIconGrid } from './TagIconGrid'

// The tags section of the tags drawer (D-130): tags under their categories, each as it shows everywhere. Up and down in the
// row menu order a tag inside its category. A tag's category is chosen when it is created: the first live one unless
// changed, and with none yet the form makes one in place (D-285). Its color is the category's, and its icon one of the
// category's set, or none (D-546).

const TAG_FIELDS: readonly string[] = ['name', 'category_id', 'icon_key']

function TagForm({
  tag,
  categories,
  tags,
  onReload,
  onDone,
}: {
  readonly tag: Tag | null
  readonly categories: readonly TagCategory[]
  readonly tags: readonly Tag[]
  readonly onReload?: () => void
  /** Made in place (D-285): gets what was saved, or null when left; the panel stays where it is. */
  readonly onDone?: (saved: Tag | null) => void
}) {
  const panel = usePanel()
  const { create, update } = useTagCommands()
  const [opened] = useState(tag)
  const [state, setState] = useState(CLEAN_FORM)
  const backToList = () => {
    if (onDone === undefined) panel.open(PANEL_IDS.tags)
    else onDone(null)
  }
  const live = liveCategories(categories)
  // A new tag is of the first category until another is chosen, and its icons follow (D-546).
  const firstCategory = live[0]?.id ?? null

  const form = useForm({
    defaultValues: opened === null ? newTagValues(firstCategory) : tagFormValues(opened),
    validators: { onSubmit: ({ value }) => validatorResult(tagFormIssues(value)) },
    onSubmit: async ({ value }) => {
      setState(CLEAN_FORM)
      const result =
        opened === null
          ? await create.run({ values: value, all: tags })
          : await update.run({ tag: opened, openedVersion: opened.version, values: value })
      if (result.ok) {
        if (onDone === undefined) backToList()
        else onDone(result.value)
      } else setState(formStateOf(result.error, TAG_FIELDS))
    },
  })

  return (
    <EntityForm
      titleKey={opened === null ? 'tags.newTitle' : 'tags.editTitle'}
      submitKey={opened === null ? 'common.create' : 'common.save'}
      isPending={create.isPending || update.isPending}
      failure={state.failure}
      onReload={onReload}
      onCancel={backToList}
      onSubmit={() => {
        void form.handleSubmit()
      }}
    >
      <form.Field name="name">
        {(field) => (
          <TextField
            labelKey="tags.name"
            name={field.name}
            isRequired
            value={field.state.value}
            onChange={field.handleChange}
            onBlur={field.handleBlur}
            error={fieldError(field.state.meta.errors, field.name, state.answered)}
          />
        )}
      </form.Field>
      {/* A unit's first category is offered with a name in it, and saved before the tag (D-285). */}
      {opened === null && live.length === 0 ? (
        <TagCategoryInPlace
          isMissing
          initialName={t('tags.firstCategoryName')}
          onCreated={(category) => {
            form.setFieldValue('category_id', category.id)
          }}
        />
      ) : null}
      <form.Subscribe selector={(shown) => shown.values}>
        {(values) => (
          <>
            {opened !== null || live.length < 2 ? null : (
              <CategorySwitch
                categories={live}
                value={values.category_id}
                onChange={(category) => {
                  const next = inCategory(values, category)
                  form.setFieldValue('category_id', next.category_id)
                  form.setFieldValue('icon_key', next.icon_key)
                }}
              />
            )}
            <TagIconGrid
              icons={tagIconsOf(categories.find((category) => category.id === values.category_id) ?? null)}
              look={tagLookOf(categories.find((category) => category.id === values.category_id)?.color_key ?? null)}
              value={values.icon_key}
              onPress={(icon) => {
                form.setFieldValue('icon_key', withIcon(values, icon).icon_key)
              }}
            />
          </>
        )}
      </form.Subscribe>
    </EntityForm>
  )
}

function TagEditor(props: { readonly tag: Tag | null; readonly categories: readonly TagCategory[]; readonly tags: readonly Tag[] }) {
  // A new generation opens the latest row, after someone else changed it.
  const [generation, setGeneration] = useState(0)
  return (
    <TagForm
      key={generation}
      {...props}
      onReload={() => {
        setGeneration((current) => current + 1)
      }}
    />
  )
}

function TagRow({
  tag,
  shown,
  canUpdate,
  actions,
}: {
  readonly tag: Tag
  readonly shown: ShownTag
  readonly canUpdate: boolean
  readonly actions: readonly RowAction[]
}) {
  const panel = usePanel()
  const text = <TagChip tag={shown} />
  return (
    <li className="flex items-center gap-2xs border-b border-line bg-surface">
      {canUpdate ? (
        <AriaButton
          onPress={() => {
            panel.open(PANEL_IDS.tags, { entity: tag.id })
          }}
          className="flex min-h-touch min-w-none flex-1 cursor-pointer items-center rounded-control p-xs text-start outline-focus md:min-h-control data-focus-visible:outline-2 data-hovered:bg-inner"
        >
          {text}
        </AriaButton>
      ) : (
        <span className="flex min-h-touch min-w-none flex-1 items-center p-xs md:min-h-control">{text}</span>
      )}
      <ActionMenu labelKey="common.actions" actions={actions} />
    </li>
  )
}

/** One category's tags, a list named by the category's heading. */
function CategorySection({ title, children }: { readonly title: string; readonly children: ReactNode }) {
  const headingId = useId()
  return (
    <section className="flex flex-col">
      <Heading id={headingId} level={3} className="px-xs pb-xs text-label font-semibold text-text-muted">
        {title}
      </Heading>
      <ul aria-labelledby={headingId} className="flex flex-col">
        {children}
      </ul>
    </section>
  )
}

export function TagsModule() {
  const panel = usePanel()
  const tags = useTags()
  const categories = useTagCategories()
  const permissions = useTagPermissions()
  const commands = useTagCommands()
  const [failure, setFailure] = useState<AppError | null>(null)
  const archiving = useArchiveStep<Tag>({
    nameOf: (tag) => tag.name,
    titleKey: 'tags.archiveTitle',
    bodyKey: 'tags.archiveBody',
    archive: commands.archive,
    restore: commands.restore,
    onFailure: setFailure,
  })

  if (tags.status === 'failed') return <FailureNotice error={tags.error} />
  if (categories.status === 'failed') return <FailureNotice error={categories.error} />
  if (tags.status === 'loading' || categories.status === 'loading') return <LoadingNotice />

  const all = tags.value
  const sections = tagSections(categories.value, all)
  const live = sections.flatMap((section) => section.tags)
  // Archived tags come back from a quiet section under the list, for whoever may archive them (D-371).
  const archived = (
    <ArchivedSection
      rows={permissions.archive ? archivedRows(all) : []}
      nameOf={(tag) => tag.name}
      restore={commands.restore}
    />
  )
  const newTag = () => {
    setFailure(null)
    panel.open(PANEL_IDS.tags, { entity: NEW_ENTITY })
  }

  if (panel.entity === NEW_ENTITY) return <TagEditor tag={null} categories={categories.value} tags={all} />
  if (panel.entity !== null) {
    const tag = live.find((candidate) => candidate.id === panel.entity)
    if (tag === undefined) {
      return (
        <div className="flex flex-col items-center gap-md py-xl text-center">
          <p className="text-name text-text-muted">{t('tags.notFound')}</p>
          <Button
            onPress={() => {
              panel.open(PANEL_IDS.tags)
            }}
          >
            {t('common.backToList')}
          </Button>
        </div>
      )
    }
    return <TagEditor key={tag.id} tag={tag} categories={categories.value} tags={all} />
  }

  if (live.length === 0) {
    return (
      <div className="flex flex-col gap-md">
        <EmptyNotice titleKey="tags.emptyTitle" bodyKey={permissions.create ? undefined : 'tags.emptyReadOnly'}>
          {permissions.create ? (
            <Button variant="primary" onPress={newTag}>
              <Plus aria-hidden size={14} />
              {t('tags.new')}
            </Button>
          ) : null}
        </EmptyNotice>
        {archived}
      </div>
    )
  }

  const step = (tag: Tag, direction: -1 | 1) => {
    setFailure(null)
    void commands.step.run({ tag, direction, all }).then((result) => {
      if (!result.ok) setFailure(result.error)
    })
  }

  const actionsOf = (tag: Tag): RowAction[] => {
    const siblings = tagsOfCategory(all, tag.category_id)
    const index = siblings.findIndex((row) => row.id === tag.id)
    return [
      ...(permissions.update && index > 0
        ? [{ id: 'up', labelKey: 'common.stepUp' as const, icon: <ArrowUp aria-hidden size={14} />, onAction: () => { step(tag, -1) } }]
        : []),
      ...(permissions.update && index >= 0 && index < siblings.length - 1
        ? [{ id: 'down', labelKey: 'common.stepDown' as const, icon: <ArrowDown aria-hidden size={14} />, onAction: () => { step(tag, 1) } }]
        : []),
      ...(permissions.archive
        ? [
            {
              id: 'archive',
              labelKey: 'common.archive' as const,
              icon: <Archive aria-hidden size={14} />,
              tone: 'danger' as const,
              onAction: () => {
                setFailure(null)
                archiving.ask(tag)
              },
            },
          ]
        : []),
    ]
  }

  return (
    <div className="flex flex-col gap-md">
      {failure === null ? null : <FailureNotice error={failure} />}
      {archiving.notice}
      {sections.map((section) => (
        <CategorySection key={section.category.id} title={section.category.name}>
          {section.tags.length === 0 ? (
            <li className="p-xs text-name text-text-muted">{t('tags.emptyCategory')}</li>
          ) : (
            section.tags.map((tag) => (
              <TagRow
                key={tag.id}
                tag={tag}
                shown={shownTag(tag, section.category)}
                canUpdate={permissions.update}
                actions={actionsOf(tag)}
              />
            ))
          )}
        </CategorySection>
      ))}
      {permissions.create ? (
        <div>
          <Button onPress={newTag}>
            <Plus aria-hidden size={14} />
            {t('tags.new')}
          </Button>
        </div>
      ) : null}
      {archived}
      {archiving.dialog}
    </div>
  )
}

/** A tag made from another form's field (D-285): the module's own form and command over the drawer. The field takes
 * what was saved; who may not create one reads that it is missing. */
export function TagInPlace({ isMissing, onCreated }: { readonly isMissing: boolean; readonly onCreated: (tag: Tag) => void }) {
  const permissions = useTagPermissions()
  const tags = useTags()
  const categories = useTagCategories()
  return (
    <CreateInPlace labelKey="tags.new" canCreate={permissions.create} isMissing={isMissing}>
      {(close) =>
        tags.status === 'ready' && categories.status === 'ready' ? (
          <TagForm
            tag={null}
            categories={categories.value}
            tags={tags.value}
            onDone={(saved) => {
              close()
              if (saved !== null) onCreated(saved)
            }}
          />
        ) : tags.status === 'failed' ? (
          <FailureNotice error={tags.error} />
        ) : categories.status === 'failed' ? (
          <FailureNotice error={categories.error} />
        ) : (
          <LoadingNotice />
        )
      }
    </CreateInPlace>
  )
}
