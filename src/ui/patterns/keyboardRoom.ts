import { useEffect, useState } from 'react'

/**
 * How much of the bottom of the page the screen's keyboard hides, in pixels: a phone lays it over the page and does not
 * shrink it, so what must be seen while one types stands this much higher (D-536). 0 with no keyboard.
 */
export function useKeyboardRoom(): number {
  const [room, setRoom] = useState(0)
  useEffect(() => {
    const seen = window.visualViewport
    if (seen === null) return undefined
    const measure = () => {
      setRoom(Math.max(0, Math.round(document.documentElement.clientHeight - seen.offsetTop - seen.height)))
    }
    measure()
    seen.addEventListener('resize', measure)
    seen.addEventListener('scroll', measure)
    return () => {
      seen.removeEventListener('resize', measure)
      seen.removeEventListener('scroll', measure)
    }
  }, [])
  return room
}
