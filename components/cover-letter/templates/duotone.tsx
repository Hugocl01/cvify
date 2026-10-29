import type { CoverLetterPreviewProps } from './shared'
import { getTypographyStyles, fieldFallback, renderLetterBody } from './shared'

export function DuotoneCoverLetterTemplate({ data, settings }: CoverLetterPreviewProps) {
  const { personalInfo } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  return (
    <div className="h-full bg-white" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <div className="relative h-28 overflow-hidden" style={{ backgroundColor: primaryColor + '18' }}>
        <div
          className="absolute inset-y-0 left-0 w-2/3"
          style={{ backgroundColor: primaryColor, clipPath: 'polygon(0 0, 100% 0, 82% 100%, 0 100%)' }}
        />
        <div className="relative h-full flex flex-col justify-center pl-8 pr-[40%] text-white">
          <h1 className="font-bold balance" style={{ fontSize: typo.fontSize.heading }}>{personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}</h1>
          <p className="opacity-90 mt-0.5" style={{ fontSize: typo.fontSize.subheading }}>{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
        </div>
        <div className="absolute right-6 top-0 bottom-0 flex flex-col justify-center items-end text-right text-xs text-gray-600 gap-1">
          {personalInfo.email && <span>{personalInfo.email}</span>}
          {personalInfo.phone && <span>{personalInfo.phone}</span>}
          {personalInfo.location && <span>{personalInfo.location}</span>}
        </div>
      </div>

      <div className="p-7">
        {renderLetterBody(data, settings.contentLanguage)}
      </div>
    </div>
  )
}
