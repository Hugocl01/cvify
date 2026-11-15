'use client'

import { useEffect, useState } from 'react'
import { m, useScroll, useSpring } from 'motion/react'
import { Briefcase, FileText, LayoutGrid } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Link, usePathname } from '@/i18n/routing'
import { useApplications } from '@/hooks/use-applications'
import { dueFollowUps } from '@/lib/applications'
import { LogoMark } from './logo'
import { ThemeToggle } from './theme-toggle'
import { cn } from '@/lib/utils'

/**
 * Shared top nav for pages outside the editor (landing, gallery, dashboard, applications, legal). Its width,
 * padding and height are the same on every page so it never shifts when you navigate.
 */
export function SiteNav() {
  const t = useTranslations('templateGallery')
  const tApplications = useTranslations('applications')
  const tCommon = useTranslations('common')
  const pathname = usePathname()
  const { applications } = useApplications()
  const due = applications ? dueFollowUps(applications).length : 0
  const [scrolled, setScrolled] = useState(false)
  const { scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 28, restDelta: 0.001 })

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const links = [
    { href: '/templates', label: t('navTemplates'), Icon: LayoutGrid },
    { href: '/dashboard', label: t('navDashboard'), Icon: FileText },
    { href: '/applications', label: tApplications('navLink'), Icon: Briefcase },
  ]

  return (
    <header
      style={{ viewTransitionName: 'site-header' }}
      className={cn(
        'sticky top-0 z-40 transition-[background-color,border-color,box-shadow,backdrop-filter] duration-300',
        scrolled
          ? 'border-b border-border/40 bg-background/50 shadow-[0_1px_24px_-12px_rgb(0_0_0/0.15)] backdrop-blur-2xl backdrop-saturate-150'
          : 'border-b border-transparent',
      )}
    >
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-6 sm:gap-6">
        <Link href="/" aria-label="CVify" className="group flex shrink-0 items-center gap-2.5">
          <LogoMark className="logo-settle size-6 transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:rotate-[-8deg] group-hover:scale-110" />
          <span className="font-editorial hidden text-[17px] tracking-tight sm:inline">CVify</span>
        </Link>
        <nav aria-label={tCommon('mainNavigation')} className="flex items-center gap-0.5 text-[13px] sm:gap-1">
          {links.map((link) => {
            const active = pathname === link.href
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative rounded-full px-2.5 py-1.5 transition-colors sm:px-3.5',
                  active ? 'text-foreground' : 'text-foreground/70 hover:text-foreground',
                )}
              >
                {active && (
                  <m.span
                    layoutId="nav-pill"
                    className="absolute inset-0 rounded-full bg-accent"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                  />
                )}
                {/* Below ~420px the three labels don't fit next to the logo and theme toggle: show icons, keep the names for screen readers. */}
                <link.Icon className="relative size-4 min-[420px]:hidden" aria-hidden />
                <span className="relative max-[419px]:sr-only">{link.label}</span>
                {link.href === '/applications' && due > 0 && (
                  <span className="absolute -right-0.5 -top-1 inline-grid h-4 min-w-4 place-items-center rounded-full bg-warning px-1 text-[10px] font-semibold leading-none text-warning-foreground tabular-nums" aria-hidden>
                    {due}
                  </span>
                )}
                {link.href === '/applications' && due > 0 && <span className="sr-only">{tApplications('dueBadge', { count: due })}</span>}
              </Link>
            )
          })}
          <span className="mx-1 hidden h-4 w-px bg-border sm:block" aria-hidden />
          <ThemeToggle />
        </nav>
      </div>
      <m.div
        aria-hidden
        className="absolute inset-x-0 bottom-[-1px] h-[2px] origin-left bg-brand"
        style={{ scaleX: progress }}
      />
    </header>
  )
}
