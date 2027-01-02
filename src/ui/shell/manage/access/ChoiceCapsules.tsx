import { Radio, RadioGroup } from 'react-aria-components'

// One of a few names in a line of capsules, as the kinds of a request are chosen (D-544): it goes on past the edge where there are many.

export interface ChoiceCapsulesProps {
  readonly label: string
  readonly choices: readonly { readonly id: string; readonly name: string }[]
  readonly value: string | null
  readonly onChange: (id: string) => void
}

export function ChoiceCapsules({ label, choices, value, onChange }: ChoiceCapsulesProps) {
  return (
    <RadioGroup aria-label={label} value={value} onChange={onChange} orientation="horizontal" className="no-bar -mx-md flex gap-xs overflow-x-auto px-md py-2xs">
      {choices.map(({ id, name }) => (
        <Radio
          key={id}
          value={id}
          className="inline-flex h-bar shrink-0 cursor-pointer items-center rounded-full bg-inner px-lg text-body font-semibold text-text outline-focus -outline-offset-2 data-focus-visible:outline-2 data-selected:bg-action-solid data-selected:text-on-action"
        >
          {name}
        </Radio>
      ))}
    </RadioGroup>
  )
}
