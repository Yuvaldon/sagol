import type { RoleId } from '@contracts'
import { t } from '@i18n'
import { useTemplateCommands, type AccessTemplate } from '@logic'
import { Check } from 'lucide-react'
import { useState } from 'react'
import { Input, TextField } from 'react-aria-components'
import { FormSheet, RoundSend } from '../../../patterns/FormSheet'
import { useNotices } from '../../notices'
import { ChoiceCapsules } from './ChoiceCapsules'

// A template's name (D-611): a new one is a name on top of one that exists, and a rename is the name alone.

const ICON = 20
/** `roles.name` in the schema. */
const MAX = 100

export interface TemplateSheetProps {
  readonly templates: readonly AccessTemplate[]
  /** What a new one starts from, or the one that is renamed. */
  readonly like: AccessTemplate | null
  readonly rename?: boolean
  readonly onClose: () => void
  readonly onMade: (roleId: RoleId) => void
}

export function TemplateSheet({ templates, like, rename = false, onClose, onMade }: TemplateSheetProps) {
  const notices = useNotices()
  const commands = useTemplateCommands()
  const [base, setBase] = useState<AccessTemplate | null>(like)
  const [name, setName] = useState(rename ? (like?.role.name ?? '') : '')
  const isPending = commands.create.isPending || commands.rename.isPending
  const ready = name.trim() !== '' && base !== null && !isPending && !(rename && name.trim() === base.role.name)
  const submit = async () => {
    if (!ready || base === null) return
    const result = rename ? await commands.rename.run({ role: base.role, name }) : await commands.create.run({ name, like: base })
    if (!result.ok) {
      notices.fail(result.error)
      return
    }
    onClose()
    if (rename) notices.say(t('access.edit.saved'))
    else onMade(result.value.id)
  }
  return (
    <FormSheet label={t(rename ? 'access.edit.rename' : 'access.newTemplate')} onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          void submit()
        }}
        className="flex flex-col gap-md"
      >
        {rename ? null : (
          <>
            <p className="px-md text-body font-semibold text-text-muted">{t('access.edit.basedOn')}</p>
            <ChoiceCapsules
              label={t('access.edit.basedOn')}
              choices={templates.map(({ role }) => ({ id: role.id, name: role.name }))}
              value={base?.role.id ?? null}
              onChange={(id) => {
                setBase(templates.find((template) => template.role.id === id) ?? null)
              }}
            />
          </>
        )}
        <div className="flex items-center gap-sm">
          <TextField
            aria-label={t('access.edit.name')}
            value={name}
            onChange={(value) => {
              setName(value.slice(0, MAX))
            }}
            autoFocus
            className="min-w-none flex-1"
          >
            <Input name="name" autoComplete="off" placeholder={t('access.edit.name')} className="h-tab w-full min-w-none rounded-full bg-inner px-lg text-input text-text outline-focus placeholder:text-text-muted data-focused:outline-2" />
          </TextField>
          <RoundSend label={t('access.edit.save')} isDisabled={!ready}>
            <Check aria-hidden size={ICON} strokeWidth={2.6} />
          </RoundSend>
        </div>
      </form>
    </FormSheet>
  )
}
