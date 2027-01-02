import { isTagIconKey, type TagIconKey } from '@config'
import type { I18nKey } from '@i18n'
import {
  Baby,
  BookOpen,
  Briefcase,
  BriefcaseMedical,
  Cake,
  Car,
  Compass,
  createLucideIcon,
  Dog,
  Drone,
  Dumbbell,
  Flame,
  Flower,
  Footprints,
  Gem,
  GraduationCap,
  Headphones,
  Heart,
  House,
  Landmark,
  Languages,
  Moon,
  Package,
  Plane,
  Radio,
  Scale,
  Star,
  Stethoscope,
  Truck,
  Users,
  Wrench,
  type LucideIcon,
} from 'lucide-react'

// What a tag's icon key looks like and how it is read aloud (D-546). Most are lucide's. Binoculars, the steering wheel, the
// helmet and the rank are of Tabler Icons (MIT License, Copyright (c) 2020-2025 Paweł Kuna), and the weapons are our own
// drawings in the same line, since no icon set holds them.

type Shapes = Parameters<typeof createLucideIcon>[1]

const path = (key: string, d: string): Shapes[number] => ['path', { d, key }]

const Rifle = createLucideIcon('Rifle', [
  path('1', 'M22 9.5H8.5V13h7l6.5 2.5z'),
  path('2', 'M8.5 11H2'),
  path('3', 'M4 11V9'),
  path('4', 'M11.5 13l-1.2 4.5h2.6L14 13'),
  path('5', 'M16.5 13.4l1 3.6'),
])
const SniperRifle = createLucideIcon('SniperRifle', [
  path('1', 'M22 11h-9v3h4l5 2.2z'),
  path('2', 'M13 12.3H1.5'),
  path('3', 'M12 7.5h7'),
  path('4', 'M14 7.5V11M17.5 7.5V11'),
  path('5', 'M6.5 12.3L4.5 18M6.5 12.3l2 5.7'),
])
const MachineGun = createLucideIcon('MachineGun', [
  path('1', 'M22 8.5h-4l-1.5-1H8V12h9l5 2.5z'),
  path('2', 'M8 9.7H1.5'),
  path('3', 'M4.8 9.7L3 17M4.8 9.7L6.8 17'),
  ['rect', { x: '10', y: '12', width: '5', height: '5.5', rx: '1', key: '4' }],
  path('5', 'M18 12.6l.8 3.9'),
])
const Launcher = createLucideIcon('Launcher', [
  ['rect', { x: '2', y: '8', width: '20', height: '5', rx: '1.2', key: '1' }],
  path('2', 'M6.5 8v5M18 8v5'),
  path('3', 'M10 13l-.7 4.5M14.5 13v3'),
  path('4', 'M10.5 8V5.5h2.5'),
])
const Grenade = createLucideIcon('Grenade', [
  ['circle', { cx: '11', cy: '15', r: '6.5', key: '1' }],
  path('2', 'M9 8.7V5h4v3.7'),
  path('3', 'M13 5h3.5l2.5 6'),
  ['circle', { cx: '6', cy: '5', r: '2', key: '4' }],
  path('5', 'M8 5h1'),
])
const Pistol = createLucideIcon('Pistol', [path('1', 'M2.5 6.5H21V11h-8.5l-.9 2.7H8'), path('2', 'M2.5 6.5V11h1.8L3 18.5h4.5L9 11h3.5')])
const Binoculars = createLucideIcon('Binoculars', [
  path('1', 'M7 16m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0'),
  path('2', 'M17 16m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0'),
  path('3', 'M16.346 9.17l-.729 -1.261c-.16 -.248 -1.056 -.203 -1.117 .091l-.177 1.38'),
  path('4', 'M19.761 14.813l-2.84 -5.133c-.189 -.31 -.592 -.68 -1.421 -.68c-.828 0 -1.5 .448 -1.5 1v6'),
  path('5', 'M7.654 9.17l.729 -1.261c.16 -.249 1.056 -.203 1.117 .091l.177 1.38'),
  path('6', 'M4.239 14.813l2.84 -5.133c.189 -.31 .592 -.68 1.421 -.68c.828 0 1.5 .448 1.5 1v6'),
  ['rect', { width: '4', height: '2', x: '10', y: '12', key: '7' }],
])
const SteeringWheel = createLucideIcon('SteeringWheel', [
  path('1', 'M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0'),
  path('2', 'M12 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0'),
  path('3', 'M12 14l0 7'),
  path('4', 'M10 12l-6.75 -2'),
  path('5', 'M14 12l6.75 -2'),
])
const Helmet = createLucideIcon('Helmet', [
  path('1', 'M12 4a9 9 0 0 1 5.656 16h-11.312a9 9 0 0 1 5.656 -16z'),
  path('2', 'M20 9h-8.8a1 1 0 0 0 -.968 1.246c.507 2 1.596 3.418 3.268 4.254c2 1 4.333 1.5 7 1.5'),
])
const MilitaryRank = createLucideIcon('MilitaryRank', [
  path('1', 'M18 7v12a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2v-12l6 -4z'),
  path('2', 'M10 13l2 -1l2 1'),
  path('3', 'M10 17l2 -1l2 1'),
  path('4', 'M10 9l2 -1l2 1'),
])

export interface TagGlyph {
  readonly Icon: LucideIcon
  readonly labelKey: I18nKey
  /** A weapon is long and low, so it is drawn larger to weigh as the others do. */
  readonly long?: boolean
}

export const TAG_GLYPHS: Readonly<Record<TagIconKey, TagGlyph>> = {
  rifle: { Icon: Rifle, labelKey: 'tagIcons.rifle', long: true },
  sniper_rifle: { Icon: SniperRifle, labelKey: 'tagIcons.sniper_rifle', long: true },
  machine_gun: { Icon: MachineGun, labelKey: 'tagIcons.machine_gun', long: true },
  launcher: { Icon: Launcher, labelKey: 'tagIcons.launcher', long: true },
  grenade: { Icon: Grenade, labelKey: 'tagIcons.grenade' },
  pistol: { Icon: Pistol, labelKey: 'tagIcons.pistol', long: true },
  binoculars: { Icon: Binoculars, labelKey: 'tagIcons.binoculars' },
  drone: { Icon: Drone, labelKey: 'tagIcons.drone' },
  radio: { Icon: Radio, labelKey: 'tagIcons.radio' },
  medic: { Icon: BriefcaseMedical, labelKey: 'tagIcons.medic' },
  steering_wheel: { Icon: SteeringWheel, labelKey: 'tagIcons.steering_wheel' },
  truck: { Icon: Truck, labelKey: 'tagIcons.truck' },
  compass: { Icon: Compass, labelKey: 'tagIcons.compass' },
  footprints: { Icon: Footprints, labelKey: 'tagIcons.footprints' },
  helmet: { Icon: Helmet, labelKey: 'tagIcons.helmet' },
  rank: { Icon: MilitaryRank, labelKey: 'tagIcons.rank' },
  night: { Icon: Moon, labelKey: 'tagIcons.night' },
  supplies: { Icon: Package, labelKey: 'tagIcons.supplies' },
  wrench: { Icon: Wrench, labelKey: 'tagIcons.wrench' },
  fire: { Icon: Flame, labelKey: 'tagIcons.fire' },
  studies: { Icon: GraduationCap, labelKey: 'tagIcons.studies' },
  ring: { Icon: Gem, labelKey: 'tagIcons.ring' },
  baby: { Icon: Baby, labelKey: 'tagIcons.baby' },
  heart: { Icon: Heart, labelKey: 'tagIcons.heart' },
  family: { Icon: Users, labelKey: 'tagIcons.family' },
  work: { Icon: Briefcase, labelKey: 'tagIcons.work' },
  house: { Icon: House, labelKey: 'tagIcons.house' },
  car: { Icon: Car, labelKey: 'tagIcons.car' },
  plane: { Icon: Plane, labelKey: 'tagIcons.plane' },
  stethoscope: { Icon: Stethoscope, labelKey: 'tagIcons.stethoscope' },
  cake: { Icon: Cake, labelKey: 'tagIcons.cake' },
  book: { Icon: BookOpen, labelKey: 'tagIcons.book' },
  scales: { Icon: Scale, labelKey: 'tagIcons.scales' },
  bank: { Icon: Landmark, labelKey: 'tagIcons.bank' },
  flower: { Icon: Flower, labelKey: 'tagIcons.flower' },
  languages: { Icon: Languages, labelKey: 'tagIcons.languages' },
  dog: { Icon: Dog, labelKey: 'tagIcons.dog' },
  training: { Icon: Dumbbell, labelKey: 'tagIcons.training' },
  music: { Icon: Headphones, labelKey: 'tagIcons.music' },
  star: { Icon: Star, labelKey: 'tagIcons.star' },
}

/** The glyph of a stored key. NULL without one, or for a key the list no longer holds. */
export function tagGlyphOf(key: string | null): TagGlyph | null {
  return key !== null && isTagIconKey(key) ? TAG_GLYPHS[key] : null
}
