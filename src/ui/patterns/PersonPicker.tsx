import type { Soldier } from '@contracts'
import { t, type I18nKey } from '@i18n'
import { fullName, matchesName } from '@logic'
import { OnePicker } from './OnePicker'

// One person chosen from the unit (D-549).

export interface PersonPickerProps {
  readonly titleKey: I18nKey
  readonly people: readonly Soldier[]
  readonly onPick: (person: Soldier) => void
  readonly onClose: () => void
}

export function PersonPicker({ titleKey, people, onPick, onClose }: PersonPickerProps) {
  return <OnePicker title={t(titleKey)} items={people} keyOf={(person) => person.id} nameOf={fullName} matches={matchesName} onPick={onPick} onClose={onClose} />
}
