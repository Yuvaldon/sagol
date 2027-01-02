import type { SoldierId } from '@contracts'
import { t, type I18nKey } from '@i18n'
import {
  differingParts,
  fullName,
  joinGroups,
  matchesName,
  useConnection,
  useJoinQuestion,
  useLinkAssessments,
  usePendingLinkRequests,
  type JoinDifference,
  type JoinEntry,
  type LinkReview,
} from '@logic'
import { UserPlus } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { Button as AriaButton, Radio, RadioGroup } from 'react-aria-components'
import { useRowList, useUnfolded } from '../../board/day/openRow'
import { FailureNotice, LoadingNotice } from '../../patterns/Notices'
import { PersonPicker } from '../../patterns/PersonPicker'
import { SwipeRow } from '../../patterns/SwipeRow'
import { useJoinAnswers } from '../manage/joinAnswers'

// Who wants to join (D-549), first among what waits: a purple stripe, since it is no leave. A press opens the question in the
// row's place: whether this is a soldier of the unit, and in words only what does not match. A swipe offers the refusal alone,
// which asks first; an approval is never a swipe, since it hands over a soldier's days.

const NONE: readonly never[] = []
const WORD = ' '
const SIGN = 20
const STROKE = 2.1
const MAIN =
  'inline-flex min-h-tab cursor-pointer items-center justify-center rounded-full bg-action-solid px-2xl text-input font-bold text-on-action outline-focus outline-offset-2 data-disabled:cursor-default data-disabled:bg-toggle-off data-disabled:text-text-muted data-focus-visible:outline-2'
const FOCUS = 'outline-focus -outline-offset-2 data-focus-visible:outline-2'

const SAID: Readonly<Record<JoinDifference['field'], I18nKey>> = {
  personal_id: 'screens.join.personalId',
  email: 'screens.join.email',
  name: 'screens.join.name',
  no_personal_id: 'screens.join.noPersonalId',
  not_typed: 'screens.join.notTyped',
  unlinked_before: 'screens.join.unlinkedBefore',
}

/** A value, with what it does not share with the other one standing out. */
function Value({ text, other, asked = false }: { readonly text: string; readonly other: string | null; readonly asked?: boolean }) {
  if (other === null) return text
  const { before, differs, after } = differingParts(text, other)
  return (
    <>
      {before}
      <span className={`font-bold ${asked ? 'text-status-rejected' : ''}`}>{differs}</span>
      {after}
    </>
  )
}

function Line({ labelKey, ltr = true, children }: { readonly labelKey: I18nKey; readonly ltr?: boolean; readonly children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-md">
      <dt className="shrink-0 text-text-muted">{t(labelKey)}</dt>
      <dd {...(ltr ? { dir: 'ltr' } : {})} className="min-w-none truncate tabular-nums">
        {children}
      </dd>
    </div>
  )
}

function Difference({ difference }: { readonly difference: JoinDifference }) {
  const { field } = difference
  const ltr = field !== 'name'
  return (
    <div className="flex flex-col gap-sm text-body">
      <p>{t(SAID[field])}</p>
      {'asked' in difference ? (
        <dl className="flex flex-col gap-sm">
          <Line labelKey={field === 'email' ? 'screens.join.enteredWith' : 'screens.join.typed'} ltr={ltr}>
            {/* Two numbers are read digit by digit; two names, or two addresses, whole. */}
            <Value text={difference.asked} other={field === 'personal_id' ? (difference.held ?? null) : null} asked />
          </Line>
          {'held' in difference && difference.held !== null ? (
            <Line labelKey="screens.join.listed" ltr={ltr}>
              <Value text={difference.held} other={field === 'personal_id' ? difference.asked : null} />
            </Line>
          ) : null}
        </dl>
      ) : null}
    </div>
  )
}

interface QuestionProps {
  readonly entry: JoinEntry
  readonly isPending: boolean
  readonly onAnswer: (review: LinkReview) => void
}

/** The question, and its one main answer. "מישהו אחר" puts another soldier in the question and answers nothing by itself. */
function Question({ entry, isPending, onAnswer }: QuestionProps) {
  const [picked, setPicked] = useState<SoldierId | null>(null)
  const [choosing, setChoosing] = useState(false)
  /** Among several, the one marked; the button waits for it. */
  const [marked, setMarked] = useState<string | null>(null)
  const { question, others, today } = useJoinQuestion(entry, picked)
  if (question === null) return <LoadingNotice />
  const among = question.kind === 'several' ? (question.soldiers.find((soldier) => soldier.id === marked) ?? null) : null
  const one = question.kind === 'one' ? question.soldier : among
  const unit = question.kind === 'new' ? question.unit : null
  return (
    <div className="flex flex-col gap-lg ps-lg pe-sm pt-xs pb-lg">
      {question.kind === 'one' ? question.differences.map((difference) => <Difference key={difference.field} difference={difference} />) : null}
      {question.kind === 'several' ? (
        <RadioGroup aria-label={t('screens.join.several')} value={marked} onChange={setMarked} className="flex flex-col gap-xs text-body">
          <p>{t('screens.join.several')}</p>
          {question.soldiers.map((soldier) => (
            <Radio
              key={soldier.id}
              value={soldier.id}
              className="group flex min-h-touch cursor-pointer items-center gap-md rounded-control text-heading outline-focus -outline-offset-2 data-focus-visible:outline-2 data-selected:font-bold"
            >
              <span aria-hidden className="flex size-tick shrink-0 items-center justify-center rounded-full border border-line group-data-selected:border-action-solid group-data-selected:bg-action-solid" />
              {fullName(soldier)}
            </Radio>
          ))}
        </RadioGroup>
      ) : null}
      {question.kind === 'new' ? (
        <div className="flex flex-col gap-sm text-body">
          <p>{t('screens.join.nobody')}</p>
          {question.typed === null ? null : (
            <dl>
              <Line labelKey="screens.join.typed">{question.typed}</Line>
            </dl>
          )}
          {unit === null ? <p className="text-text-muted">{t('screens.join.addUnavailable')}</p> : null}
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-md">
        {question.kind === 'new' ? (
          unit === null || today === null ? null : (
            <AriaButton
              isDisabled={isPending}
              onPress={() => {
                onAnswer({ kind: 'create_soldier', values: { command_rank_id: null, membership: { unit_id: unit.id, valid_from: today } } })
              }}
              className={MAIN}
            >
              {[t('screens.join.addTo'), unit.name].join('')}
            </AriaButton>
          )
        ) : (
          <AriaButton
            isDisabled={isPending || one === null}
            onPress={() => {
              if (one !== null) onAnswer({ kind: 'link', soldierId: one.id })
            }}
            className={MAIN}
          >
            {[t('screens.join.thisIs'), one === null ? entry.request.first_name : picked === null ? one.first_name : fullName(one)].join(WORD)}
          </AriaButton>
        )}
        <AriaButton
          onPress={() => {
            setChoosing(true)
          }}
          className={`inline-flex min-h-touch cursor-pointer items-center rounded-full px-md text-body font-semibold text-action-solid ${FOCUS}`}
        >
          {t('screens.join.someoneElse')}
        </AriaButton>
      </div>
      {choosing ? (
        <PersonPicker
          titleKey="screens.join.who"
          people={others}
          onPick={(person) => {
            setPicked(person.id)
            setChoosing(false)
          }}
          onClose={() => {
            setChoosing(false)
          }}
        />
      ) : null}
    </div>
  )
}

interface JoinRowProps {
  readonly entry: JoinEntry
  readonly isPending: boolean
  readonly onReject: () => void
  readonly onAnswer: (review: LinkReview) => void
}

function JoinRow({ entry, isPending, onReject, onAnswer }: JoinRowProps) {
  const id = useId()
  const panel = useId()
  const list = useRowList()
  const box = useRef<HTMLDivElement>(null)
  const open = list.open === id
  const { shown, folding } = useUnfolded(open)
  const { gone } = list
  useEffect(
    () => () => {
      gone(id)
    },
    [gone, id],
  )
  const name = fullName(entry.request)
  return (
    <div ref={box}>
      <SwipeRow
        approve={null}
        reject={{ label: [t('accountLinks.reject'), name].join(WORD), onAnswer: onReject }}
        onOpen={() => {
          list.toggle(id, box.current)
        }}
        buttonProps={{ 'aria-expanded': String(open), ...(shown ? { 'aria-controls': panel } : {}) }}
        on="page"
        layerClassName=""
        className={`flex min-h-action w-full min-w-none cursor-pointer items-center gap-md rounded-card px-sm press-ground py-snug text-start ${FOCUS}`}
      >
        {() => (
          <>
            <span aria-hidden className="h-2xl w-xs shrink-0 rounded-full bg-action-solid" />
            <span className="flex min-w-none flex-1 flex-col">
              <span className="truncate text-heading">{name}</span>
              <span className="truncate text-small text-text-muted">{t('screens.asksToJoin')}</span>
            </span>
            <span className="swipe-end shrink-0 text-action-solid">
              <UserPlus aria-hidden size={SIGN} strokeWidth={STROKE} />
            </span>
          </>
        )}
      </SwipeRow>
      {shown ? (
        <div id={panel} data-unfold className="unfold" inert={folding} {...(folding ? { 'data-folding': '' } : {})}>
          <div>
            <Question entry={entry} isPending={isPending} onAnswer={onAnswer} />
          </div>
        </div>
      ) : null}
    </div>
  )
}

/** Mounted only for who lets people in. */
export function Joins({ query }: { readonly query: string }) {
  const requests = usePendingLinkRequests()
  const { connected } = useConnection()
  const pending = requests.status === 'ready' ? requests.value : NONE
  const assessments = useLinkAssessments(pending)
  const { review, askReject, isPending, dialog } = useJoinAnswers()
  const entries = useMemo((): readonly JoinEntry[] => {
    if (assessments.status !== 'ready') return NONE
    const groups = joinGroups(pending, assessments.value)
    return [...groups.ready, ...groups.review, ...groups.newSoldiers].filter((entry) => matchesName(entry.request, query))
  }, [assessments, pending, query])
  // With no connection there is nobody to let in, and the line above the bottom row says why (D-578).
  if (requests.status === 'failed' && !connected) return null
  if (requests.status === 'failed') return <FailureNotice error={requests.error} />
  return (
    <>
      {entries.length === 0 ? null : (
        <ul className="flex flex-col divide-y divide-divider border-b border-divider">
          {entries.map((entry) => (
            <li key={entry.request.id}>
              <JoinRow
                entry={entry}
                isPending={isPending}
                onReject={() => {
                  askReject(entry.request)
                }}
                onAnswer={(given) => {
                  review(entry.request, given)
                }}
              />
            </li>
          ))}
        </ul>
      )}
      {dialog}
    </>
  )
}
