import type { AppError } from '@contracts'
import { t, type I18nKey } from '@i18n'
import { useId, type ReactNode } from 'react'
import { Heading } from 'react-aria-components'
import { Button } from '../primitives/Button'
import { DrawerAction } from './DrawerAction'
import { useDrawerTitle } from './drawerFoot'
import { FailureNotice } from './Notices'

// The frame of every form in a drawer (D-024): a title, the fields, the refusal if there is one, and
// the actions. In a drawer the title is the drawer's own, the one action stands at its foot, and what leaves it is the way back to the list it was opened from, or
// ✕ where there is none (D-545); anywhere else "ביטול" stands
// beside it. Each form brings its fields, and `forms.ts` connects them to the field codes (D-068).

export interface EntityFormProps {
  /** The form's own heading; NULL where what holds the form already names it. */
  readonly titleKey: I18nKey | null
  readonly submitKey: I18nKey
  readonly isPending: boolean
  readonly failure: AppError | null
  /** Someone else changed the row: offers to continue from their version (D-012). */
  readonly onReload?: (() => void) | undefined
  readonly onSubmit: () => void
  readonly onCancel: () => void
  /** Leaving the form closes its whole drawer, as ✕ does, so there is no way back to show. */
  readonly closes?: boolean
  readonly children: ReactNode
}

export function EntityForm({
  titleKey,
  submitKey,
  isPending,
  failure,
  onReload,
  onSubmit,
  onCancel,
  closes = false,
  children,
}: EntityFormProps) {
  const id = useId()
  const title = titleKey === null ? null : t(titleKey)
  const inDrawer = useDrawerTitle(title, closes ? null : onCancel)
  return (
    <form
      id={id}
      noValidate
      className="flex flex-col gap-lg"
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit()
      }}
    >
      {title === null || inDrawer ? null : (
        <Heading level={3} className="text-body font-bold">
          {title}
        </Heading>
      )}
      <div className="flex flex-col gap-md">{children}</div>
      {failure === null ? null : (
        <FailureNotice error={failure}>
          {failure.code === 'stale_version' && onReload !== undefined ? (
            <Button onPress={onReload}>{t('common.reloadItem')}</Button>
          ) : null}
        </FailureNotice>
      )}
      {inDrawer ? (
        <DrawerAction type="submit" form={id} isDisabled={isPending}>
          {t(submitKey)}
        </DrawerAction>
      ) : (
        <div className="flex flex-wrap justify-end gap-sm">
          <Button onPress={onCancel}>{t('common.cancel')}</Button>
          <Button type="submit" variant="primary" isDisabled={isPending}>
            {t(submitKey)}
          </Button>
        </div>
      )}
    </form>
  )
}
