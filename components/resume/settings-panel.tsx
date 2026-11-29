'use client'

import { useState, useEffect, useMemo, useCallback, useImperativeHandle, forwardRef } from 'react'
import { useTheme } from 'next-themes'
import { useTranslations } from 'next-intl'
import { LayoutTemplate, Check, Type, Rows3, FileDown, FileText, ChevronDown, Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Slider } from '@/components/ui/slider'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { FONT_FAMILY_STACKS } from './resume-preview'
import { TemplateThumb } from '@/components/template-gallery/template-thumb'
import { TEMPLATE_IDS, FULLY_DARK_TEMPLATES } from '@/lib/template-registry'
import { downloadBlob } from '@/lib/document-io'
import { downloadPagesAsPdf } from '@/lib/pdf-export'
import { trackEvent } from '@/lib/analytics'
import { Checkbox } from '@/components/ui/checkbox'
import type { ResumeSettings, FontFamily, SectionType } from '@/types/resume'

// Contrast ratio of a hex color against white, per WCAG. Several templates use the
// accent color as text on a white page, so a very light pick becomes unreadable.
function contrastWithWhite(hex: string): number {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return 21
  const int = parseInt(m[1], 16)
  const chan = [(int >> 16) & 255, (int >> 8) & 255, int & 255].map((c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  const lum = 0.2126 * chan[0] + 0.7152 * chan[1] + 0.0722 * chan[2]
  return 1.05 / (lum + 0.05)
}

interface SettingsPanelProps {
  settings: ResumeSettings
  onUpdate: (settings: Partial<ResumeSettings>) => void
  onFitOnePage?: () => void
  /** Builds the .docx Blob for the active document, loaded on demand. */
  getWordBlob: () => Promise<Blob>
  /** Base file name (no extension) for the PDF/Word downloads. */
  fileBaseName: string
  /** When given (resumes), the layout popover also offers a page break before each of these sections. */
  breakableSections?: SectionType[]
}

/** Lets a parent (the command palette) trigger the same downloads as the panel's own button. */
export interface SettingsPanelHandle {
  downloadPdf: () => void
  downloadWord: () => void
}

const PRESET_COLORS = [
  '#0A66C2', // LinkedIn Blue
  '#2563eb', // Blue
  '#0891b2', // Cyan
  '#059669', // Emerald
  '#16a34a', // Green
  '#ca8a04', // Yellow
  '#ea580c', // Orange
  '#dc2626', // Red
  '#db2777', // Pink
  '#7c3aed', // Violet
  '#1e293b', // Slate
  '#171717', // Black
]


const fonts: { id: FontFamily; name: string }[] = [
  { id: 'sans', name: 'Inter' },
  { id: 'serif', name: 'Lora' },
  { id: 'mono', name: 'Plex Mono' },
  { id: 'editorial', name: 'Playfair' },
  { id: 'rounded', name: 'Quicksand' },
  { id: 'display', name: 'Outfit' },
]

export const SettingsPanel = forwardRef<SettingsPanelHandle, SettingsPanelProps>(function SettingsPanel(
  { settings, onUpdate, onFitOnePage, getWordBlob, fileBaseName, breakableSections },
  ref,
) {
  const t = useTranslations('editor.settings')
  const tSections = useTranslations('editor.sections')
  const templates = useMemo(
    () => TEMPLATE_IDS.map((id) => ({
      id,
      name: t(`templates.${id}.name`),
      description: t(`templates.${id}.description`),
    })),
    [t],
  )
  const [customColor, setCustomColor] = useState(settings.primaryColor)
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false)
  const [isGeneratingWord, setIsGeneratingWord] = useState(false)
  const [mounted, setMounted] = useState(false)
  const { resolvedTheme, setTheme } = useTheme()

  useEffect(() => {
    setMounted(true)
  }, [])

  const handleDownloadPDF = useCallback(async () => {
    setIsGeneratingPDF(true)
    try {
      trackEvent('document_exported', { format: 'pdf' })
      await downloadPagesAsPdf(fileBaseName)
    } finally {
      setIsGeneratingPDF(false)
    }
  }, [fileBaseName])

  const handleDownloadWord = useCallback(async () => {
    setIsGeneratingWord(true)
    try {
      trackEvent('document_exported', { format: 'word' })
      const blob = await getWordBlob()
      downloadBlob(blob, `${fileBaseName}.docx`)
    } catch (error) {
      console.error('Error generating Word document:', error)
    } finally {
      setIsGeneratingWord(false)
    }
  }, [getWordBlob, fileBaseName])

  useImperativeHandle(ref, () => ({
    downloadPdf: handleDownloadPDF,
    downloadWord: handleDownloadWord,
  }), [handleDownloadPDF, handleDownloadWord])

  // Ctrl/Cmd+S downloads the PDF instead of triggering the browser's native
  // "save page" — a resume/cover-letter editor is exactly the kind of tool
  // where reaching for Ctrl+S out of habit should just work.
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        if (!isGeneratingPDF && !isGeneratingWord) handleDownloadPDF()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [isGeneratingPDF, isGeneratingWord, handleDownloadPDF])

  const handleCustomColorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const color = e.target.value
    setCustomColor(color)
    onUpdate({ primaryColor: color })
  }

  return (
    <div className="flex shrink-0 items-center gap-0.5 no-print">
        {/* Template Selector */}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="sm" aria-label={t('templateButton')} className="gap-2 text-[13px] font-normal text-muted-foreground hover:text-foreground active:scale-[0.98]">
              <LayoutTemplate className="w-4 h-4" strokeWidth={1.75} />
              <span className="hidden @min-[44rem]/preview-bar:inline">{t('templateButton')}</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent aria-label={t('templatesPopover')} className="w-64 p-2" align="center">
            <div className="space-y-1 max-h-80 overflow-y-auto" tabIndex={0} role="group" aria-label={t('templatesPopover')}>
              {templates.map((template) => (
                <button
                  key={template.id}
                  className={`w-full flex items-center gap-3 px-2 py-2 rounded-md text-sm transition-colors duration-150 active:scale-[0.98] ${
                    settings.template === template.id ? 'bg-accent' : 'hover:bg-muted'
                  }`}
                  onClick={() => onUpdate({ template: template.id })}
                >
                  <TemplateThumb id={template.id} color={settings.primaryColor} />
                  <div className="text-left flex-1">
                    <div className="font-medium">{template.name}</div>
                    <div className="text-xs text-muted-foreground">{template.description}</div>
                  </div>
                  {settings.template === template.id && (
                    <Check className="w-4 h-4 shrink-0 text-muted-foreground" />
                  )}
                </button>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        {/* Color Picker */}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="sm" aria-label={t('colorButton')} className="gap-2 text-[13px] font-normal text-muted-foreground hover:text-foreground active:scale-[0.98]">
              <span
                className="w-3.5 h-3.5 rounded-[3px] border border-border"
                style={{ backgroundColor: settings.primaryColor }}
              />
              <span className="hidden @min-[44rem]/preview-bar:inline">{t('colorButton')}</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent aria-label={t('colorPopover')} className="w-auto p-3" align="center">
            <div className="space-y-3">
              {/* Custom color picker */}
              <div className="flex items-center gap-2">
                <div className="relative">
                  <input
                    type="color"
                    aria-label={t('customColorPicker')}
                    value={customColor}
                    onChange={handleCustomColorChange}
                    className="w-10 h-10 rounded-lg cursor-pointer border-0 p-0"
                    style={{ 
                      WebkitAppearance: 'none',
                      appearance: 'none',
                    }}
                  />
                </div>
                <div className="flex-1">
                  <Input
                    type="text"
                    aria-label={t('customColorHex')}
                    value={customColor}
                    onChange={(e) => {
                      const value = e.target.value
                      setCustomColor(value)
                      if (/^#[0-9A-Fa-f]{6}$/.test(value)) {
                        onUpdate({ primaryColor: value })
                      }
                    }}
                    placeholder="#000000"
                    className="h-8 text-xs font-mono uppercase"
                  />
                </div>
              </div>
              
              {!FULLY_DARK_TEMPLATES.has(settings.template) && contrastWithWhite(settings.primaryColor) < 3 && (
                <p className="text-xs text-warning">
                  {t('contrastWarning')}
                </p>
              )}

              <div className="border-t pt-3">
                <p className="text-xs text-muted-foreground mb-2">{t('popularColors')}</p>
                <div className="grid grid-cols-6 gap-2">
                  {PRESET_COLORS.map((color) => (
                    <button
                      key={color}
                      className={`w-7 h-7 rounded-full border-2 transition-transform hover:scale-110 ${
                        settings.primaryColor === color
                          ? 'border-foreground scale-110'
                          : 'border-transparent'
                      }`}
                      style={{ backgroundColor: color }}
                      onClick={() => {
                        setCustomColor(color)
                        onUpdate({ primaryColor: color })
                      }}
                      title={color}
                      aria-label={t('presetColor', { color })}
                    />
                  ))}
                </div>
              </div>
            </div>
          </PopoverContent>
        </Popover>

        {/* Typography Settings */}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="sm" aria-label={t('typographyButton')} className="gap-2 text-[13px] font-normal text-muted-foreground hover:text-foreground active:scale-[0.98]">
              <Type className="w-4 h-4" strokeWidth={1.75} />
              <span className="hidden @min-[44rem]/preview-bar:inline">{t('typographyButton')}</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent aria-label={t('typographyPopover')} className="w-80 p-3" align="center">
            <div className="space-y-4">
              {/* Font Family */}
              <div>
                <p className="text-xs text-muted-foreground mb-2">{t('font')}</p>
                <div className="grid grid-cols-2 gap-2">
                  {fonts.map((font) => (
                    <button
                      key={font.id}
                      className={`px-3 py-2 rounded-md text-sm transition-colors border truncate active:scale-[0.97] ${
                        settings.fontFamily === font.id
                          ? 'bg-accent border-foreground/30'
                          : 'hover:bg-muted border-border'
                      }`}
                      style={{ fontFamily: FONT_FAMILY_STACKS[font.id] }}
                      onClick={() => onUpdate({ fontFamily: font.id })}
                    >
                      {font.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Font Size */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs text-muted-foreground">{t('fontSize')}</p>
                  <span className="text-xs font-mono text-muted-foreground">{settings.fontScale}%</span>
                </div>
                <Slider
                  label={t('fontSize')}
                  value={[settings.fontScale]}
                  min={70}
                  max={130}
                  step={5}
                  onValueChange={([value]) => onUpdate({ fontScale: value })}
                />
              </div>

              {/* Line Spacing */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs text-muted-foreground">{t('lineSpacing')}</p>
                  <span className="text-xs font-mono text-muted-foreground">{settings.lineHeight.toFixed(2)}</span>
                </div>
                <Slider
                  label={t('lineSpacing')}
                  value={[settings.lineHeight]}
                  min={1.1}
                  max={1.9}
                  step={0.05}
                  onValueChange={([value]) => onUpdate({ lineHeight: Math.round(value * 20) / 20 })}
                />
              </div>

              {/* Content language: the CV's own text, independent of the site's UI language */}
              <div>
                <p className="text-xs text-muted-foreground mb-2">{t('contentLanguage')}</p>
                <div className="grid grid-cols-2 gap-2">
                  {(['es', 'en'] as const).map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      className={`px-3 py-2 rounded-md text-sm transition-colors border active:scale-[0.97] ${
                        settings.contentLanguage === lang
                          ? 'bg-accent border-foreground/30'
                          : 'hover:bg-muted border-border'
                      }`}
                      onClick={() => onUpdate({ contentLanguage: lang })}
                    >
                      {t(lang === 'es' ? 'contentLanguageEs' : 'contentLanguageEn')}
                    </button>
                  ))}
                </div>
              </div>

              {onFitOnePage && (
                <button
                  type="button"
                  onClick={onFitOnePage}
                  className="w-full text-xs rounded-md border py-2 hover:bg-muted transition-colors active:scale-[0.98]"
                >
                  {t('fitOnePage')}
                </button>
              )}
            </div>
          </PopoverContent>
        </Popover>

        {/* Layout: spacing density + manual page breaks */}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="sm" aria-label={t('layoutButton')} className="gap-2 text-[13px] font-normal text-muted-foreground hover:text-foreground active:scale-[0.98]">
              <Rows3 className="w-4 h-4" strokeWidth={1.75} />
              <span className="hidden @min-[44rem]/preview-bar:inline">{t('layoutButton')}</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent aria-label={t('layoutPopover')} className="w-80 p-3" align="center">
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs text-muted-foreground">{t('contentSpacing')}</p>
                  <span className="text-xs font-mono text-muted-foreground">{settings.spacing}%</span>
                </div>
                <Slider
                  label={t('contentSpacing')}
                  value={[settings.spacing]}
                  min={60}
                  max={130}
                  step={5}
                  onValueChange={([value]) => onUpdate({ spacing: value })}
                />
                <p className="mt-1.5 text-[11px] text-muted-foreground">{t('contentSpacingHint')}</p>
              </div>

              {breakableSections && (
                <div className="border-t pt-3">
                  <p className="text-xs text-muted-foreground mb-2">{t('pageBreaks')}</p>
                  <div className="space-y-2">
                    {breakableSections.map((section) => {
                      const checked = settings.pageBreaks.includes(section)
                      return (
                        <label key={section} className="flex cursor-pointer items-center gap-2.5 text-[13px]">
                          <Checkbox
                            checked={checked}
                            onCheckedChange={(value) =>
                              onUpdate({
                                pageBreaks: value === true
                                  ? [...settings.pageBreaks, section]
                                  : settings.pageBreaks.filter((s) => s !== section),
                              })
                            }
                          />
                          {tSections(section)}
                        </label>
                      )
                    })}
                  </div>
                  <p className="mt-2 text-[11px] text-muted-foreground">{t('pageBreaksHint')}</p>
                </div>
              )}

              {(settings.spacing !== 100 || settings.pageBreaks.length > 0) && (
                <button
                  type="button"
                  onClick={() => onUpdate({ spacing: 100, pageBreaks: [] })}
                  className="w-full text-xs rounded-md border py-2 hover:bg-muted transition-colors active:scale-[0.98]"
                >
                  {t('layoutReset')}
                </button>
              )}
            </div>
          </PopoverContent>
        </Popover>

        {/* Theme Toggle */}
        <Button
          variant="ghost"
          size="sm"
          className="text-muted-foreground hover:text-foreground active:scale-[0.98]"
          onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          aria-label={t('toggleTheme')}
        >
          {mounted && resolvedTheme === 'dark' ? (
            <Sun className="w-4 h-4" strokeWidth={1.75} />
          ) : (
            <Moon className="w-4 h-4" strokeWidth={1.75} />
          )}
        </Button>

        <div className="w-px h-5 bg-border mx-1.5" />

        {/* Download Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              size="sm"
              aria-label={isGeneratingPDF || isGeneratingWord ? t('generating') : t('download')}
              className="gap-2 active:scale-[0.98]"
              disabled={isGeneratingPDF || isGeneratingWord}
            >
              {isGeneratingPDF || isGeneratingWord ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  <span className="hidden sm:inline">{t('generating')}</span>
                </>
              ) : (
                <>
                  <FileDown className="w-4 h-4" strokeWidth={1.75} />
                  <span className="hidden sm:inline">{t('download')}</span>
                  <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.75} />
                </>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={handleDownloadPDF}>
              <FileDown className="w-4 h-4" />
              {t('downloadPdf')}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleDownloadWord}>
              <FileText className="w-4 h-4" />
              {t('downloadWord')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
    </div>
  )
})
