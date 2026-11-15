import type { CoverLetterPreviewProps } from './shared'
import { getTypographyStyles, renderLetterBody } from './shared'
import { EditorialColumnsHeader } from '@/components/resume/templates/headers/editorial-columns'

export function EditorialColumnsCoverLetterTemplate({ data, settings }: CoverLetterPreviewProps) {
  const { personalInfo } = data
  const typo = getTypographyStyles(settings)

  return (
    <div className="p-8 bg-white h-full" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight, fontSize: typo.fontSize.base }}>
      <EditorialColumnsHeader personalInfo={personalInfo} settings={settings} />
      <div className="columns-2 gap-8">{renderLetterBody(data, settings.contentLanguage)}</div>
    </div>
  )
}
