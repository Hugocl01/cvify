import type { TemplateType } from '@/types/resume'

/**
 * Small structural preview so choosing a template doesn't rely on reading
 * text alone. Purely schematic (not a scaled-down real render) — shared by
 * the in-editor template picker and the template gallery, and reused as-is
 * for cover letters since their 24 templates are visually coordinated 1:1
 * with the CV ones (same header/accent treatment).
 */
export function TemplateThumb({ id, color }: { id: TemplateType; color: string }) {
  const frame = 'w-11 h-14 rounded-[3px] border border-border bg-white overflow-hidden shrink-0 relative'
  const line = (w: string, extra = '') => <div className={`h-0.75 rounded-full bg-gray-200 ${w} ${extra}`} />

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
            <div className="h-0.5 w-4" style={{ backgroundColor: color }} />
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
        <div className={`${frame} !bg-gray-900`}>
          <div className="p-1.5 space-y-1">
            <div className="h-0.75 w-1/3 rounded-full" style={{ backgroundColor: color }} />
            <div className="h-0.75 w-full rounded-full bg-gray-600" />
            <div className="h-0.75 w-2/3 rounded-full bg-gray-600" />
          </div>
        </div>
      )
    case 'infographic':
      return (
        <div className={frame}>
          <div className="p-1.5 space-y-1">
            <div className="flex items-center gap-1">
              {line('w-1/3')}
              <div className="flex-1 h-0.75 rounded-full bg-gray-100 overflow-hidden">
                <div className="h-full w-4/5" style={{ backgroundColor: color }} />
              </div>
            </div>
            <div className="flex items-center gap-1">
              {line('w-1/3')}
              <div className="flex-1 h-0.75 rounded-full bg-gray-100 overflow-hidden">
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
              <div className="h-0.75 rounded-full w-full" style={{ backgroundColor: color, opacity: 0.5 }} />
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
            <div className="h-0.75 w-2/3 rounded-full bg-gray-800" />
            <div className="h-0.5 w-full bg-gray-800" />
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
            <div className="h-0.75 w-2/3 rounded-full" style={{ backgroundColor: color }} />
            {line('w-full')}
            {line('w-3/4')}
            {line('w-full')}
          </div>
        </div>
      )
    case 'nordic':
      return (
        <div className={frame}>
          <div className="p-1.5 space-y-1">
            <div className="h-1 w-1/2 rounded-full bg-gray-300" />
            <div className="h-0.5 w-2.5" style={{ backgroundColor: color }} />
            <div className="pt-1 space-y-1">
              <div className="flex items-center gap-0.5"><div className="h-0.5 w-2.5 rounded-full" style={{ backgroundColor: color }} /><div className="h-px flex-1 bg-gray-200" /></div>
              {line('w-full')}
              {line('w-3/4')}
              <div className="flex items-center gap-0.5 pt-0.5"><div className="h-0.5 w-2.5 rounded-full" style={{ backgroundColor: color }} /><div className="h-px flex-1 bg-gray-200" /></div>
              {line('w-full')}
            </div>
          </div>
        </div>
      )
    case 'impact':
      return (
        <div className={frame}>
          <div className="h-4.5 p-1" style={{ backgroundColor: color }}>
            <div className="h-1 w-2/3 rounded-full bg-white/80" />
            <div className="mt-0.5 h-0.5 w-1/2 rounded-full bg-white/50" />
          </div>
          <div className="p-1.5 space-y-1">
            <div className="flex items-center gap-0.5"><div className="size-1" style={{ backgroundColor: color }} />{line('w-1/3')}</div>
            {line('w-full')}
            {line('w-2/3')}
            {line('w-full')}
          </div>
        </div>
      )
    case 'soft-sidebar':
      return (
        <div className={frame}>
          <div className="absolute inset-y-0 left-0 w-1/3" style={{ backgroundColor: color + '24' }}>
            <div className="mx-auto mt-1.5 size-2.5 rounded-full" style={{ backgroundColor: color + '66' }} />
            <div className="mt-1.5 space-y-1 px-1">{line('w-full')}{line('w-2/3')}</div>
          </div>
          <div className="absolute right-1 top-1.5 left-[40%] space-y-1">
            <div className="h-1 w-3/4 rounded-full bg-gray-400" />
            {line('w-full')}
            {line('w-4/5')}
            {line('w-full')}
          </div>
        </div>
      )
    case 'cards':
      return (
        <div className={frame + ' !bg-stone-100'}>
          <div className="m-1 h-3 rounded-sm" style={{ backgroundColor: color }} />
          <div className="mx-1 mb-1 rounded-sm bg-white p-1 space-y-0.5">{line('w-1/2')}{line('w-full')}</div>
          <div className="mx-1 rounded-sm bg-white p-1 space-y-0.5">{line('w-1/3')}{line('w-full')}</div>
        </div>
      )
    case 'swiss':
      return (
        <div className={frame}>
          <div className="h-1.5" style={{ backgroundColor: color }} />
          <div className="p-1.5 space-y-1.5">
            <div className="flex gap-1">
              <div className="h-0.75 w-3 rounded-full bg-gray-300 shrink-0" />
              {line('w-full')}
            </div>
            <div className="flex gap-1">
              <div className="h-0.75 w-3 rounded-full bg-gray-300 shrink-0" />
              {line('w-2/3')}
            </div>
          </div>
        </div>
      )
    case 'dark-sidebar':
    case 'dark-timeline':
      return (
        <div className={`${frame} !bg-gray-900`}>
          <div className="absolute inset-y-0 left-0 w-2/5" style={{ backgroundColor: color, opacity: 0.8 }} />
          <div className="absolute right-1 top-1.5 left-[45%] space-y-1">
            <div className="h-0.75 w-full rounded-full bg-gray-600" />
            <div className="h-0.75 w-2/3 rounded-full bg-gray-600" />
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
            <div className="h-0.5 w-full" style={{ backgroundColor: color, opacity: 0.6 }} />
            {line('w-full')}
            {line('w-3/4')}
          </div>
        </div>
      )
  }
}
