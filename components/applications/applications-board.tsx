'use client'

import { useMemo, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { AnimatePresence, LayoutGroup, m } from 'motion/react'
import { toast } from 'sonner'
import { ArrowRight, BellRing, CalendarClock, CalendarPlus, Check, ExternalLink, FileText, Mail, MoreVertical, Pencil, Plus, Trash2, Briefcase } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { CountUp } from '@/components/motion/count-up'
import { Stagger, StaggerItem } from '@/components/motion/reveal'
import { useApplications } from '@/hooks/use-applications'
import { trackEvent } from '@/lib/analytics'
import { buildFollowUpCalendar, followUpsForCalendar } from '@/lib/calendar'
import { downloadBlob } from '@/lib/document-io'
import { safeHref } from '@/lib/sanitize'
import { useSharedDocumentStore } from '@/components/document/document-store-provider'
import { useRouter } from '@/i18n/routing'
import { FOLLOW_UP_DAYS, addDays, dueFollowUps, groupByStatus, isFollowUpDue, nextStatus, statusChange, summarize, todayIso } from '@/lib/applications'
import { APPLICATION_STATUSES, type ApplicationStatus, type JobApplication } from '@/types/application'
import { ApplicationDialog, blankApplication, type ApplicationDraft } from './application-dialog'

const DOT: Record<ApplicationStatus, string> = {
  wishlist: 'bg-slate-400',
  applied: 'bg-brand',
  interview: 'bg-amber-500',
  offer: 'bg-emerald-500',
  rejected: 'bg-rose-400',
}


export function ApplicationsBoard() {
  const t = useTranslations('applications')
  const locale = useLocale()
  const router = useRouter()
  const { applications, isLoaded, add, update, remove, merge } = useApplications()
  const store = useSharedDocumentStore()
  const [dialog, setDialog] = useState<{ id: string | null; draft: ApplicationDraft } | null>(null)
  // The column a card was just moved into, so it can flash once to show where the card went.
  const [landed, setLanded] = useState<{ status: ApplicationStatus; n: number } | null>(null)

  const groups = useMemo(() => groupByStatus(applications ?? []), [applications])
  const stats = useMemo(() => summarize(applications ?? []), [applications])
  const dueCount = useMemo(() => dueFollowUps(applications ?? []).length, [applications])
  const calendarCount = useMemo(() => followUpsForCalendar(applications ?? []).length, [applications])
  const docName = (id: string) => store.documents.find((d) => d.id === id)?.name

  if (!isLoaded) {
    return (
      <div className="grid gap-3 md:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-56 rounded-2xl" />
        ))}
      </div>
    )
  }

  const openNew = (status: ApplicationStatus = 'applied') => setDialog({ id: null, draft: blankApplication(status) })
  const openEdit = (app: JobApplication) => {
    const { id, ...rest } = app
    const draft: ApplicationDraft = { company: rest.company, role: rest.role, status: rest.status, url: rest.url, date: rest.date, notes: rest.notes, followUpDate: rest.followUpDate, resumeId: rest.resumeId, letterId: rest.letterId }
    setDialog({ id, draft })
  }
  const openDocument = (id: string) => {
    store.switchDocument(id)
    router.push('/editor')
  }
  const handleSave = (draft: ApplicationDraft) => {
    if (dialog?.id) update(dialog.id, draft)
    else {
      add(draft)
      trackEvent('application_added', { status: draft.status })
    }
    setDialog(null)
  }
  const moveTo = (app: JobApplication, status: ApplicationStatus) => {
    update(app.id, statusChange(app, status))
    setLanded((current) => ({ status, n: (current?.n ?? 0) + 1 }))
  }
  const exportCalendar = () => {
    const ics = buildFollowUpCalendar(applications ?? [], {
      calendarName: t('calendar.name'),
      summary: (what) => t('calendar.summary', { what }),
      untitled: t('calendar.untitled'),
      postingLabel: t('posting'),
    })
    downloadBlob(new Blob([ics], { type: 'text/calendar;charset=utf-8' }), 'cvify-seguimientos.ics')
    trackEvent('follow_ups_exported', { count: calendarCount })
    toast.success(t('calendar.downloaded'), { description: t('calendar.downloadedHint') })
  }
  const handleRemove = (app: JobApplication) => {
    remove(app.id)
    toast(t('deleted'), { action: { label: t('undo'), onClick: () => merge([app]) } })
  }

  const statCards = [
    { label: t('stats.total'), value: stats.total },
    { label: t('stats.active'), value: stats.active },
    { label: t('stats.interviews'), value: stats.interviews },
    { label: t('stats.responseRate'), value: stats.responseRate, suffix: '%' },
  ]

  if (applications && applications.length === 0) {
    return (
      <>
        <Empty className="chrome-in mx-auto max-w-md rounded-2xl border border-dashed bg-card/50 md:p-12">
          <EmptyHeader>
            <m.div
              animate={{ y: [0, -8, 0], rotate: [-2, 2, -2] }}
              transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
              className="mb-2 grid size-16 place-items-center rounded-2xl border bg-card shadow-[var(--shadow-lift)]"
            >
              <Briefcase className="size-7 text-brand" strokeWidth={1.4} />
            </m.div>
            <EmptyTitle>{t('emptyTitle')}</EmptyTitle>
            <EmptyDescription>{t('emptyBody')}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button onClick={() => openNew()}>
              <Plus />
              {t('emptyCta')}
            </Button>
          </EmptyContent>
        </Empty>
        {dialog && (
          <ApplicationDialog key={dialog.id ?? 'new'} open onOpenChange={(o) => !o && setDialog(null)} initial={dialog.draft} isEditing={false} documents={store.documents} onSave={handleSave} />
        )}
      </>
    )
  }

  return (
    <>
      <Stagger immediate className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-4">
        {statCards.map((stat) => (
          <StaggerItem key={stat.label} className="rounded-2xl border bg-card px-4 py-3.5 shadow-[var(--shadow-lift)]">
            <p className="font-editorial text-3xl tabular-nums tracking-[-0.03em]">
              {stat.value === null ? '—' : <CountUp to={stat.value} suffix={stat.suffix} />}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">{stat.label}</p>
          </StaggerItem>
        ))}
      </Stagger>

      {calendarCount > 0 && (
        <div className="mb-4 flex justify-end">
          <Button variant="outline" size="sm" onClick={exportCalendar}>
            <CalendarPlus />
            {t('calendar.export', { count: calendarCount })}
          </Button>
        </div>
      )}

      {dueCount > 0 && (
        <div role="status" className="mb-4 flex items-center gap-2.5 rounded-xl border border-warning/30 bg-warning/10 px-4 py-2.5 text-[13px] text-warning">
          <BellRing className="size-4 shrink-0" />
          {t('dueBanner', { count: dueCount })}
        </div>
      )}

      <LayoutGroup>
        <Stagger immediate className="-mx-6 flex snap-x gap-3 overflow-x-auto px-6 pb-4 md:mx-0 md:grid md:grid-cols-5 md:overflow-visible md:px-0">
          {APPLICATION_STATUSES.map((status) => {
            const items = groups[status]
            const next = nextStatus(status)
            return (
              <StaggerItem key={status} role="region" aria-label={t(`statuses.${status}`)} className="min-w-[17rem] shrink-0 snap-start relative rounded-2xl bg-muted/50 p-2.5 md:min-w-0">
                <AnimatePresence>
                  {landed?.status === status && (
                    <m.div
                      key={landed.n}
                      aria-hidden
                      initial={{ opacity: 0.9 }}
                      animate={{ opacity: 0 }}
                      transition={{ duration: 1.1, ease: 'easeOut' }}
                      onAnimationComplete={() => setLanded((current) => (current?.n === landed.n ? null : current))}
                      className="pointer-events-none absolute inset-0 rounded-2xl bg-brand-soft ring-2 ring-brand/50"
                    />
                  )}
                </AnimatePresence>
                <header className="mb-2.5 flex items-center justify-between px-1.5 pt-1">
                  <h2 className="flex items-center gap-2 text-[13px] font-medium">
                    <span className={`size-2 rounded-full ${DOT[status]}`} />
                    {t(`statuses.${status}`)}
                    {/* Re-keyed on the count so the number slides in when a card arrives or leaves. */}
                    <m.span key={items.length} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }} className="text-xs font-normal tabular-nums text-muted-foreground">
                      {items.length}
                    </m.span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => openNew(status)}
                    aria-label={t('addIn', { status: t(`statuses.${status}`) })}
                    className="grid size-6 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground active:scale-90"
                  >
                    <Plus className="size-3.5" />
                  </button>
                </header>

                <div className="space-y-2">
                  <AnimatePresence mode="popLayout" initial={false}>
                    {items.map((app) => {
                      const link = safeHref(app.url)
                      const resumeName = docName(app.resumeId)
                      const letterName = docName(app.letterId)
                      return (
                        <m.article
                          key={app.id}
                          layout
                          layoutId={app.id}
                          initial={{ opacity: 0, scale: 0.92, y: 8 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.15 } }}
                          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                          className={`group rounded-xl border bg-card p-3 shadow-sm transition-shadow hover:shadow-md ${status === 'rejected' ? 'opacity-70' : ''}`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <button type="button" onClick={() => openEdit(app)} className="min-w-0 text-left">
                              <p className="truncate text-[13px] font-medium">{app.company || t('noCompany')}</p>
                              <p className="truncate text-xs text-muted-foreground">{app.role || t('noRole')}</p>
                            </button>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <button
                                  type="button"
                                  aria-label={t('moreOptions')}
                                  className="-mr-1 -mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-muted-foreground opacity-60 transition hover:bg-accent hover:text-foreground group-hover:opacity-100 focus-visible:opacity-100"
                                >
                                  <MoreVertical className="size-3.5" />
                                </button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => openEdit(app)}>
                                  <Pencil className="size-4" />
                                  {t('edit')}
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuLabel className="text-xs text-muted-foreground">{t('moveTo')}</DropdownMenuLabel>
                                {APPLICATION_STATUSES.filter((s) => s !== app.status).map((s) => (
                                  <DropdownMenuItem key={s} onClick={() => moveTo(app, s)}>
                                    <span className={`size-2 rounded-full ${DOT[s]}`} />
                                    {t(`statuses.${s}`)}
                                  </DropdownMenuItem>
                                ))}
                                <DropdownMenuSeparator />
                                <DropdownMenuItem variant="destructive" onClick={() => handleRemove(app)}>
                                  <Trash2 className="size-4" />
                                  {t('delete')}
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>

                          <p className="mt-2 text-[11px] tabular-nums text-muted-foreground">
                            {new Date(`${app.date}T00:00:00`).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' })}
                          </p>

                          {isFollowUpDue(app) ? (
                            <div className="mt-2 rounded-lg bg-warning/10 px-2 py-1.5 text-[11px] text-warning">
                              <p className="flex items-center gap-1 font-medium">
                                <BellRing className="size-3" />
                                {t('followUpDue')}
                              </p>
                              <div className="mt-1.5 flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => update(app.id, { followUpDate: addDays(todayIso(), FOLLOW_UP_DAYS) })}
                                  className="inline-flex items-center gap-1 rounded-md bg-warning/10 px-1.5 py-0.5 transition-colors hover:bg-warning/15"
                                >
                                  <Check className="size-3" />
                                  {t('followUpDone', { days: FOLLOW_UP_DAYS })}
                                </button>
                                <button type="button" onClick={() => update(app.id, { followUpDate: '' })} className="rounded-md px-1.5 py-0.5 underline-offset-2 hover:underline">
                                  {t('followUpClear')}
                                </button>
                              </div>
                            </div>
                          ) : (
                            app.followUpDate &&
                            (app.status === 'applied' || app.status === 'interview') && (
                              <p className="mt-1.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                                <CalendarClock className="size-3" />
                                {t('followUpOn', { date: new Date(`${app.followUpDate}T00:00:00`).toLocaleDateString(locale, { day: 'numeric', month: 'short' }) })}
                              </p>
                            )
                          )}

                          {(resumeName || letterName || link) && (
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {resumeName && (
                                <button type="button" onClick={() => openDocument(app.resumeId)} className="inline-flex max-w-full items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground transition-colors hover:text-foreground">
                                  <FileText className="size-3 shrink-0" />
                                  <span className="truncate">{resumeName}</span>
                                </button>
                              )}
                              {letterName && (
                                <button type="button" onClick={() => openDocument(app.letterId)} className="inline-flex max-w-full items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground transition-colors hover:text-foreground">
                                  <Mail className="size-3 shrink-0" />
                                  <span className="truncate">{letterName}</span>
                                </button>
                              )}
                              {link && (
                                <a href={link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground transition-colors hover:text-foreground">
                                  <ExternalLink className="size-3" />
                                  {t('posting')}
                                </a>
                              )}
                            </div>
                          )}

                          {next && (
                            <button
                              type="button"
                              onClick={() => moveTo(app, next)}
                              className="mt-2.5 flex w-full items-center justify-between rounded-lg border border-dashed px-2 py-1 text-[11px] text-muted-foreground transition-colors hover:border-brand hover:bg-brand-soft hover:text-brand active:scale-[0.98]"
                            >
                              {t('advanceTo', { status: t(`statuses.${next}`) })}
                              <ArrowRight className="size-3" />
                            </button>
                          )}
                        </m.article>
                      )
                    })}
                  </AnimatePresence>
                  {items.length === 0 && <p className="rounded-xl border border-dashed px-3 py-5 text-center text-xs text-muted-foreground">{t('columnEmpty')}</p>}
                </div>
              </StaggerItem>
            )
          })}
        </Stagger>
      </LayoutGroup>

      <Button className="mt-4" onClick={() => openNew()}>
        <Plus />
        {t('add')}
      </Button>

      {dialog && (
        <ApplicationDialog
          key={dialog.id ?? 'new'}
          open
          onOpenChange={(o) => !o && setDialog(null)}
          initial={dialog.draft}
          isEditing={dialog.id !== null}
          documents={store.documents}
          onSave={handleSave}
        />
      )}
    </>
  )
}
