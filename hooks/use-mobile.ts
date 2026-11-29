import * as React from 'react'

const MOBILE_BREAKPOINT = 768
const QUERY = `(max-width: ${MOBILE_BREAKPOINT - 1}px)`

/**
 * Whether the viewport is phone-sized, read from the same media query the CSS uses.
 *
 * Not `window.innerWidth`: on a phone that is the layout viewport, which grows to fit content that overflows it.
 * The first render is the desktop layout (the server can't know the width), that layout overflows a phone screen,
 * and innerWidth then reported ~1000px — so the editor never switched to its phone layout.
 */
export function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState<boolean | undefined>(undefined)

  React.useEffect(() => {
    const mql = window.matchMedia(QUERY)
    const onChange = () => setIsMobile(mql.matches)
    mql.addEventListener('change', onChange)
    setIsMobile(mql.matches)
    return () => mql.removeEventListener('change', onChange)
  }, [])

  return !!isMobile
}
