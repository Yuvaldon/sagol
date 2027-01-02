import { DEVICE_KEYS, FEATURE_IDS, WHOLE_DEVICE } from '@config'
import {
  Appearance,
  SoldierPreferences,
  type Result,
  type SoldierPreferencesRecord,
} from '@contracts'
import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { useEffect, useMemo } from 'react'
import { QUERY_KEYS } from '../queries/client'
import { useCommand } from '../queries/command'
import { loaded, type Loaded } from '../queries/loaded'
import { unwrap } from '../queries/results'
import { usePorts } from '../runtime/context'
import { useFeature } from '../runtime/features'
import { useIsViewing } from './viewed'

// The signed-in soldier's own preferences (D-041, D-121). No row means the defaults, which the contract fills in.

interface MyPreferences {
  readonly preferences: SoldierPreferences
  /** NULL until the first save creates the row. */
  readonly version: number | null
}

function useMyPreferenceRecord(): Loaded<MyPreferences> {
  const { data } = usePorts()
  return loaded(
    useQuery({
      queryKey: QUERY_KEYS.soldierPreferences,
      queryFn: async (): Promise<MyPreferences> => {
        const record = await unwrap(data.repositories.soldier_preferences.mine())
        return { preferences: record?.preferences ?? SoldierPreferences.parse({}), version: record?.version ?? null }
      },
    }),
  )
}

export function useMyPreferences(): Loaded<SoldierPreferences> {
  const record = useMyPreferenceRecord()
  return record.status === 'ready' ? { status: 'ready', value: record.value.preferences } : record
}

/** One save at a time per client: each one reads what the previous one stored, so quick presses do not collide. */
const saving = new WeakMap<QueryClient, Promise<unknown>>()

/**
 * A change to the preferences: the fields to set, or a function of the stored preferences that answers them. A function
 * is worked out from the row as stored when its turn comes, so it never undoes an earlier save, and is how a list
 * changes (D-388): on `stale_version` it is computed again, once, over the row read afresh.
 */
export type PreferenceChange = Partial<SoldierPreferences> | ((stored: SoldierPreferences) => Partial<SoldierPreferences>)

/**
 * Saves a change over what is stored, at the stored version. Saves run in turn, each over the latest stored row, so a
 * change made while another is saving builds on it; a plain change that missed one made elsewhere answers
 * `stale_version` (D-187), and the soldier chooses again over the row as stored.
 */
export function useUpdateMyPreferences() {
  const { data } = usePorts()
  const client = useQueryClient()
  return useCommand([QUERY_KEYS.soldierPreferences], (change: PreferenceChange): Promise<Result<SoldierPreferencesRecord>> => {
    const attempt = async (stored: MyPreferences): Promise<Result<SoldierPreferencesRecord>> => {
      const changes = typeof change === 'function' ? change(stored.preferences) : change
      const result = await data.commands.accounts.updateMyPreferences({
        expected_version: stored.version,
        preferences: { ...stored.preferences, ...changes },
      })
      if (result.ok) {
        client.setQueryData<MyPreferences>(QUERY_KEYS.soldierPreferences, {
          preferences: result.value.preferences,
          version: result.value.version,
        })
      }
      return result
    }
    const save = async (): Promise<Result<SoldierPreferencesRecord>> => {
      const stored = client.getQueryData<MyPreferences>(QUERY_KEYS.soldierPreferences)
      if (stored === undefined) return { ok: false, error: { code: 'unavailable' } }
      let result = await attempt(stored)
      if (!result.ok && result.error.code === 'stale_version' && typeof change === 'function') {
        await client.refetchQueries({ queryKey: QUERY_KEYS.soldierPreferences, type: 'all' })
        const fresh = client.getQueryData<MyPreferences>(QUERY_KEYS.soldierPreferences)
        if (fresh !== undefined) result = await attempt(fresh)
      }
      // The screen shows the row as stored again, and the soldier chooses over it (D-187).
      if (!result.ok) await client.invalidateQueries({ queryKey: QUERY_KEYS.soldierPreferences })
      return result
    }
    const next = (saving.get(client) ?? Promise.resolve()).then(save, save)
    saving.set(client, next.catch(() => undefined))
    return next
  })
}

/** A preference save's answer: a failure is shown, never dropped (D-187). */
export type PreferenceSaved = Result<SoldierPreferencesRecord>

export interface AppearancePreference {
  /** As this device last showed it until the preferences are read, and the device's own where it never did (D-581). */
  readonly appearance: Appearance
  /** FALSE while the preferences cannot be read, so the choice is not offered (D-076). */
  readonly editable: boolean
  setAppearance(appearance: Appearance): Promise<PreferenceSaved>
}

/** How this device last showed the app, for what is seen before a soldier is known; the device's own where it never did (D-581). */
export function useDeviceAppearance(): Appearance {
  const { device } = usePorts()
  return useMemo(() => {
    const kept = Appearance.safeParse(device.local.read(DEVICE_KEYS.appearance, WHOLE_DEVICE))
    return kept.success ? kept.data : Appearance.enum.system
  }, [device])
}

/** The soldier's color scheme (D-181), kept in their own preferences so every device has it. */
export function useAppearance(): AppearancePreference {
  const preferences = useMyPreferences()
  const save = useUpdateMyPreferences()
  const onDevice = useDeviceAppearance()
  const value = preferences.status === 'ready' ? preferences.value : null
  return {
    appearance: value?.appearance ?? onDevice,
    editable: value !== null,
    setAppearance(appearance) {
      return save.run({ appearance })
    },
  }
}

/**
 * The appearance the workspace is shown in, kept on this device so the next opening starts in it (D-581). What is looked at
 * as another soldier is theirs, and is not kept.
 */
export function useKnownAppearance(): Appearance {
  const { device } = usePorts()
  const { appearance, editable } = useAppearance()
  const viewing = useIsViewing()
  useEffect(() => {
    if (editable && !viewing) device.local.write(DEVICE_KEYS.appearance, WHOLE_DEVICE, appearance)
  }, [device, appearance, editable, viewing])
  return appearance
}

/**
 * Whether what they enter starts as approved: their own choice where one is offered (D-121), and NULL where none is, which
 * leaves it to what they may approve (D-589).
 */
export function useApproveChoice(): boolean | null {
  const offered = useFeature(FEATURE_IDS.approveChoice)
  const preferences = useMyPreferences()
  if (!offered) return null
  return preferences.status === 'ready' && preferences.value.create_leaves_as_approved
}
