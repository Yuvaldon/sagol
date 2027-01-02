import { useBoardFilters } from '@logic'
import { ChosenRow } from '../kit/ChosenRow'
import { useScreens } from '../shell/screens/screens'
import { useChoiceRows } from './choiceRows'
import { useOrderRows } from './orderRows'

// What a board is asked to show, and how it is ordered, under its head (D-558, D-577). Where the builder is out of sight
// alone: with it, the conditions are its own rows.

export function ChosenConditions({ phone }: { readonly phone: boolean }) {
  const ordered = useOrderRows(phone)
  const choices = useChoiceRows()
  const { startOver } = useBoardFilters()
  const screens = useScreens()
  // One soldier's calendar shows them whatever the conditions say (D-536).
  if (screens !== null && screens.whose.person !== null) return null
  return <ChosenRow rows={[...choices, ...ordered]} onClear={startOver} className="px-md pb-sm" />
}
