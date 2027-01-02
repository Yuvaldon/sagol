import { isPaletteKey, type PaletteKey } from '../palette'

// How a tag looks (D-546): its color and the icons it may take come from its category, never from the tag. A category's color
// key gives one of two quiet looks, and each look has its own set of icons, in the order they are offered.

export const TAG_LOOKS = ['steel', 'sand'] as const
export type TagLook = (typeof TAG_LOOKS)[number]

const LOOK_OF_COLOR: Readonly<Record<PaletteKey, TagLook>> = {
  red: 'sand',
  orange: 'sand',
  amber: 'sand',
  lime: 'sand',
  pink: 'sand',
  green: 'steel',
  teal: 'steel',
  cyan: 'steel',
  blue: 'steel',
  indigo: 'steel',
  purple: 'steel',
  gray: 'steel',
}

/** The look a category's color gives its tags; the first one for a key the palette no longer holds. */
export function tagLookOf(color: string | null): TagLook {
  return color !== null && isPaletteKey(color) ? LOOK_OF_COLOR[color] : 'steel'
}

export const TAG_ICONS = {
  steel: [
    'rifle',
    'sniper_rifle',
    'machine_gun',
    'launcher',
    'grenade',
    'pistol',
    'binoculars',
    'drone',
    'radio',
    'medic',
    'steering_wheel',
    'truck',
    'compass',
    'footprints',
    'helmet',
    'rank',
    'night',
    'supplies',
    'wrench',
    'fire',
  ],
  sand: [
    'studies',
    'ring',
    'baby',
    'heart',
    'family',
    'work',
    'house',
    'car',
    'plane',
    'stethoscope',
    'cake',
    'book',
    'scales',
    'bank',
    'flower',
    'languages',
    'dog',
    'training',
    'music',
    'star',
  ],
} as const satisfies Readonly<Record<TagLook, readonly string[]>>

export type TagIconKey = (typeof TAG_ICONS)[TagLook][number]

const KNOWN: ReadonlySet<string> = new Set<string>([...TAG_ICONS.steel, ...TAG_ICONS.sand])

/** The closed list of `icon_key` values a tag can take. */
export function isTagIconKey(value: string): value is TagIconKey {
  return KNOWN.has(value)
}
