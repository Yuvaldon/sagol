import { usePeopleLists } from '@logic'
import { SearchLine } from '../../kit/SearchLine'
import { useShellChrome } from '../chrome'
import { searchLabel } from './searchLabel'

// The capsule of the lists (D-541): the field that searches the one in sight, in the very place and size of the capsule that
// adds over the calendar. The words stay as the title changes.

export function SearchCapsule({ className }: { readonly className: string }) {
  const { query, seek, searched, toTop } = useShellChrome()
  const { shown } = usePeopleLists()
  if (!searched) return null
  return (
    <SearchLine
      label={searchLabel(shown)}
      value={query}
      onChange={(next) => {
        seek(next)
        // What is found stands at the top of the list.
        toTop()
      }}
      className={`${className} glass-bar pointer-events-auto`}
    />
  )
}
