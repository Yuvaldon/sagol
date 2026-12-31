import type { CalendarDate, LeaveType, LeaveTypeGroup, LeaveTypeId, Soldier, SoldierId } from '@contracts'
import { t } from '@i18n'
import {
  fullName,
  isBeforeDay,
  isRotationLeave,
  leaveSheetIssues,
  newLeaveSheetValues,
  newSheetRow,
  sheetCandidates,
  useCreateLeaves,
  usePanel,
  useRequestRotation,
  type NewLeaveDraft,
} from '@logic'
import { useForm, useStore } from '@tanstack/react-form'
import { ChevronDown, Plus, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button as AriaButton, Disclosure, DisclosurePanel } from 'react-aria-components'
import { Badge } from '../../kit/Badge'
import { EntityForm } from '../../patterns/EntityForm'
import { CLEAN_FORM, fieldError, formStateOf, issueError, validatorResult } from '../../patterns/forms'
import { PropertyFields } from '../../patterns/properties/PropertyFields'
import { usePropertyFields } from '../../patterns/properties/usePropertyFields'
import { RuleGateDialog, RuleWarnings } from '../../patterns/rules/RuleGate'
import { useRuleGate } from '../../patterns/rules/ruleAnswer'
import { Button, IconButton } from '../../primitives/Button'
import { DateField } from '../../primitives/DateField'
import { ChipsField } from '../../primitives/ChipsField'
import { SwitchField } from '../../primitives/SwitchField'
import { ComboField, TextField } from '../../primitives/fields'
import { LeaveTypeInPlace } from '../leave-types/LeaveTypesModule'
import { DatesMonth } from './DatesMonth'
import { leaveDaysText } from './leaveText'
import { leaveTypeOptions } from './typeOptions'
import { useWrittenRequests } from './written'

// The request sheet (D-275): one soldier, then a row per request, each of its own type and days, and a row may repeat
// every so many days up to a date. Everything is sent at once, and every leave is on the board as soon as it is.
// "Approve now" is there only for who may approve that soldier, and starts from their own default (D-121).

const ROW_FIELDS: readonly string[] = ['leave_type_id', 'start_date', 'end_date', 'reason', 'every_days', 'until']

/** The dotted names the answer's issues land on: the soldier, and each row's fields. */
function sheetFields(rowCount: number): string[] {
  const rows = Array.from({ length: rowCount }, (_, row) => ROW_FIELDS.map((field) => `rows.${String(row)}.${field}`))
  return ['soldier_id', ...rows.flat()]
}

export function LeaveSheetForm({
  soldiers,
  selfOnly,
  canApprove,
  groups,
  types,
  today,
  approveNow,
  draft,
}: {
  readonly soldiers: readonly Soldier[]
  /** The actor may ask for themself and for nobody else. */
  readonly selfOnly: boolean
  readonly canApprove: (soldierId: SoldierId) => boolean
  readonly groups: readonly LeaveTypeGroup[]
  readonly types: readonly LeaveType[]
  readonly today: CalendarDate
  readonly approveNow: boolean
  /** The soldier and days a drag on the board marked (D-143). */
  readonly draft: NewLeaveDraft | null
}) {
  const panel = usePanel()
  const create = useCreateLeaves()
  const gate = useRuleGate()
  const rotationOf = useRequestRotation()
  const [state, setState] = useState(CLEAN_FORM)
  const typeOf = (id: LeaveTypeId | null) => types.find((type) => type.id === id) ?? null

  const properties = usePropertyFields('leave')
  const written = useWrittenRequests()
  // Each row carries a key of its own, so the sheet's first values are made once, not on every render.
  const [defaultValues] = useState(() =>
    newLeaveSheetValues(today, approveNow, draft, soldiers.length === 1 ? (soldiers[0]?.id ?? null) : null, written.of(draft)),
  )
  const form = useForm({
    defaultValues,
    validators: { onSubmit: ({ value }) => validatorResult(leaveSheetIssues(value, typeOf, rotationOf)) },
    onSubmit: async ({ value }) => {
      setState(CLEAN_FORM)
      // Only who may approve the soldier sends "approve now"; the command checks again (D-013).
      const asApproved = value.as_approved && value.soldier_id !== null && canApprove(value.soldier_id)
      // A rule the command names opens the dialog, and acknowledging sends it again (D-047, D-142).
      await gate.run(
        (acknowledged) => create.run({ ...value, as_approved: asApproved, ...properties.withProperties }, rotationOf, acknowledged),
        (result) => {
          if (result.ok) panel.close()
          else setState(formStateOf(result.error, [...sheetFields(value.rows.length), ...properties.fieldNames]))
        },
      )
    },
  })
  const values = useStore(form.store, (current) => current.values)
  const approving = values.as_approved && values.soldier_id !== null && canApprove(values.soldier_id)
  // While the leaves are sent they are already on the board; judging the sheet too would count them twice.
  const candidates = useMemo(
    () => (create.isPending ? [] : sheetCandidates({ ...values, as_approved: approving }, rotationOf)),
    [create.isPending, values, approving, rotationOf],
  )
  const error = (errors: readonly unknown[], row: number, field: string) => fieldError(errors, `rows.${String(row)}.${field}`, state.answered)

  return (
    <EntityForm
      // The drawer is named "יציאה חדשה" already.
      titleKey={null}
      submitKey="leaves.submit"
      isPending={create.isPending}
      failure={state.failure}
      onCancel={panel.close}
      onSubmit={() => {
        void form.handleSubmit()
      }}
    >
      {/* Who asks for themself alone is not asked who (S16). */}
      {selfOnly ? null : (
        <form.Field name="soldier_id">
          {(field) => (
            <ComboField
              labelKey="leaves.soldier"
              toggleLabelKey="leaves.soldierToggle"
              name={field.name}
              value={field.state.value}
              options={soldiers.map((soldier) => ({ key: soldier.id, label: fullName(soldier) }))}
              onChange={(key) => {
                field.handleChange(soldiers.find((soldier) => soldier.id === key)?.id ?? null)
              }}
              error={fieldError(field.state.meta.errors, field.name, state.answered)}
            />
          )}
        </form.Field>
      )}
      <form.Field name="rows" mode="array">
        {(rowsField) => (
          <>
            {rowsField.state.value.map((row, index) => {
              const title = `${t('leaves.row')} ${String(index + 1)}`
              const reasonRequired = typeOf(row.leave_type_id)?.requires_reason === true
              const asksReason = !isRotationLeave(typeOf(row.leave_type_id), groups)
              return (
                <div key={row.key} role="group" aria-label={title} className="flex flex-col gap-md rounded-control border border-line p-md">
                  <div className="flex items-center justify-between gap-sm">
                    <p className="text-name font-semibold">{title}</p>
                    {/* How many days the request holds, as its dates stand now. */}
                    {row.start_date === '' || row.end_date === '' || isBeforeDay(row.end_date, row.start_date) ? null : (
                      <Badge tone="neutral">{leaveDaysText({ start_date: row.start_date, end_date: row.end_date })}</Badge>
                    )}
                    {rowsField.state.value.length > 1 ? (
                      <IconButton
                        labelKey="leaves.removeRow"
                        onPress={() => {
                          // The answer named rows by their place; once one goes, it names the wrong ones.
                          setState(CLEAN_FORM)
                          rowsField.removeValue(index)
                          // The sheet's own issues are named by place too: once it has been sent, judge it again.
                          if (form.state.submissionAttempts > 0) void form.validate('submit')
                        }}
                      >
                        <X aria-hidden size={14} />
                      </IconButton>
                    ) : null}
                  </div>
                  <form.Field
                    name={`rows[${index}].leave_type_id`}
                    listeners={{
                      // A rotation leave asks no reason (D-347): one typed before the type changed is not sent with it.
                      onChange: ({ value }) => {
                        if (isRotationLeave(typeOf(value), groups)) form.setFieldValue(`rows[${index}].reason`, '')
                      },
                    }}
                  >
                    {(field) => (
                      <>
                        <ChipsField
                          labelKey="leaves.type"
                          name={field.name}
                          value={field.state.value}
                          options={leaveTypeOptions(groups, types)}
                          onChange={field.handleChange}
                          error={error(field.state.meta.errors, index, 'leave_type_id')}
                        />
                        <LeaveTypeInPlace
                          isMissing={leaveTypeOptions(groups, types).length === 0}
                          onCreated={(type) => {
                            field.handleChange(type.id)
                          }}
                        />
                      </>
                    )}
                  </form.Field>
                  <div className="date-pair">
                    <form.Field name={`rows[${index}].start_date`}>
                      {(field) => (
                        <DateField
                          labelKey="leaves.from"
                          name={field.name}
                          value={field.state.value}
                          onChange={field.handleChange}
                          error={error(field.state.meta.errors, index, 'start_date')}
                        />
                      )}
                    </form.Field>
                    <form.Field name={`rows[${index}].end_date`}>
                      {(field) => (
                        <DateField
                          labelKey="leaves.to"
                          name={field.name}
                          value={field.state.value}
                          onChange={field.handleChange}
                          error={error(field.state.meta.errors, index, 'end_date')}
                        />
                      )}
                    </form.Field>
                  </div>
                  <Disclosure>
                    <AriaButton
                      slot="trigger"
                      className="flex min-h-touch w-full cursor-pointer items-center justify-between gap-sm rounded-control text-control font-semibold text-text-muted outline-focus outline-offset-2 data-focus-visible:outline-2"
                    >
                      {t('leaves.pickDays')}
                      <ChevronDown aria-hidden size={16} />
                    </AriaButton>
                    <DisclosurePanel>
                      <DatesMonth
                        today={today}
                        start={row.start_date === '' ? null : row.start_date}
                        end={row.end_date === '' ? null : row.end_date}
                        onChange={(selection) => {
                          form.setFieldValue(`rows[${index}].start_date`, selection.start)
                          form.setFieldValue(`rows[${index}].end_date`, selection.end)
                        }}
                      />
                    </DisclosurePanel>
                  </Disclosure>
                  {asksReason ? (
                    <form.Field name={`rows[${index}].reason`}>
                      {(field) => (
                        <TextField
                          labelKey={reasonRequired ? 'leaves.reasonRequired' : 'leaves.reason'}
                          name={field.name}
                          isRequired={reasonRequired}
                          value={field.state.value}
                          onChange={field.handleChange}
                          onBlur={field.handleBlur}
                          error={error(field.state.meta.errors, index, 'reason')}
                        />
                      )}
                    </form.Field>
                  ) : null}
                  <form.Field name={`rows[${index}].repeats`}>
                    {(field) => <SwitchField labelKey="leaves.repeats" name={field.name} value={field.state.value} onChange={field.handleChange} />}
                  </form.Field>
                  {row.repeats ? (
                    <div className="date-pair">
                      <form.Field name={`rows[${index}].every_days`}>
                        {(field) => (
                          <TextField
                            labelKey="leaves.everyDays"
                            name={field.name}
                            inputMode="numeric"
                            dir="ltr"
                            isRequired
                            value={field.state.value}
                            onChange={field.handleChange}
                            onBlur={field.handleBlur}
                            error={error(field.state.meta.errors, index, 'every_days')}
                          />
                        )}
                      </form.Field>
                      <form.Field name={`rows[${index}].until`}>
                        {(field) => (
                          <DateField
                            labelKey="leaves.repeatUntil"
                            name={field.name}
                            value={field.state.value}
                            onChange={field.handleChange}
                            error={error(field.state.meta.errors, index, 'until')}
                          />
                        )}
                      </form.Field>
                    </div>
                  ) : null}
                </div>
              )
            })}
            <Button
              onPress={() => {
                rowsField.pushValue(newSheetRow(today))
              }}
            >
              <Plus aria-hidden size={14} />
              {t('leaves.addRow')}
            </Button>
          </>
        )}
      </form.Field>
      <PropertyFields fields={properties} errorOf={(name) => issueError([], state.answered, name)} />
      {values.soldier_id !== null && canApprove(values.soldier_id) ? (
        <form.Field name="as_approved">
          {(field) => <SwitchField labelKey="leaves.approveNow" name={field.name} value={field.state.value} onChange={field.handleChange} />}
        </form.Field>
      ) : null}
      <RuleWarnings candidate={candidates} />
      <RuleGateDialog gate={gate} isPending={create.isPending} />
    </EntityForm>
  )
}
