import { ViewTransition } from 'react'

/**
 * Re-mounts on every navigation. The page content crossfades through the View Transitions API (see the
 * `.page-*` rules in globals.css) while the nav stays put; browsers without support fall back to the CSS
 * entrance on `.page-in`.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page-enter" exit="page-exit" default="none">
      <div className="page-in">{children}</div>
    </ViewTransition>
  )
}
