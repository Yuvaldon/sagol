import { CHANGE_FEED_CHANNEL, INDEXED_DB_NAME } from '@config'
import type { IdentitySource, TimeSource, ViewAsSource } from '@contracts'
import { createChangeFeed } from './changes'
import { createAdapterCore, type LocalDataAdapter } from './core'
import { anyClaimant, type OfferedSheet } from './dependencies'
import { openDatabase, type RotationLeaveNames } from './database'

export type { LocalDataAdapter } from './core'

export interface LocalAdapterDependencies {
  readonly identity: IdentitySource
  readonly time: TimeSource
  /** The built-in leave group's names for the organizations the device holds from before (D-347). */
  readonly rotationLeave: RotationLeaveNames
  /** Offers looking at the app as another soldier (D-507). */
  readonly viewAs?: ViewAsSource
  /** The company's sheet (D-600): given in tests alone, as no browser can run the sync. */
  readonly sheet?: OfferedSheet
}

/** Store names. Tests give each test its own. */
export interface LocalAdapterNames {
  readonly database: string
  readonly channel: string
}

const DEFAULT_NAMES: LocalAdapterNames = { database: INDEXED_DB_NAME, channel: CHANGE_FEED_CHANNEL }

export function createLocalDataAdapter(
  { identity, time, rotationLeave, viewAs, sheet }: LocalAdapterDependencies,
  names: LocalAdapterNames = DEFAULT_NAMES,
): LocalDataAdapter {
  return createAdapterCore({
    database: openDatabase(names.database, time, rotationLeave),
    identity,
    time,
    changes: createChangeFeed(names.channel),
    claimant: anyClaimant,
    ...(viewAs === undefined ? {} : { viewAs }),
    ...(sheet === undefined ? {} : { sheet }),
  })
}

