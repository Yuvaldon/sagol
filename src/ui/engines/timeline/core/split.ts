// The edge between the timeline and the day that was opened on it (D-596): where a finger may bring it, and what it does once let go.
// In percent of the screen, as the day takes of it. Pure.

export interface SplitLimits {
  readonly least: number
  readonly most: number
  /** Let go under this the day closes. */
  readonly closes: number
  /** Let go over this it goes on to the dates. */
  readonly raises: number
}

/** The day under a finger that asks for `share`. */
export function dragged(share: number, { most }: SplitLimits, rises: boolean): number {
  return Math.max(0, rises ? share : Math.min(most, share))
}

/** Where the day stands once a finger let it go at `share`, or what it does instead. */
export function landed(share: number, { least, most, closes, raises }: SplitLimits, rises: boolean): 'closes' | 'raises' | { readonly share: number } {
  if (share < closes) return 'closes'
  if (rises && share > raises) return 'raises'
  return { share: Math.min(most, Math.max(least, share)) }
}
