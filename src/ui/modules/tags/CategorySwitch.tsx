import type { TagCategory } from '@contracts'
import { Segmented } from '../../primitives/Segmented'

/** Which of the unit's tag categories, by their own names and order (D-546): the same switch where a tag is made and where tags are chosen. */
export function CategorySwitch({
  categories,
  value,
  onChange,
}: {
  readonly categories: readonly TagCategory[]
  readonly value: TagCategory['id'] | null
  readonly onChange: (category: TagCategory) => void
}) {
  return (
    <Segmented<string>
      labelKey="tags.category"
      wide
      options={categories.map((category) => ({ id: category.id, label: { text: category.name } }))}
      value={value ?? ''}
      onChange={(id) => {
        const category = categories.find((candidate) => candidate.id === id)
        if (category !== undefined) onChange(category)
      }}
    />
  )
}
