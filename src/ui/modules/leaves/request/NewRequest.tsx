import type { AppError, SoldierId } from '@contracts'
import { t } from '@i18n'
import {
  newRequest,
  requestIssues,
  requestTimes,
  requestUntil,
  useOverlayLayer,
  useWaitsNow,
  type NewLeaveDraft,
  type RequestForm,
  type RequestPlan,
  type RequestValues,
} from '@logic'
import { ArrowUp, ChevronDown } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { issueKey } from '../../../errors/messages'
import { PeoplePicker } from '../../../patterns/PeoplePicker'
import { peopleText } from '../../../patterns/people'
import { RuleGateDialog } from '../../../patterns/rules/RuleGate'
import { useRuleGate } from '../../../patterns/rules/ruleAnswer'
import { RequestSheet, RequestSurface } from './RequestSheet'

// A new request (D-544): a soldier's for themself, and a commander's for one soldier or for many, in the same form. Whom it is
// for is one line of text above its words, and a press on it lists the people in the form's own place.

const ICON = 20
const CHEVRON = 17
/** A field that is still empty says so itself. */
const SILENT: ReadonlySet<string> = new Set(['required', 'reason_required'])

/** Whom a draft names, of those the reader may ask for. */
function draftSoldiers(draft: NewLeaveDraft | null, form: RequestForm): readonly SoldierId[] {
  const named = draft?.soldier_ids ?? (draft?.soldier_id === undefined ? [] : [draft.soldier_id])
  const offered = named.filter((id) => form.soldiers.some((soldier) => soldier.id === id))
  return offered.length === 0 && form.selfOnly && form.self !== null ? [form.self] : offered
}

/** What stands in the way of the request, in words; NULL while there is nothing but what is still empty. */
function noteOf(plan: RequestPlan): string | null {
  const issue = plan.issues.find(({ code }) => !SILENT.has(code))
  return issue === undefined ? null : t(issueKey(issue.code))
}

export interface NewRequestProps {
  readonly form: RequestForm
  /** The days it starts with, and whom it is for. */
  readonly draft: NewLeaveDraft | null
  readonly onClose: () => void
  /** Told what was asked for; where it waits on this phone to be sent, that it does (D-579). */
  readonly onSent: (words: string) => void
}

export function NewRequest({ form, draft, onClose, onSent }: NewRequestProps) {
  const gate = useRuleGate()
  const waitsNow = useWaitsNow()
  const [values, setValues] = useState<RequestValues>(() => {
    const start = draft?.start_date ?? form.today
    return newRequest(draftSoldiers(draft, form), form.types[0]?.id ?? null, { start, end: draft?.end_date ?? null })
  })
  // The order of the kinds stands while the form is open, whatever arrives meanwhile.
  const [types] = useState(form.types)
  const [picking, setPicking] = useState(false)
  const [refused, setRefused] = useState<AppError | null>(null)
  const stopPicking = () => {
    setPicking(false)
  }
  useOverlayLayer(picking, stopPicking)
  const { plan: planOf, roundEndOf } = form
  const { soldier_ids, start, end, repeats, rhythm, every_days, until, leave_type_id } = values
  // Its words change with every letter, and the days it is asked for do not.
  const plan = useMemo(
    () => planOf({ soldier_ids, start, end, repeats, rhythm, every_days, until }),
    [planOf, soldier_ids, start, end, repeats, rhythm, every_days, until],
  )
  const ready = plan.issues.length === 0 && requestIssues(values, types.find((type) => type.id === leave_type_id) ?? null).length === 0
  const change = (next: RequestValues) => {
    setRefused(null)
    setValues(next)
  }
  const send = () => {
    void gate.run(
      (acknowledged) => form.run(values, plan, acknowledged),
      (result) => {
        if (result.ok) onSent(t(waitsNow(result.value.map(({ id }) => id)) ? 'offline.requestLater' : 'request.sent'))
        else setRefused(result.error)
      },
    )
  }
  const names = peopleText(soldier_ids, form.soldiers)
  const forMe = form.self !== null && soldier_ids.length === 1 && soldier_ids[0] === form.self
  return (
    <>
      <RequestSurface label={t('leaves.new')} onClose={picking ? stopPicking : onClose}>
        {picking ? (
          <PeoplePicker
            people={form.soldiers}
            chosen={soldier_ids}
            onChange={(chosen) => {
              change({ ...values, soldier_ids: chosen })
            }}
            onDone={stopPicking}
          />
        ) : (
          <RequestSheet
            head={
              form.selfOnly ? null : (
                <AriaButton
                  onPress={() => {
                    setPicking(true)
                  }}
                  className="flex h-bar min-w-none cursor-pointer items-center gap-xs self-start rounded-full px-md text-input text-text outline-focus outline-offset-2 data-focus-visible:outline-2"
                >
                  {names === null ? (
                    <span className="font-semibold text-text-muted">{t('request.forWhom')}</span>
                  ) : forMe ? (
                    <span className="font-bold">{t('request.forMe')}</span>
                  ) : (
                    <>
                      <span className="shrink-0 font-semibold text-text-muted">{t('request.for')}</span>
                      <span className="min-w-none truncate font-bold">{names}</span>
                    </>
                  )}
                  <ChevronDown aria-hidden size={CHEVRON} className="shrink-0 text-text-muted" />
                </AriaButton>
              )
            }
            values={values}
            onValues={change}
            types={types}
            asksReason
            mayRepeat
            earliest={form.today}
            today={form.today}
            times={requestTimes(values, roundEndOf)}
            until={requestUntil(values, roundEndOf)}
            note={noteOf(plan)}
            failure={refused}
            ready={ready}
            send={{ label: t('leaves.submit'), icon: <ArrowUp aria-hidden size={ICON} strokeWidth={2.4} />, isPending: form.isPending, onPress: send }}
          />
        )}
      </RequestSurface>
      <RuleGateDialog gate={gate} isPending={form.isPending} />
    </>
  )
}
