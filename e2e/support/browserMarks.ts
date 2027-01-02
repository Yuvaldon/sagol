import { expect, type Page } from '@playwright/test'

/**
 * Nothing in sight is drawn by the browser in the app's place (D-584): no bar on what scrolls under a finger and a thin one
 * beside a mouse, no list or date picker of its own, no grip, no marking of a control that is pressed or held.
 */
export async function expectNothingOfTheBrowser(page: Page): Promise<void> {
  const found = await page.evaluate(() => {
    const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches
    const found: string[] = []
    for (const element of document.querySelectorAll<HTMLElement>('body, body *')) {
      const box = element.getBoundingClientRect()
      if (box.width < 2 || box.height < 2) continue
      const style = getComputedStyle(element)
      const say = (what: string) => found.push(`${what}: ${element.tagName} .${String(element.className).slice(0, 80)}`)
      const scrolls = (overflow: string, room: number) => (overflow === 'auto' || overflow === 'scroll') && room > 1
      const down = scrolls(style.overflowY, element.scrollHeight - element.clientHeight)
      const sideways = scrolls(style.overflowX, element.scrollWidth - element.clientWidth)
      if ((down || sideways) && style.scrollbarWidth !== 'none' && !(mouse && style.scrollbarWidth === 'thin')) say('a scrollbar')
      if (element.matches('select, input[type="date"], input[type="time"], input[type="month"], input[type="week"], input[type="datetime-local"], input[type="number"], input[type="color"]')) say('a control of the browser')
      if (element.matches('textarea') && style.resize !== 'none') say('a grip')
      if (element.matches('button, [role="button"], [role="tab"], label') && style.userSelect !== 'none') say('words that can be marked')
      if (style.getPropertyValue('-webkit-tap-highlight-color') !== 'rgba(0, 0, 0, 0)') say('the light of a tap')
    }
    return found
  })
  expect(found).toEqual([])
}
