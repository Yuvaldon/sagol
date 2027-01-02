// A dot that says how something that runs by itself stands (D-600). It always stands beside words, so the color is never alone.

const TONES = { on: 'bg-status-approved', trouble: 'bg-status-rejected', off: 'bg-toggle-off' } as const

export type DotTone = keyof typeof TONES

export function StatusDot({ tone }: { readonly tone: DotTone }) {
  return <span aria-hidden className={`size-dot shrink-0 rounded-full ${TONES[tone]}`} />
}
