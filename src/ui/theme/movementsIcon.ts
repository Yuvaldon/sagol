import { createLucideIcon } from 'lucide-react'

/** The movements (D-553): one day under another, each with what is on it, and a shorter line between them. It reads from right to left, as the list does. */
export const MovementsIcon = createLucideIcon('movements', [
  ['circle', { cx: '18.5', cy: '5.5', r: '2.5', key: 'day' }],
  ['circle', { cx: '18.5', cy: '18.5', r: '2.5', key: 'next' }],
  ['path', { d: 'M18.5 8v8', key: 'line' }],
  ['path', { d: 'M3 5.5h9', key: 'row' }],
  ['path', { d: 'M6.5 12H12', key: 'short' }],
  ['path', { d: 'M3 18.5h9', key: 'row-next' }],
])
