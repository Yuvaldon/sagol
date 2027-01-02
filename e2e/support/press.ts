import { expect, type Page } from '@playwright/test'

/** What can be pressed: a control of the interface's own library, or a plain link. */
const PRESSABLE = ['button', 'a', 'label', '[role="button"]', '[role="tab"]', '[role="option"]', '[role="menuitem"]', '[role="menuitemradio"]', '[role="radio"]'].map((one) => `${one}[data-rac]:not([data-disabled])`).join(',')

/**
 * Every control in sight, pressed: each must show it, and in a shape with round corners (D-524, D-582). The press is put on
 * each one in turn, as its library does, so a whole screen is read at once and nothing on it is acted on.
 */
export async function expectEveryPressShown(page: Page): Promise<number> {
  const { count, wrong } = await page.evaluate((pressable) => {
    const wrong: string[] = []
    let count = 0
    const name = (control: Element) => `${control.tagName} ${control.getAttribute('aria-label') ?? control.textContent.slice(0, 30)} .${control.className.slice(0, 60)}`
    for (const control of document.querySelectorAll(pressable)) {
      const box = control.getBoundingClientRect()
      const inner = control.querySelector(pressable)
      if (box.width < 2 || box.height < 2 || box.bottom < 0 || box.top > innerHeight || inner !== null) continue
      count += 1
      const before = control.getAttribute('data-pressed')
      control.setAttribute('data-pressed', 'true')
      const washed = [control, ...control.querySelectorAll('*')].filter((part) => getComputedStyle(part).backgroundImage.startsWith('linear-gradient'))
      const square = washed.filter((part) => Number.parseFloat(getComputedStyle(part).borderTopLeftRadius) < 4)
      if (before === null) control.removeAttribute('data-pressed')
      if (washed.length === 0) wrong.push(`no press: ${name(control)}`)
      else if (square.length > 0) wrong.push(`square: ${name(control)}`)
    }
    return { count, wrong }
  }, PRESSABLE)
  expect(wrong).toEqual([])
  return count
}
