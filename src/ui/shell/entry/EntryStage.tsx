import type { ReactNode } from 'react'
import { Bison } from '../../kit/Bison'
import { useDeviceAppearance } from '../appearance'

// The ground of the first entry (D-548): the emblem alone, which comes into focus, rises to make room for a question, stands over
// the word that the request waits, and leaves out of focus into the app.

export type EntryScene = 'alone' | 'home' | 'ask' | 'wait'

export function EntryStage({ scene, children = null }: { readonly scene: EntryScene; readonly children?: ReactNode }) {
  useDeviceAppearance()
  return (
    <main data-scene={scene} className="entry-stage h-dvh w-full text-text">
      <div aria-hidden className="entry-light" />
      <div aria-hidden className="entry-emblem">
        <div className="entry-focus">
          <Bison look="living" />
        </div>
      </div>
      <div className="relative z-1 mx-auto h-full max-w-drawer">{children}</div>
    </main>
  )
}
