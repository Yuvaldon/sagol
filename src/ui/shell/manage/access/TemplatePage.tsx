import { ACCESS_AREAS, type RoleId } from '@contracts'
import { t } from '@i18n'
import { reachOf, sameDraft, stepChoices, useOverlayLayer, useTemplateCommands, useTemplateHints, useUnitLevels, type AccessTemplate, type AccessView, type TemplateDraft } from '@logic'
import { ArrowRight, Check, ChevronLeft, Copy, Ellipsis, Pencil, ShieldCheck, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { SHELL } from '@config'
import { Button as AriaButton } from 'react-aria-components'
import { RowListContext, useOpenRow } from '../../../board/day/openRow'
import { GlassCircle } from '../../../kit/Glass'
import { OptionsMenu, type OptionAction } from '../../../kit/OptionsMenu'
import { SmallDialog } from '../../../patterns/Dialogs'
import { countText } from '../../../patterns/people'
import { Segmented } from '../../../primitives/Segmented'
import { useNotices } from '../../notices'
import { PageFrame, PageHeading } from '../../PageFrame'
import { OpeningRow } from './OpeningRow'
import { TemplateSheet } from './TemplateSheet'
import { AREA_KEYS, STEP_KEYS, reachText } from './words'

// One template (D-612): over whom it is, and the step of each area, each row opening in its place to the one scale. Nothing is saved
// until the capsule at the foot is pressed, which says how many people it changes. Whoever may not change it reads it.

const SEPARATOR = ' · '
const MENU_ICON = 18
const ICON = 20
const NO_LEVELS: readonly never[] = []
const ROUND = 'inline-flex size-touch shrink-0 cursor-pointer items-center justify-center rounded-full outline-focus outline-offset-2 data-focus-visible:outline-2 data-disabled:cursor-default'

function Name({ name, value, changed, quiet, open }: { readonly name: string; readonly value: string; readonly changed: boolean; readonly quiet: boolean; readonly open: boolean }) {
  return (
    <span className="flex min-w-none flex-1 items-center justify-between gap-md">
      <span className={`shrink-0 text-heading ${open ? 'font-bold' : ''}`}>{name}</span>
      {open ? null : <span className={`min-w-none truncate text-body ${quiet ? 'text-text-faint' : 'font-semibold'} ${changed ? 'text-action-solid' : ''}`}>{value}</span>}
    </span>
  )
}

export interface TemplatePageProps {
  readonly template: AccessTemplate
  readonly view: AccessView
  readonly onBack: () => void
  /** To the people who hold it. */
  readonly onPeople: () => void
  /** To another template: the copy that was just made. */
  readonly onOpen: (roleId: RoleId) => void
}

export function TemplatePage({ template, view, onBack, onPeople, onOpen }: TemplatePageProps) {
  const notices = useNotices()
  const may = useTemplateHints()
  const { save, remove, makeDefault } = useTemplateCommands()
  const levels = useUnitLevels()
  const rows = useOpenRow()
  const before: TemplateDraft = { reach: reachOf(template.role, view.reaches, levels.status === 'ready' ? levels.value : NO_LEVELS), levels: template.levels }
  const [draft, setDraft] = useState<TemplateDraft>(before)
  const [sheet, setSheet] = useState<'name' | 'copy' | null>(null)
  const [removing, setRemoving] = useState(false)
  useOverlayLayer(true, onBack)
  const { role, isDefault } = template
  const changed = !sameDraft(before, draft)
  const count = template.holders.length
  const answer = (done: string) => (result: Awaited<ReturnType<typeof save.run>>) => {
    if (result.ok) notices.say(done)
    else notices.fail(result.error)
    return result.ok
  }
  // A level that no unit stands at any more stays among the answers while it is the one that is set.
  const reaches = before.reach === null || view.reaches.some((choice) => choice.key === before.reach?.key) ? view.reaches : [...view.reaches, before.reach]
  const actions: OptionAction[] = [
    ...(may.update
      ? [
          {
            key: 'name',
            label: t('access.edit.rename'),
            icon: <Pencil aria-hidden size={MENU_ICON} className="shrink-0 text-text-muted" />,
            onPress: () => {
              setSheet('name')
            },
          },
        ]
      : []),
    ...(may.create
      ? [
          {
            key: 'copy',
            label: t('access.edit.copy'),
            icon: <Copy aria-hidden size={MENU_ICON} className="shrink-0 text-text-muted" />,
            onPress: () => {
              setSheet('copy')
            },
          },
        ]
      : []),
    // The default covers each person's own self, so only such a template can be it.
    ...(may.setDefault && !isDefault && role.reach === 'self' && makeDefault !== null
      ? [
          {
            key: 'default',
            label: t('access.edit.makeDefault'),
            icon: <ShieldCheck aria-hidden size={MENU_ICON} className="shrink-0 text-text-muted" />,
            onPress: () => {
              void makeDefault(role).then((result) => {
                if (result.ok) notices.say(t('access.edit.defaultSaved'))
                else notices.fail(result.error)
              })
            },
          },
        ]
      : []),
    ...(may.remove && !isDefault
      ? [
          {
            key: 'remove',
            label: t('access.edit.remove'),
            icon: <Trash2 aria-hidden size={MENU_ICON} className="shrink-0 text-text-muted" />,
            onPress: () => {
              setRemoving(true)
            },
          },
        ]
      : []),
  ]
  const tray = changed ? (
    <div className="glass-bar pointer-events-auto flex h-action w-full max-w-drawer items-center gap-xs rounded-full ps-xl pe-snug text-body">
      <span className="min-w-none flex-1 truncate font-semibold tabular-nums">{[t('access.edit.save'), ...(count === 0 ? [] : [countText(count)])].join(SEPARATOR)}</span>
      <AriaButton
        aria-label={t('access.edit.cancel')}
        onPress={() => {
          setDraft(before)
        }}
        className={`${ROUND} text-text-muted`}
      >
        <X aria-hidden size={ICON} />
      </AriaButton>
      <AriaButton
        aria-label={t('access.edit.save')}
        isDisabled={save.isPending}
        onPress={() => {
          void save.run({ template, before, draft }).then(answer(t('access.edit.saved')))
        }}
        className={`${ROUND} bg-action-solid text-on-action`}
      >
        <Check aria-hidden size={ICON} strokeWidth={2.6} />
      </AriaButton>
    </div>
  ) : null
  const reachName = t('access.reach.title')
  return (
    <PageFrame tray={tray}>
      <header className="-ms-md flex min-h-touch items-center gap-2xs">
        <GlassCircle quiet labelKey="shell.back" onPress={onBack}>
          <ArrowRight aria-hidden size={SHELL.cornerIconPx} />
        </GlassCircle>
        <span className="flex min-w-none flex-1 items-baseline gap-sm">
          <PageHeading opens className="min-w-none truncate text-title font-bold tracking-tight">
            {role.name}
          </PageHeading>
          {isDefault ? <span className="shrink-0 text-small text-text-muted">{t('access.default')}</span> : null}
        </span>
        {actions.length === 0 ? null : <OptionsMenu labelKey="common.actions" icon={<Ellipsis aria-hidden size={22} />} rows={[]} footer={actions} />}
      </header>
      {may.update ? (
        <RowListContext value={rows}>
          <ul className="flex flex-col">
            <OpeningRow id="reach" head={(open) => <Name name={reachName} value={reachText(draft.reach)} changed={draft.reach?.key !== before.reach?.key} quiet={draft.reach === null} open={open} />}>
              <div className="no-bar -mx-sm overflow-x-auto px-md pt-xs pb-lg">
                <Segmented<string>
                  labelKey="access.reach.title"
                  wide={reaches.length <= 4}
                  options={reaches.map((choice) => ({ id: choice.key, label: { text: reachText(choice) } }))}
                  value={draft.reach?.key ?? ''}
                  onChange={(key) => {
                    setDraft({ ...draft, reach: reaches.find((choice) => choice.key === key) ?? draft.reach })
                  }}
                />
              </div>
            </OpeningRow>
            {ACCESS_AREAS.map((area) => {
              const step = draft.levels[area]
              return (
                <OpeningRow
                  key={area}
                  id={area}
                  head={(open) => <Name name={t(AREA_KEYS[area])} value={t(STEP_KEYS[step])} changed={step !== before.levels[area]} quiet={step === 'none'} open={open} />}
                >
                  <div className="px-sm pt-xs pb-lg">
                    <Segmented
                      labelKey={AREA_KEYS[area]}
                      wide
                      options={stepChoices(area).map((one) => ({ id: one, label: STEP_KEYS[one] }))}
                      value={step}
                      onChange={(next) => {
                        setDraft({ ...draft, levels: { ...draft.levels, [area]: next } })
                      }}
                    />
                  </div>
                </OpeningRow>
              )
            })}
          </ul>
        </RowListContext>
      ) : (
        <ul className="flex flex-col">
          {[{ key: 'reach', name: reachName, value: reachText(before.reach), quiet: before.reach === null }, ...ACCESS_AREAS.map((area) => ({ key: area, name: t(AREA_KEYS[area]), value: t(STEP_KEYS[before.levels[area]]), quiet: before.levels[area] === 'none' }))].map(
            ({ key, name, value, quiet }) => (
              <li key={key} className="flex min-h-tab items-center border-b border-divider px-sm last:border-b-0">
                <Name name={name} value={value} changed={false} quiet={quiet} open={false} />
              </li>
            ),
          )}
        </ul>
      )}
      {count === 0 ? null : (
        <AriaButton
          onPress={onPeople}
          className="flex min-h-touch cursor-pointer items-center justify-between gap-md rounded-control px-sm text-body text-text-muted tabular-nums outline-focus -outline-offset-2 data-focus-visible:outline-2"
        >
          {countText(count)}
          <ChevronLeft aria-hidden size={MENU_ICON} className="shrink-0 text-text-faint" />
        </AriaButton>
      )}
      {sheet === null ? null : (
        <TemplateSheet
          templates={view.templates}
          like={template}
          rename={sheet === 'name'}
          onClose={() => {
            setSheet(null)
          }}
          onMade={onOpen}
        />
      )}
      {removing ? (
        <SmallDialog
          role="alertdialog"
          tone="danger"
          titleKey="access.edit.removeTitle"
          {...(count === 0 ? {} : { hintKey: 'access.edit.removeHint' as const })}
          confirmKey="access.edit.remove"
          isPending={remove.isPending}
          onCancel={() => {
            setRemoving(false)
          }}
          onConfirm={() => {
            void remove.run(role).then((result) => {
              setRemoving(false)
              if (answer(t('access.edit.removed'))(result)) onBack()
            })
          }}
        >
          <p className="text-body font-semibold tabular-nums">{[role.name, ...(count === 0 ? [] : [countText(count)])].join(SEPARATOR)}</p>
        </SmallDialog>
      ) : null}
    </PageFrame>
  )
}
