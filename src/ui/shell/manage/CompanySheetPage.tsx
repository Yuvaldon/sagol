import type { Result } from '@contracts'
import { t } from '@i18n'
import { fullName, matchesWords, useCompanySheet, useTimezone, type CompanySheet, type SheetLine, type SheetPage } from '@logic'
import { useId, useRef, useState } from 'react'
import { Button as AriaButton, Switch } from 'react-aria-components'
import { RowListContext, useOpenRow, useRowList, useUnfolded } from '../../board/day/openRow'
import { StatusDot } from '../../kit/StatusDot'
import { SmallDialog } from '../../patterns/Dialogs'
import { FailureNotice, LoadingNotice } from '../../patterns/Notices'
import { OnePicker } from '../../patterns/OnePicker'
import { daysSpanText } from '../../patterns/dates'
import { Button } from '../../primitives/Button'
import { SwitchTrack } from '../../primitives/SwitchField'
import { useNotices } from '../notices'
import { PageFrame } from '../PageFrame'
import { PageTop } from './PageTop'
import { changesText, failureText, noteText, standingText } from './sheetWords'

// The sync to the company's sheet (D-600): how it stands and its switch, and under it one row for each soldier, those who need
// something first. A row opens in its place with what would be written, or what someone changed there, and what to do about it.
// Before the first start the rows are what a start would write: nothing is written until someone saw it.

const ROW = 'flex min-h-action w-full min-w-none cursor-pointer flex-col justify-center py-snug text-start outline-focus -outline-offset-2 data-focus-visible:outline-2'

/** The quiet line under a name; NULL where there is nothing to say. */
function lineText(line: SheetLine): string | null {
  switch (line.state) {
    case 'unmatched':
      return t('companySheet.unmatched')
    case 'differs':
      return t(line.isOverruled ? 'companySheet.writing' : 'companySheet.differs')
    case 'waits':
      return changesText(line.notes.length)
    case 'left_out':
      return t('companySheet.leftOut')
    case 'equal':
      return line.otherName
  }
}

function SoldierRow({ line, isPending, onMatch, onOverrule }: { readonly line: SheetLine; readonly isPending: boolean; readonly onMatch: () => void; readonly onOverrule: () => void }) {
  const id = useId()
  const panel = useId()
  const box = useRef<HTMLLIElement>(null)
  const list = useRowList()
  const open = list.open === id
  const { shown, folding } = useUnfolded(open)
  const text = lineText(line)
  // A name is the one thing such a row lacks, so a press asks for it at once.
  const asksName = line.state === 'unmatched' && line.mayMatch
  return (
    <li ref={box}>
      <AriaButton
        {...(asksName ? {} : { 'aria-expanded': open })}
        {...(shown ? { 'aria-controls': panel } : {})}
        onPress={() => {
          if (asksName) onMatch()
          else list.toggle(id, box.current)
        }}
        className={ROW}
      >
        <span className="w-full truncate text-heading">{fullName(line.soldier)}</span>
        {text === null ? null : (
          <span className="flex w-full items-center gap-snug text-small text-text-muted tabular-nums">
            {line.needsSomeone ? <StatusDot tone="trouble" /> : null}
            <span className="min-w-none truncate">{text}</span>
          </span>
        )}
      </AriaButton>
      {shown ? (
        <div id={panel} data-unfold className="unfold" inert={folding} {...(folding ? { 'data-folding': '' } : {})}>
          <div>
            <div className="flex flex-col gap-md pt-xs pb-lg">
              {line.notes.length === 0 ? null : (
                <ul className="flex flex-col gap-xs text-body tabular-nums">
                  {line.notes.map((note) => {
                    const words = noteText(note)
                    return <li key={words}>{words}</li>
                  })}
                </ul>
              )}
              <div className="grid auto-cols-fr grid-flow-col gap-sm">
                {line.mayOverrule ? (
                  <Button variant="tile" isDisabled={isPending} onPress={onOverrule}>
                    {t('companySheet.overrule')}
                  </Button>
                ) : null}
                <Button variant="tile" isDisabled={isPending || !line.mayMatch} onPress={onMatch}>
                  {t('companySheet.match')}
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </li>
  )
}

/** Rows of others that were gone after a write: what each said, and one press once someone saw to them. */
function LostRows({ page, isPending, onDismiss }: { readonly page: SheetPage; readonly isPending: boolean; readonly onDismiss: () => void }) {
  if (page.lost.length === 0) return null
  return (
    <section aria-label={t('companySheet.lost')} className="flex flex-col gap-md">
      <div className="flex flex-col gap-2xs">
        <p className="flex items-center gap-snug text-body font-semibold">
          <StatusDot tone="trouble" />
          {t('companySheet.lost')}
        </p>
        <ul className="flex flex-col gap-2xs text-body text-text-muted tabular-nums">
          {page.lost.map(({ name, start_date, end_date }) => {
            const words = [name, ...(start_date === null ? [] : [daysSpanText(start_date, end_date ?? start_date)])].join(SEPARATOR)
            return <li key={words}>{words}</li>
          })}
        </ul>
      </div>
      {page.mayDismissLost ? (
        <div className="grid">
          <Button variant="tile" isDisabled={isPending} onPress={onDismiss}>
            {t('companySheet.seen')}
          </Button>
        </div>
      ) : null}
    </section>
  )
}

const SEPARATOR = ' · '
const WORD = ' '

function Linked({ page, sheet }: { readonly page: SheetPage; readonly sheet: CompanySheet }) {
  const timezone = useTimezone()
  const notices = useNotices()
  const rows = useOpenRow()
  const [starting, setStarting] = useState(false)
  const [matching, setMatching] = useState<SheetLine | null>(null)
  const standing = standingText(page, timezone)
  const words = [standing.words, ...(standing.time === null ? [] : [standing.time])].join(WORD)
  const tell = (answer: Promise<Result<unknown>>) => {
    void answer.then((result) => {
      if (!result.ok) notices.fail(result.error)
    })
  }
  return (
    <>
      <div className="flex min-h-tab items-center justify-between gap-md">
        <div className="flex min-w-none flex-col">
          <p role="status" className="flex items-center gap-sm text-heading tabular-nums">
            <StatusDot tone={standing.tone} />
            {words}
          </p>
          {page.failure === null ? null : <p className="text-small text-text-muted">{failureText(page.failure)}</p>}
        </div>
        <Switch
          aria-label={t('companySheet.title')}
          isSelected={page.isActive}
          isDisabled={!page.maySwitch || sheet.isPending}
          onChange={(isActive) => {
            // The first writes and every one after are asked for once, with how many wait; a pause is a press.
            if (isActive) setStarting(true)
            else tell(sheet.setActive(false))
          }}
          className="group flex min-h-touch min-w-touch shrink-0 cursor-pointer items-center justify-center outline-none data-disabled:cursor-default data-disabled:opacity-60"
        >
          <SwitchTrack />
        </Switch>
      </div>
      <LostRows
        page={page}
        isPending={sheet.isPending}
        onDismiss={() => {
          tell(sheet.dismissLost())
        }}
      />
      {page.lines.length === 0 ? null : (
        <RowListContext value={rows}>
          <ul aria-label={t('companySheet.soldiers')} className="flex flex-col divide-y divide-divider-strong">
            {page.lines.map((line) => (
              <SoldierRow
                key={line.soldier.id}
                line={line}
                isPending={sheet.isPending}
                onMatch={() => {
                  setMatching(line)
                }}
                onOverrule={() => {
                  tell(sheet.overrule(line.soldier.id))
                }}
              />
            ))}
          </ul>
        </RowListContext>
      )}
      {starting ? (
        <SmallDialog
          titleKey="companySheet.startTitle"
          confirmKey="companySheet.start"
          isPending={sheet.isPending}
          onCancel={() => {
            setStarting(false)
          }}
          onConfirm={() => {
            setStarting(false)
            tell(sheet.setActive(true))
          }}
        >
          <p className="text-name text-text-muted">{[changesText(page.waiting), t('companySheet.startHint')].join(WORD)}</p>
        </SmallDialog>
      ) : null}
      {matching === null ? null : (
        <OnePicker
          title={[fullName(matching.soldier), t('companySheet.inSheet')].join(WORD)}
          items={page.freeNames}
          keyOf={(name) => name}
          nameOf={(name) => name}
          matches={matchesWords}
          {...(matching.state === 'left_out'
            ? {}
            : {
                none: {
                  label: t('companySheet.nobody'),
                  onPick: () => {
                    setMatching(null)
                    tell(sheet.match(matching.soldier.id, null))
                  },
                },
              })}
          onPick={(name) => {
            setMatching(null)
            tell(sheet.match(matching.soldier.id, name))
          }}
          onClose={() => {
            setMatching(null)
          }}
        />
      )}
    </>
  )
}

export function CompanySheetPage() {
  const sheet = useCompanySheet()
  const notices = useNotices()
  const { page } = sheet
  return (
    <PageFrame>
      <PageTop titleKey="companySheet.title" />
      {page.status === 'failed' ? (
        <FailureNotice error={page.error} />
      ) : page.status === 'loading' || page.value === null ? (
        <LoadingNotice />
      ) : page.value.health === null ? (
        <Button
          variant="wide"
          isDisabled={sheet.isPending}
          onPress={() => {
            void sheet.link().then((result) => {
              if (!result.ok) notices.fail(result.error)
            })
          }}
        >
          {t('companySheet.link')}
        </Button>
      ) : (
        <Linked page={page.value} sheet={sheet} />
      )}
    </PageFrame>
  )
}
