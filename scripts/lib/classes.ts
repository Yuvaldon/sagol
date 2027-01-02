// Which class names mean something: the theme is read as Tailwind reads it, so a class that nobody defined is found before it
// silently does nothing (D-584).
import { __unstable__loadDesignSystem as loadDesignSystem } from 'tailwindcss'
import { dirname, join } from 'node:path'
import { existsSync, readFileSync } from 'node:fs'
import { listFiles, readSource, ROOT } from './source.ts'

const THEME = 'src/ui/theme/tailwind.css'
/** Names that only mark an element for a variant (`group-data-...`). */
const MARKER = /^(?:group|peer)(?:\/[\w-]+)?$/

function stylesheet(id: string, base: string): { path: string; base: string; content: string } {
  const path = id === 'tailwindcss' ? join(ROOT, 'node_modules/tailwindcss/index.css') : join(base, id)
  // A font's own sheet defines no class.
  const content = existsSync(path) && path.endsWith('.css') ? readFileSync(path, 'utf8') : ''
  return { path, base: dirname(path), content }
}

const design = await loadDesignSystem(readSource(THEME), {
  base: join(ROOT, dirname(THEME)),
  loadStylesheet: (id, base) => Promise.resolve(stylesheet(id, base)),
})

/** Plain classes of the theme's own sheets, which no utility names. */
const PLAIN = new Set(listFiles('src', ['.css']).flatMap((file) => [...readSource(file).matchAll(/\.([a-z][\w-]*)/g)].map(([, name]) => name ?? '')))

/** The tokens among `tokens` that no utility, variant or sheet defines. */
export function undefinedClasses(tokens: readonly string[]): readonly string[] {
  const css = design.candidatesToCss([...tokens])
  return tokens.filter((token, index) => css[index] === null && !MARKER.test(token) && !PLAIN.has(token))
}
