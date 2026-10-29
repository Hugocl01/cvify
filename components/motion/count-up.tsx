'use client'

import { animate, useInView, useReducedMotion } from 'motion/react'
import { useEffect, useRef } from 'react'

const format = (value: number, suffix: string) => `${Math.round(value)}${suffix}`

/**
 * Number that counts up from 0 the first time it scrolls into view, and always ends on exactly `to`.
 *
 * The final value is what the server renders (so it is right without JavaScript, for search engines
 * and under reduced motion). Screen readers get the final value only, not every step of the count.
 */
export function CountUp({ to, className, suffix = '' }: { to: number; className?: string; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.6 })
  const reduce = useReducedMotion()

  useEffect(() => {
    const el = ref.current
    if (!el || !inView || reduce) return
    const controls = animate(0, to, {
      duration: 1.4,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (value) => {
        el.textContent = format(value, suffix)
      },
    })
    return () => {
      controls.stop()
      // If the animation is interrupted (the number changed, or the component unmounts mid-count),
      // never leave a half-way value on screen.
      el.textContent = format(to, suffix)
    }
  }, [inView, reduce, to, suffix])

  return (
    <>
      <span ref={ref} aria-hidden className={className}>
        {format(to, suffix)}
      </span>
      <span className="sr-only">{format(to, suffix)}</span>
    </>
  )
}
