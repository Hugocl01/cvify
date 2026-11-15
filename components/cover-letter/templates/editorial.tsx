import type { CoverLetterPreviewProps } from './shared'
import { getTypographyStyles, fieldFallback, renderLetterBody } from './shared'
import { EditorialHeader } from '@/components/resume/templates/headers/editorial'

export function EditorialCoverLetterTemplate({ data, settings }: CoverLetterPreviewProps) {
  const { personalInfo } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_2.4fr] gap-10 p-10 bg-white h-full" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <div className="pt-2">
        <EditorialHeader personalInfo={personalInfo} settings={settings} />
      </div>

      <div>
        <h1
          className="font-bold text-gray-900 balance -ml-0.5"
          style={{ fontSize: '2.75rem', lineHeight: 1.05, letterSpacing: '-0.02em' }}
        >
          {personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}
        </h1>
        <p className="text-lg mt-2 mb-10" style={{ color: primaryColor }}>{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
        {renderLetterBody(data, settings.contentLanguage)}
      </div>
    </div>
  )
}
