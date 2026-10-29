import type { ContentLanguage } from '@/types/resume'

/**
 * Quick-add titles for "Other sections" — content the CV/letter itself
 * shows, so these follow `contentLanguage` (like SECTION_HEADINGS in
 * templates/shared.tsx), not the site's UI locale. Just a head start: the
 * title stays fully editable afterward, same as a blank section.
 */
export const CUSTOM_SECTION_PRESETS: Record<ContentLanguage, string[]> = {
  es: ['Voluntariado', 'Publicaciones', 'Referencias', 'Cursos y formación', 'Premios y reconocimientos'],
  en: ['Volunteering', 'Publications', 'References', 'Courses & Training', 'Awards & Honors'],
}
