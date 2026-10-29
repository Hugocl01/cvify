import type { CSSProperties, ReactNode } from 'react'

const delay = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties

/** Title block shared by the gallery, dashboard and other inner pages (CSS-only entry, plays before hydration). */
export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow?: string
  title: string
  subtitle?: string
  actions?: ReactNode
}) {
  return (
    <div className="relative mb-10 flex flex-wrap items-end justify-between gap-6">
      <div aria-hidden className="pointer-events-none absolute -left-20 -top-24 -z-10 size-72 rounded-full bg-brand/10 blur-3xl" />
      <div>
        {eyebrow && <p className="eyebrow chrome-in mb-3">{eyebrow}</p>}
        <h1 style={delay(50)} className="rise-blur font-editorial mb-2 text-3xl tracking-[-0.03em] md:text-[40px] md:leading-[1.1]">
          {title}
        </h1>
        {subtitle && (
          <p style={delay(180)} className="chrome-in max-w-lg text-[15px] text-muted-foreground">
            {subtitle}
          </p>
        )}
      </div>
      {actions && (
        <div style={delay(250)} className="chrome-in">
          {actions}
        </div>
      )}
    </div>
  )
}
