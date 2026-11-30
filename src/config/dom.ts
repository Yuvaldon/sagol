export const DOM = {
  rootElementId: 'root',
  /**
   * What keeps a finger to itself on a surface a finger drags (D-500): what is typed into, a slider, or an element that
   * asks for it with `data-sheet-drag="off"`.
   */
  keepsFinger: 'input, textarea, select, [contenteditable="true"], [role="slider"], [data-sheet-drag="off"]',
} as const
