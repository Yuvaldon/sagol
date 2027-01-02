import { FEATURE_IDS, ROUTES, type RoutePath } from '@config'
import { useFeature } from '@logic'
import { useState } from 'react'
import { Bison } from '../../kit/Bison'

/**
 * The end of a first entry (D-548): as the app opens in place of the question (NULL: not known yet), the emblem goes out of focus over it and the ground
 * goes with it. It stands over every screen, takes no press, and is gone when it ends.
 */
export function EntryVeil({ place }: { readonly place: RoutePath | null }) {
  const shown = useFeature(FEATURE_IDS.twoScreens)
  const [was, setWas] = useState(place)
  const [leaving, setLeaving] = useState(false)
  // While the session is read there is no place, and the last one still counts.
  if (place !== null && was !== place) {
    setWas(place)
    setLeaving(was === ROUTES.onboarding && place === ROUTES.workspace)
  }
  if (!shown || !leaving) return null
  return (
    <div
      aria-hidden
      data-scene="alone"
      className="entry-stage entry-veil pointer-events-none fixed inset-screen z-50"
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) setLeaving(false)
      }}
    >
      <div className="entry-emblem">
        <div className="entry-focus">
          <Bison look="living" />
        </div>
      </div>
    </div>
  )
}
