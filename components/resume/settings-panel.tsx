'use client'

import { useState, useEffect } from 'react'
import { useTheme } from 'next-themes'
import { LayoutTemplate, Check, Type, FileDown, Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Slider } from '@/components/ui/slider'
import { FONT_FAMILY_STACKS } from './resume-preview'
import type { ResumeSettings, TemplateType, FontFamily } from '@/types/resume'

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

const templates: { id: TemplateType; name: string; description: string }[] = [
  { id: 'linkedin', name: 'LinkedIn', description: 'Estilo ATS/Reclutadores' },
  { id: 'minimal', name: 'Minimal', description: 'Ultra limpio' },
  { id: 'professional', name: 'Profesional', description: 'Corporativo serio' },
  { id: 'compact', name: 'Compacto', description: 'Denso, mucha info' },
  { id: 'modern', name: 'Moderno', description: 'Con barra lateral' },
  { id: 'elegant', name: 'Elegante', description: 'Sofisticado con serif' },
  { id: 'timeline', name: 'Timeline', description: 'Línea temporal visual' },
  { id: 'creative', name: 'Creativo', description: 'Diseño audaz' },
  { id: 'classic', name: 'Clásico', description: 'Tradicional centrado' },
  { id: 'executive', name: 'Ejecutivo', description: 'Formal con columnas' },
  { id: 'editorial', name: 'Editorial', description: 'Tipografía grande y asimétrica' },
  { id: 'developer', name: 'Developer', description: 'Estilo terminal, monoespaciado' },
  { id: 'infographic', name: 'Infográfico', description: 'Barras de nivel e íconos' },
  { id: 'duotone', name: 'Duotono', description: 'Bloques de color geométricos' },
  { id: 'ats-basic', name: 'ATS Básico', description: 'Máxima compatibilidad, sin color' },
  { id: 'ats-plus', name: 'ATS Plus', description: 'Seguro para ATS, con acento de color' },
  { id: 'monochrome', name: 'Monocromo', description: 'Blanco y negro, muy conservador' },
  { id: 'ats-compact', name: 'ATS Compacto', description: 'Seguro para ATS, denso a una página' },
  { id: 'swiss', name: 'Suizo', description: 'Grilla estricta, fechas alineadas' },
  { id: 'dark-sidebar', name: 'Sidebar Oscuro', description: 'Barra lateral oscura fija' },
  { id: 'photo-banner', name: 'Banner Fotográfico', description: 'Foto de portada a todo el ancho' },
  { id: 'editorial-columns', name: 'Columnas Editoriales', description: 'Cuerpo en dos columnas, estilo diario' },
  { id: 'dark-timeline', name: 'Timeline Oscuro', description: 'Línea temporal en modo oscuro' },
  { id: 'portfolio', name: 'Portafolio', description: 'Protagonismo para tus proyectos' },
]

// Small structural preview so choosing a template doesn't rely on reading text alone
function TemplateThumb({ id, color }: { id: TemplateType; color: string }) {
  const frame = 'w-11 h-14 rounded-[3px] border border-border bg-white overflow-hidden shrink-0 relative'
  const line = (w: string, extra = '') => <div className={`h-[3px] rounded-full bg-gray-200 ${w} ${extra}`} />

  switch (id) {
    case 'modern':
      return (
        <div className={frame}>
          <div className="absolute inset-y-0 left-0 w-2/5" style={{ backgroundColor: color }} />
          <div className="absolute right-1 top-1 left-[45%] space-y-1">
            {line('w-full')}
            {line('w-3/4')}
            {line('w-full')}
          </div>
        </div>
      )
    case 'executive':
    case 'professional':
    case 'creative':
      return (
        <div className={frame}>
          <div className="h-2.5" style={{ backgroundColor: color }} />
          <div className="p-1.5 space-y-1">
            {line('w-full')}
            {line('w-2/3')}
            {line('w-full')}
          </div>
        </div>
      )
    case 'duotone':
      return (
        <div className={frame}>
          <div
            className="absolute -top-2 -left-2 w-[70%] h-8 rotate-[-8deg]"
            style={{ backgroundColor: color }}
          />
          <div className="absolute right-1.5 top-1.5 space-y-1 w-3">
            {line('w-full')}
          </div>
          <div className="absolute left-1.5 bottom-1.5 right-1.5 space-y-1">
            {line('w-full')}
            {line('w-2/3')}
          </div>
        </div>
      )
    case 'elegant':
    case 'classic':
      return (
        <div className={frame}>
          <div className="pt-2 flex flex-col items-center gap-1">
            {line('w-1/2')}
            <div className="h-[2px] w-4" style={{ backgroundColor: color }} />
            {line('w-2/3')}
            {line('w-1/3')}
          </div>
        </div>
      )
    case 'timeline':
      return (
        <div className={frame}>
          <div className="p-1.5 space-y-1.5">
            <div className="flex items-center gap-1">
              <div className="w-1 h-1 rounded-full shrink-0" style={{ backgroundColor: color }} />
              {line('w-full')}
            </div>
            <div className="flex items-center gap-1">
              <div className="w-1 h-1 rounded-full shrink-0" style={{ backgroundColor: color }} />
              {line('w-3/4')}
            </div>
            <div className="flex items-center gap-1">
              <div className="w-1 h-1 rounded-full shrink-0" style={{ backgroundColor: color }} />
              {line('w-2/3')}
            </div>
          </div>
        </div>
      )
    case 'editorial':
      return (
        <div className={frame}>
          <div className="p-1.5">
            <div className="h-3 w-9 rounded-[2px] mb-1.5" style={{ backgroundColor: color, opacity: 0.85 }} />
            <div className="ml-2 space-y-1">
              {line('w-2/3')}
              {line('w-1/2')}
            </div>
          </div>
        </div>
      )
    case 'developer':
      return (
        <div className={`${frame} bg-gray-900`}>
          <div className="p-1.5 space-y-1">
            <div className="h-[3px] w-1/3 rounded-full" style={{ backgroundColor: color }} />
            <div className="h-[3px] w-full rounded-full bg-gray-600" />
            <div className="h-[3px] w-2/3 rounded-full bg-gray-600" />
          </div>
        </div>
      )
    case 'infographic':
      return (
        <div className={frame}>
          <div className="p-1.5 space-y-1">
            <div className="flex items-center gap-1">
              {line('w-1/3')}
              <div className="flex-1 h-[3px] rounded-full bg-gray-100 overflow-hidden">
                <div className="h-full w-4/5" style={{ backgroundColor: color }} />
              </div>
            </div>
            <div className="flex items-center gap-1">
              {line('w-1/3')}
              <div className="flex-1 h-[3px] rounded-full bg-gray-100 overflow-hidden">
                <div className="h-full w-1/2" style={{ backgroundColor: color }} />
              </div>
            </div>
          </div>
        </div>
      )
    case 'compact':
      return (
        <div className={frame}>
          <div className="p-1.5 grid grid-cols-3 gap-1">
            <div className="col-span-2 space-y-1">
              {line('w-full')}
              {line('w-2/3')}
            </div>
            <div className="space-y-1">
              <div className="h-[3px] rounded-full w-full" style={{ backgroundColor: color, opacity: 0.5 }} />
              {line('w-full')}
            </div>
          </div>
        </div>
      )
    case 'ats-basic':
    case 'monochrome':
      return (
        <div className={frame}>
          <div className="p-1.5 space-y-1">
            <div className="h-[3px] w-2/3 rounded-full bg-gray-800" />
            <div className="h-[2px] w-full bg-gray-800" />
            {line('w-full')}
            {line('w-3/4')}
          </div>
        </div>
      )
    case 'ats-plus':
    case 'ats-compact':
      return (
        <div className={frame}>
          <div className="p-1.5 space-y-1">
            <div className="h-[3px] w-2/3 rounded-full" style={{ backgroundColor: color }} />
            {line('w-full')}
            {line('w-3/4')}
            {line('w-full')}
          </div>
        </div>
      )
    case 'swiss':
      return (
        <div className={frame}>
          <div className="h-1.5" style={{ backgroundColor: color }} />
          <div className="p-1.5 space-y-1.5">
            <div className="flex gap-1">
              <div className="h-[3px] w-3 rounded-full bg-gray-300 shrink-0" />
              {line('w-full')}
            </div>
            <div className="flex gap-1">
              <div className="h-[3px] w-3 rounded-full bg-gray-300 shrink-0" />
              {line('w-2/3')}
            </div>
          </div>
        </div>
      )
    case 'dark-sidebar':
    case 'dark-timeline':
      return (
        <div className={`${frame} bg-gray-900`}>
          <div className="absolute inset-y-0 left-0 w-2/5" style={{ backgroundColor: color, opacity: 0.8 }} />
          <div className="absolute right-1 top-1.5 left-[45%] space-y-1">
            <div className="h-[3px] w-full rounded-full bg-gray-600" />
            <div className="h-[3px] w-2/3 rounded-full bg-gray-600" />
          </div>
        </div>
      )
    case 'photo-banner':
      return (
        <div className={frame}>
          <div className="h-6" style={{ backgroundColor: color }} />
          <div className="p-1.5 space-y-1">
            {line('w-full')}
            {line('w-2/3')}
          </div>
        </div>
      )
    case 'editorial-columns':
      return (
        <div className={frame}>
          <div className="p-1.5 grid grid-cols-2 gap-1.5">
            <div className="space-y-1">
              {line('w-full')}
              {line('w-2/3')}
              {line('w-full')}
            </div>
            <div className="space-y-1">
              {line('w-full')}
              {line('w-3/4')}
            </div>
          </div>
        </div>
      )
    case 'portfolio':
      return (
        <div className={frame}>
          <div className="p-1.5 grid grid-cols-2 gap-1">
            <div className="rounded-[2px] border" style={{ borderColor: color }} />
            <div className="rounded-[2px] border" style={{ borderColor: color }} />
            <div className="rounded-[2px] border" style={{ borderColor: color }} />
            <div className="rounded-[2px] border" style={{ borderColor: color }} />
          </div>
        </div>
      )
    case 'linkedin':
    case 'minimal':
    default:
      return (
        <div className={frame}>
          <div className="p-1.5 space-y-1">
            {line('w-2/3')}
            <div className="h-[2px] w-full" style={{ backgroundColor: color, opacity: 0.6 }} />
            {line('w-full')}
            {line('w-3/4')}
          </div>
        </div>
      )
  }
}

const fonts: { id: FontFamily; name: string }[] = [
  { id: 'sans', name: 'Inter' },
  { id: 'serif', name: 'Lora' },
  { id: 'mono', name: 'Plex Mono' },
  { id: 'editorial', name: 'Playfair' },
  { id: 'rounded', name: 'Quicksand' },
  { id: 'display', name: 'Outfit' },
]

export function SettingsPanel({ settings, onUpdate, onFitOnePage }: SettingsPanelProps) {
  const [customColor, setCustomColor] = useState(settings.primaryColor)
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false)
  const [mounted, setMounted] = useState(false)
  const { resolvedTheme, setTheme } = useTheme()

  useEffect(() => {
    setMounted(true)
  }, [])

  const handleDownloadPDF = async () => {
    setIsGeneratingPDF(true)

    try {
      const pageElements = Array.from(document.querySelectorAll('.resume-page-export')) as HTMLElement[]
      if (pageElements.length === 0) {
        window.print()
        return
      }

      // Loaded on demand: only needed for this one action.
      // html-to-image renders via the browser itself (SVG foreignObject), so modern CSS
      // colors that Tailwind v4 emits (oklch / lab / color-mix) come out right — unlike
      // html2canvas, whose color parser drops them and left text invisible in the PDF.
      const [{ toPng }, { jsPDF }] = await Promise.all([
        import('html-to-image'),
        import('jspdf'),
      ])

      const pdf = new jsPDF('p', 'mm', 'a4')
      const pageWidthMm = 210
      const pageHeightMm = 297

      for (let i = 0; i < pageElements.length; i++) {
        const dataUrl = await toPng(pageElements[i], {
          pixelRatio: 2,
          backgroundColor: '#ffffff',
          width: pageElements[i].offsetWidth,
          height: pageElements[i].offsetHeight,
        })

        if (i > 0) pdf.addPage()
        pdf.addImage(dataUrl, 'PNG', 0, 0, pageWidthMm, pageHeightMm)
      }

      pdf.save('curriculum.pdf')
    } catch (error) {
      console.error('Error generating PDF:', error)
      window.print()
    } finally {
      setIsGeneratingPDF(false)
    }
  }

  const handleCustomColorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const color = e.target.value
    setCustomColor(color)
    onUpdate({ primaryColor: color })
  }

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 no-print">
      <div
        className="flex items-center gap-2 bg-card border rounded-full px-3 py-2"
        style={{ boxShadow: `0 10px 30px -8px ${settings.primaryColor}40, 0 2px 8px -2px ${settings.primaryColor}25` }}
      >
        {/* Template Selector */}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="sm" className="gap-2 transition-transform duration-200 active:scale-95">
              <LayoutTemplate className="w-4 h-4" />
              <span className="hidden sm:inline">Plantilla</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-64 p-2" align="center">
            <div className="space-y-1 max-h-80 overflow-y-auto">
              {templates.map((template) => (
                <button
                  key={template.id}
                  className={`w-full flex items-center gap-3 px-2 py-2 rounded-md text-sm transition-colors duration-150 ${
                    settings.template === template.id
                      ? 'bg-primary text-primary-foreground'
                      : 'hover:bg-muted'
                  }`}
                  onClick={() => onUpdate({ template: template.id })}
                >
                  <TemplateThumb id={template.id} color={settings.template === template.id ? '#ffffff' : settings.primaryColor} />
                  <div className="text-left flex-1">
                    <div className="font-medium">{template.name}</div>
                    <div className={`text-xs ${settings.template === template.id ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                      {template.description}
                    </div>
                  </div>
                  {settings.template === template.id && (
                    <Check className="w-4 h-4 shrink-0" />
                  )}
                </button>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        <div className="w-px h-6 bg-border" />

        {/* Color Picker */}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="sm" className="gap-2">
              <div
                className="w-4 h-4 rounded-full border border-border"
                style={{ backgroundColor: settings.primaryColor }}
              />
              <span className="hidden sm:inline">Color</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-3" align="center">
            <div className="space-y-3">
              {/* Custom color picker */}
              <div className="flex items-center gap-2">
                <div className="relative">
                  <input
                    type="color"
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
              
              {contrastWithWhite(settings.primaryColor) < 3 && (
                <p className="text-xs text-amber-600 dark:text-amber-500">
                  Este color es muy claro: sobre fondo blanco puede costar leerlo en varias plantillas.
                </p>
              )}

              <div className="border-t pt-3">
                <p className="text-xs text-muted-foreground mb-2">Colores populares</p>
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
                    />
                  ))}
                </div>
              </div>
            </div>
          </PopoverContent>
        </Popover>

        <div className="w-px h-6 bg-border" />

        {/* Typography Settings */}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="sm" className="gap-2 transition-transform duration-200 active:scale-95">
              <Type className="w-4 h-4" />
              <span className="hidden sm:inline">Tipografía</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-80 p-3" align="center">
            <div className="space-y-4">
              {/* Font Family */}
              <div>
                <p className="text-xs text-muted-foreground mb-2">Fuente</p>
                <div className="grid grid-cols-2 gap-2">
                  {fonts.map((font) => (
                    <button
                      key={font.id}
                      className={`px-3 py-2 rounded-md text-sm transition-colors border truncate ${
                        settings.fontFamily === font.id
                          ? 'bg-primary text-primary-foreground border-primary'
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
                  <p className="text-xs text-muted-foreground">Tamaño de texto</p>
                  <span className="text-xs font-mono text-muted-foreground">{settings.fontScale}%</span>
                </div>
                <Slider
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
                  <p className="text-xs text-muted-foreground">Espaciado</p>
                  <span className="text-xs font-mono text-muted-foreground">{settings.lineHeight.toFixed(2)}</span>
                </div>
                <Slider
                  value={[settings.lineHeight]}
                  min={1.1}
                  max={1.9}
                  step={0.05}
                  onValueChange={([value]) => onUpdate({ lineHeight: Math.round(value * 20) / 20 })}
                />
              </div>

              {onFitOnePage && (
                <button
                  type="button"
                  onClick={onFitOnePage}
                  className="w-full text-xs rounded-md border py-2 hover:bg-muted transition-colors"
                >
                  Ajustar a una página
                </button>
              )}
            </div>
          </PopoverContent>
        </Popover>

        <div className="w-px h-6 bg-border" />

        {/* Theme Toggle */}
        <Button
          variant="ghost"
          size="sm"
          className="transition-transform duration-200 active:scale-95"
          onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          aria-label="Cambiar tema"
        >
          {mounted && resolvedTheme === 'dark' ? (
            <Sun className="w-4 h-4" />
          ) : (
            <Moon className="w-4 h-4" />
          )}
        </Button>

        <div className="w-px h-6 bg-border" />

        {/* Download Button */}
        <Button
          size="sm"
          className="gap-2 transition-transform duration-200 active:scale-95"
          onClick={handleDownloadPDF}
          disabled={isGeneratingPDF}
        >
          {isGeneratingPDF ? (
            <>
              <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
              <span className="hidden sm:inline">Generando...</span>
            </>
          ) : (
            <>
              <FileDown className="w-4 h-4" />
              <span className="hidden sm:inline">Descargar PDF</span>
            </>
          )}
        </Button>
      </div>
    </div>
  )
}
