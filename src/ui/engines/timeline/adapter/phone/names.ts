import type { Soldier } from '@contracts'
import { fullName } from '@logic'
import { useLayoutEffect, useMemo, useState } from 'react'
import { longestName, namesWidth, shortName } from '../../core/fit'

// The names of a phone's timeline (D-511, S7): all of one size, and the column as wide as the longest of them on this
// very screen. A name past a third of the screen keeps its first name whole and its family name by its first letter.

export interface RowNames {
  /** The column's width, in pixels. */
  readonly px: number
  /** What a soldier's row shows. */
  readonly of: (soldier: Soldier) => string
}

function measure(element: HTMLElement): ((text: string) => number) | null {
  const context = typeof CanvasRenderingContext2D === 'undefined' ? null : document.createElement('canvas').getContext('2d')
  if (context === null) return null
  const { fontWeight, fontSize, fontFamily } = getComputedStyle(element)
  context.font = `${fontWeight} ${fontSize} ${fontFamily}`
  return (text) => Math.ceil(context.measureText(text).width)
}

/** `most` is how many days the board may show beside them. Measured in the font of `sample`, again once the fonts are in and when the screen's width changes. */
export function useRowNames(sample: HTMLElement | null, soldiers: readonly Soldier[], screenPx: number, most: number): RowNames {
  const [fonts, setFonts] = useState(0)
  useLayoutEffect(() => {
    if (!('fonts' in document)) return undefined
    let live = true
    void document.fonts.ready.then(() => {
      if (live) setFonts((count) => count + 1)
    })
    return () => {
      live = false
    }
  }, [])
  const names = useMemo(() => {
    // The fonts are read once they are in: the count only asks for it again.
    void fonts
    const widthOf = sample === null || screenPx === 0 ? null : measure(sample)
    const short = new Set<string>()
    if (widthOf === null) return { px: namesWidth([], screenPx, most), short }
    const longest = longestName(screenPx, most)
    const widths = soldiers.map((soldier) => {
      const whole = widthOf(fullName(soldier))
      if (whole <= longest) return whole
      short.add(soldier.id)
      return widthOf(shortName(soldier.first_name, soldier.last_name))
    })
    return { px: Math.ceil(namesWidth(widths, screenPx, most)), short }
  }, [sample, soldiers, screenPx, most, fonts])
  return { px: names.px, of: (soldier) => (names.short.has(soldier.id) ? shortName(soldier.first_name, soldier.last_name) : fullName(soldier)) }
}
