import { t } from '@i18n'
import { Check } from 'lucide-react'
import { Radio, RadioGroup } from 'react-aria-components'
import { useBoardView, viewMeta } from './views'

const ICON = 20

/** The views of the board at the top of a phone's options (D-511, G8), each by its icon and name; a pick closes the menu. */
export function ViewChoices({ onChosen }: { readonly onChosen: () => void }) {
  const { view, views, select } = useBoardView()
  return (
    <RadioGroup
      aria-label={t('workspace.view')}
      value={view}
      onChange={(key) => {
        const picked = views.find((candidate) => candidate === key)
        if (picked !== undefined) select(picked)
        onChosen()
      }}
      className="flex flex-col"
    >
      {views.map((id) => {
        const { Icon, labelKey } = viewMeta(id)
        return (
          <Radio
            key={id}
            value={id}
            className="group flex min-h-touch cursor-pointer items-center gap-md rounded-control px-md text-body text-text outline-focus -outline-offset-2 data-focus-visible:outline-2 data-hovered:bg-inner data-pressed:bg-inner data-selected:font-bold"
          >
            <Icon aria-hidden size={ICON} className="shrink-0" />
            <span className="min-w-none flex-1 truncate">{t(labelKey)}</span>
            <Check aria-hidden size={ICON} className="hidden shrink-0 group-data-selected:block" />
          </Radio>
        )
      })}
    </RadioGroup>
  )
}
