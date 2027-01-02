import type { LeaveType, LeaveTypeId } from '@contracts'
import { t } from '@i18n'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Button as AriaButton, Radio, RadioGroup } from 'react-aria-components'
import { fitting } from './fitting'

// What kind of request it is, in one line however many kinds there are (D-544): as many as fit whole, the most common first,
// and "עוד", which lets the same line scroll through all of them. One chosen from the scroll moves to the head of the line, and
// so does one that is chosen as the line opens and has no room in it.

const CAPSULE = 'inline-flex h-bar shrink-0 cursor-pointer items-center rounded-full bg-inner px-lg text-body font-semibold text-text outline-focus -outline-offset-2 data-focus-visible:outline-2'

export interface TypeLineProps {
  readonly types: readonly LeaveType[]
  readonly value: LeaveTypeId | null
  readonly onChange: (id: LeaveTypeId) => void
}

export function TypeLine({ types, value, onChange }: TypeLineProps) {
  const line = useRef<HTMLDivElement>(null)
  const more = useRef<HTMLButtonElement>(null)
  /** The one moved to the head of the line. */
  const [head, setHead] = useState<LeaveTypeId | null>(null)
  const [scrolls, setScrolls] = useState(false)
  const ordered = head === null ? types : types.toSorted((a, b) => Number(b.id === head) - Number(a.id === head))
  const order = ordered.map((type) => type.id).join()
  const chosenAt = ordered.findIndex((type) => type.id === value)
  /** How many fit, of which order; none until the line is measured, before it is seen. */
  const [measured, setMeasured] = useState<{ readonly order: string; readonly count: number } | null>(null)
  const fits = measured?.order === order ? measured.count : null

  useEffect(() => {
    const element = line.current
    if (element === null) return undefined
    const resized = new ResizeObserver(() => {
      setMeasured(null)
    })
    resized.observe(element)
    return () => {
      resized.disconnect()
    }
  }, [])
  useLayoutEffect(() => {
    const element = line.current
    const last = more.current
    if (fits !== null || scrolls || element === null || last === null) return
    const widths = [...element.children].flatMap((capsule) => (capsule instanceof HTMLElement && capsule !== last ? [capsule.offsetWidth] : []))
    const gap = Number.parseFloat(getComputedStyle(element).columnGap) || 0
    const count = fitting(widths, last.offsetWidth, element.clientWidth, gap)
    if (chosenAt >= count) setHead(value)
    else setMeasured({ order, count })
  }, [fits, scrolls, order, chosenAt, value])

  if (types.length < 2) return null
  const whole = scrolls || fits === null || fits >= ordered.length
  const shown = whole ? ordered : ordered.slice(0, fits)
  return (
    <RadioGroup
      ref={line}
      aria-label={t('leaves.type')}
      value={value}
      onChange={(key) => {
        const type = types.find((one) => one.id === key)
        if (type === undefined) return
        if (scrolls) {
          setHead(type.id)
          setScrolls(false)
          line.current?.scrollTo({ left: 0 })
        }
        onChange(type.id)
      }}
      orientation="horizontal"
      className={`no-bar flex gap-xs ${scrolls ? 'overflow-x-auto' : 'overflow-hidden'}`}
    >
      {shown.map((type) => (
        <Radio key={type.id} value={type.id} className={`${CAPSULE} data-selected:bg-action-solid data-selected:text-on-action`}>
          {type.name}
        </Radio>
      ))}
      {/* Measured with the others, and gone where there is no more to show. */}
      {scrolls || (fits !== null && whole) ? null : (
        <AriaButton
          ref={more}
          onPress={() => {
            setScrolls(true)
          }}
          className={CAPSULE}
        >
          {t('request.moreTypes')}
        </AriaButton>
      )}
    </RadioGroup>
  )
}
