import { PAGE_PARENTS } from '@config'
import type { ShellPlace } from '@logic'
import { createContext, useState } from 'react'

// How a page comes into sight (D-525): one that opens over another comes in from the end side, and going back brings the
// one under it from the start side. Moving between destinations has no motion: they stand side by side in the bar.

export type PageMotion = 'in' | 'back' | null

export const PageMotionContext = createContext<PageMotion>(null)

type Place = Pick<ShellPlace, 'tab' | 'page' | 'request'>

/** How deep a page lies: a destination, a page over it, and a page over that one or one a notification led to. */
function depthOf({ page, request }: Place): number {
  if (page === null) return 0
  return request !== null || PAGE_PARENTS[page] !== undefined ? 2 : 1
}

export function motionBetween(from: Place, to: Place): PageMotion {
  const across = from.tab !== to.tab && from.request === null && to.request === null
  const deeper = depthOf(to) - depthOf(from)
  if (across || deeper === 0) return null
  return deeper > 0 ? 'in' : 'back'
}

/** The motion of the page now in sight, by the one before it. */
export function usePageMotion({ tab, page, request }: Place): PageMotion {
  const [last, setLast] = useState<{ readonly place: Place; readonly motion: PageMotion }>({ place: { tab, page, request }, motion: null })
  const { place } = last
  if (place.tab === tab && place.page === page && place.request === request) return last.motion
  const motion = motionBetween(place, { tab, page, request })
  setLast({ place: { tab, page, request }, motion })
  return motion
}
