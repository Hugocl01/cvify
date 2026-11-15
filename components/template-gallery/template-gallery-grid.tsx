'use client'

import { useMemo, useState, useSyncExternalStore } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { AnimatePresence, m } from 'motion/react'
import { toast } from 'sonner'
import { Search, X, FileText, Mail, LayoutGrid, Scale, Check } from 'lucide-react'
import { useSharedDocumentStore } from '@/components/document/document-store-provider'
import { useRouter } from '@/i18n/routing'
import { TEMPLATE_IDS, TEMPLATE_PROFESSIONS, PROFESSION_CATEGORIES, type ProfessionCategory } from '@/lib/template-registry'
import { Empty, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupButton } from '@/components/ui/input-group'
import { Button } from '@/components/ui/button'
import { TemplateThumb } from './template-thumb'
import { TemplateLivePreview } from './template-live-preview'
import { trackEvent } from '@/lib/analytics'
import { generateSampleResume } from '@/lib/sample-resume'
import { generateSampleCoverLetter } from '@/lib/sample-cover-letter'
import { TemplateCompareDialog } from './template-compare-dialog'
import { FilterChips } from '@/components/ui/filter-chips'
import { Spotlight } from '@/components/motion/spotlight'
import type { TemplateType } from '@/types/resume'
import type { DocumentKind } from '@/types/document'

const DEFAULT_COLOR = '#0A66C2'
const MAX_COMPARE = 3
const VIEW_MODE_KEY = 'cvify-gallery-view'

type ViewMode = 'schematic' | 'preview'

// Tiny external store over localStorage: server renders the default, the client picks up the saved choice without a hydration mismatch.
const viewModeListeners = new Set<() => void>()
function subscribeViewMode(notify: () => void) {
  viewModeListeners.add(notify)
  return () => void viewModeListeners.delete(notify)
}
function readViewMode(): ViewMode {
  try {
    return localStorage.getItem(VIEW_MODE_KEY) === 'preview' ? 'preview' : 'schematic'
  } catch {
    return 'schematic'
  }
}

type Filter = 'all' | DocumentKind

export function TemplateGalleryGrid() {
  const t = useTranslations('templateGallery')
  const tSettings = useTranslations('editor.settings')
  const tCommon = useTranslations('common')
  const store = useSharedDocumentStore()
  const locale = useLocale() as 'es' | 'en'
  const router = useRouter()
  const [filter, setFilter] = useState<Filter>('all')
  const [profession, setProfession] = useState<ProfessionCategory | 'all'>('all')
  const [query, setQuery] = useState('')
  const [compareIds, setCompareIds] = useState<TemplateType[]>([])
  const [compareOpen, setCompareOpen] = useState(false)
  const viewMode = useSyncExternalStore(subscribeViewMode, readViewMode, () => 'schematic' as ViewMode)
  const changeViewMode = (mode: ViewMode) => {
    try {
      localStorage.setItem(VIEW_MODE_KEY, mode)
    } catch {
      // not critical: the choice just won't persist
    }
    viewModeListeners.forEach((notify) => notify())
  }

  // Previews use the user's own most recent document of each kind when it has content, else a sample.
  const previewData = useMemo(() => {
    const latest = (kind: DocumentKind) =>
      store.documents.filter((d) => d.kind === kind).sort((a, b) => b.updatedAt - a.updatedAt)
    const ownResume = latest('resume').find((d) => d.kind === 'resume' && (d.data.personalInfo.fullName.trim() || d.data.experiences.length > 0))
    const ownLetter = latest('cover-letter').find((d) => d.kind === 'cover-letter' && d.data.bodyParagraphs.some((p) => p.text.trim()))
    const resume = ownResume?.kind === 'resume' ? ownResume.data : generateSampleResume(locale)
    const letter =
      ownLetter?.kind === 'cover-letter'
        ? ownLetter.data
        : { ...generateSampleCoverLetter(locale), personalInfo: resume.personalInfo }
    return { resume, letter, isOwn: Boolean(ownResume) }
  }, [store.documents, locale])

  const toggleCompare = (id: TemplateType) => {
    if (compareIds.includes(id)) {
      setCompareIds(compareIds.filter((x) => x !== id))
      return
    }
    if (compareIds.length >= MAX_COMPARE) {
      // Same pill as the compare bar at the bottom (dark, rounded, with a close), but at the top of the screen so it
      // never covers that bar, even on a phone. A fixed id so repeated clicks refresh one toast instead of stacking several.
      toast.custom(
        (toastId) => (
          <div role="status" className="mt-12 flex items-center gap-3 rounded-full bg-foreground py-2 pl-4 pr-2 text-background shadow-2xl">
            <span className="text-sm font-medium">{t('compareLimit', { count: MAX_COMPARE })}</span>
            <button type="button" onClick={() => toast.dismiss(toastId)} aria-label={tCommon('close')} className="p-1.5 rounded-full hover:bg-background/20 transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
        ),
        { id: 'compare-limit', position: 'top-center', duration: 5000 },
      )
      return
    }
    setCompareIds([...compareIds, id])
  }

  const chips: { id: Filter; label: string }[] = [
    { id: 'all', label: t('filterAll') },
    { id: 'resume', label: t('filterResumes') },
    { id: 'cover-letter', label: t('filterCoverLetters') },
  ]

  const handleUse = (kind: DocumentKind, templateId: TemplateType) => {
    trackEvent('template_selected', { template: templateId, kind })
    if (kind === 'resume') store.createResumeDocument(templateId)
    else store.createCoverLetterDocument(templateId)
    router.push('/editor')
  }

  const items = TEMPLATE_IDS.map((id) => ({
    id,
    name: tSettings(`templates.${id}.name`),
    description: tSettings(`templates.${id}.description`),
  }))

  const needle = query.trim().toLowerCase()
  const visible = items
    .filter((item) => !needle || `${item.name} ${item.description}`.toLowerCase().includes(needle))
    .filter((item) => profession === 'all' || TEMPLATE_PROFESSIONS[item.id].includes(profession))

  const showResumeAction = filter !== 'cover-letter'
  const showLetterAction = filter !== 'resume'

  return (
    <div className={compareIds.length > 0 ? 'pb-24' : undefined}>
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-8">
        <InputGroup className="flex-1 max-w-xs bg-card">
          <InputGroupAddon>
            <Search className="w-4 h-4" strokeWidth={1.75} />
          </InputGroupAddon>
          <InputGroupInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('searchPlaceholder')}
          />
          {query && (
            <InputGroupAddon align="inline-end">
              <InputGroupButton size="icon-xs" aria-label={t('resetSearch')} onClick={() => setQuery('')}>
                <X className="w-3.5 h-3.5" />
              </InputGroupButton>
            </InputGroupAddon>
          )}
        </InputGroup>

        <FilterChips value={filter} onChange={setFilter} options={chips} />

        <div className="sm:ml-auto">
          <FilterChips
            value={viewMode}
            onChange={changeViewMode}
            options={[
              { id: 'schematic', label: t('viewSchematic') },
              { id: 'preview', label: previewData.isOwn ? t('viewPreviewOwn') : t('viewPreview') },
            ]}
          />
        </div>
      </div>

      {/* Second filter axis: profession — independent from the CV/carta chips
          above, so it actually narrows down which of the 24 cards show
          instead of just toggling which action button appears on each. */}
      <FilterChips
        size="sm"
        className="mb-8"
        value={profession}
        onChange={setProfession}
        options={[
          { id: 'all', label: t('professionFilterAll') },
          ...PROFESSION_CATEGORIES.map((category) => ({ id: category, label: t(`professions.${category}`) })),
        ]}
      />

      <p className="mb-5 text-[12.5px] tabular-nums text-muted-foreground" aria-live="polite">
        {t('resultsCount', { count: visible.length })}
      </p>

      {visible.length === 0 ? (
        <Empty className="border rounded-xl md:p-10">
          <EmptyMedia variant="icon">
            <LayoutGrid />
          </EmptyMedia>
          <EmptyTitle className="text-sm font-normal text-muted-foreground">{t('noResults')}</EmptyTitle>
        </Empty>
      ) : (
        <m.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <AnimatePresence mode="popLayout" initial>
            {visible.map((item, i) => {
              const selected = compareIds.includes(item.id)
              return (
                <m.div
                  key={item.id}
                  layout="position"
                  initial={{ opacity: 0, y: 28, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.92, transition: { duration: 0.18 } }}
                  transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1], delay: Math.min(i, 8) * 0.04 }}
                  whileHover={{ y: -4 }}
                  className="h-full"
                >
                  <Spotlight
                    className={`group relative h-full rounded-2xl border bg-card p-5 flex flex-col shadow-[var(--shadow-lift)] transition-shadow duration-300 hover:shadow-[var(--shadow-lift-hover)] ${
                      selected ? 'ring-2 ring-brand' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleCompare(item.id)}
                      aria-pressed={selected}
                      title={t('compareToggle')}
                      className={`absolute top-3 right-3 z-10 w-7 h-7 rounded-full border flex items-center justify-center transition-[transform,opacity,background-color,border-color] duration-200 active:scale-90 ${
                        selected
                          ? 'bg-brand text-white border-brand'
                          : 'hover-reveal bg-card/90 text-muted-foreground border-border hover:border-foreground/40'
                      }`}
                    >
                      <AnimatePresence mode="wait" initial={false}>
                        <m.span
                          key={selected ? 'on' : 'off'}
                          initial={{ scale: 0.4, rotate: -45, opacity: 0 }}
                          animate={{ scale: 1, rotate: 0, opacity: 1 }}
                          exit={{ scale: 0.4, opacity: 0 }}
                          transition={{ duration: 0.15 }}
                        >
                          {selected ? <Check className="w-3.5 h-3.5" /> : <Scale className="w-3.5 h-3.5" />}
                        </m.span>
                      </AnimatePresence>
                    </button>
                    {viewMode === 'preview' ? (
                      <div className="mb-4 h-60 rounded-xl bg-muted/60 p-3 transition-colors duration-300 group-hover:bg-brand-soft">
                        {filter === 'cover-letter' ? (
                          <TemplateLivePreview kind="cover-letter" id={item.id} color={DEFAULT_COLOR} data={previewData.letter} language={locale} />
                        ) : (
                          <TemplateLivePreview kind="resume" id={item.id} color={DEFAULT_COLOR} data={previewData.resume} language={locale} />
                        )}
                      </div>
                    ) : (
                      <div className="mb-4 flex h-40 items-center justify-center rounded-xl bg-muted/60 transition-colors duration-300 group-hover:bg-brand-soft">
                        <div className="scale-[2.3] transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-[2.5] group-hover:-rotate-2">
                          <TemplateThumb id={item.id} color={DEFAULT_COLOR} />
                        </div>
                      </div>
                    )}
                    <p className="text-[14px] font-medium tracking-tight">{item.name}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 mb-4 leading-relaxed flex-1">{item.description}</p>
                    <div className="flex gap-2">
                      {showResumeAction && (
                        <button
                          onClick={() => handleUse('resume', item.id)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:opacity-90 active:scale-[0.97] transition-all"
                        >
                          <FileText className="w-3.5 h-3.5" strokeWidth={1.75} />
                          {t('useResumeTemplate')}
                        </button>
                      )}
                      {showLetterAction && (
                        <button
                          onClick={() => handleUse('cover-letter', item.id)}
                          className={`flex-1 inline-flex items-center justify-center gap-1.5 h-9 rounded-lg border text-xs font-medium hover:bg-muted active:scale-[0.97] transition-all ${
                            showResumeAction ? '' : 'bg-primary text-primary-foreground border-primary hover:opacity-90 hover:bg-primary'
                          }`}
                        >
                          <Mail className="w-3.5 h-3.5" strokeWidth={1.75} />
                          {t('useCoverLetterTemplate')}
                        </button>
                      )}
                    </div>
                  </Spotlight>
                </m.div>
              )
            })}
          </AnimatePresence>
        </m.div>
      )}

      <AnimatePresence>
        {compareIds.length > 0 && (
          <m.div
            initial={{ y: 80, opacity: 0, scale: 0.9 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 80, opacity: 0, scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            className="fixed bottom-6 left-1/2 z-40 -translate-x-1/2"
          >
            <div className="flex items-center gap-3 rounded-full bg-foreground py-2 pl-4 pr-2 text-background shadow-2xl">
              <span className="text-sm font-medium tabular-nums">{t('compareCount', { count: compareIds.length })}</span>
              <Button size="sm" variant="secondary" disabled={compareIds.length < 2} onClick={() => setCompareOpen(true)}>
                {t('compareButton')}
              </Button>
              <button
                type="button"
                onClick={() => setCompareIds([])}
                aria-label={t('compareClear')}
                className="p-1.5 rounded-full hover:bg-background/20 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </m.div>
        )}
      </AnimatePresence>

      <TemplateCompareDialog
        open={compareOpen}
        onOpenChange={setCompareOpen}
        templateIds={compareIds}
        onUse={handleUse}
      />
    </div>
  )
}
