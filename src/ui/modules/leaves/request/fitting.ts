/**
 * How many capsules of a line fit whole in `room` (D-544): all of them, or as many as leave place for the one that shows the
 * rest. One at least, whatever its width.
 */
export function fitting(widths: readonly number[], more: number, room: number, gap: number): number {
  const through = widths.reduce<number[]>((ends, width) => [...ends, (ends.at(-1) ?? -gap) + gap + width], [])
  if ((through.at(-1) ?? 0) <= room) return widths.length
  return Math.max(1, through.filter((end) => end + gap + more <= room).length)
}
