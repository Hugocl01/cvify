import type { CoverLetterData } from '@/types/cover-letter'

function paragraphs(texts: string[]): CoverLetterData['bodyParagraphs'] {
  return texts.map((text) => ({ id: crypto.randomUUID(), text }))
}

const SAMPLES: Record<'es' | 'en', Omit<CoverLetterData, 'personalInfo'>> = {
  es: {
    recipient: {
      companyName: 'Acme Corp',
      hiringManagerName: 'Equipo de Selección',
      role: 'Desarrollador/a Frontend',
      address: 'Calle Mayor 1, Madrid',
    },
    date: new Date().toISOString().slice(0, 10),
    subject: 'Solicitud para el puesto de Desarrollador/a Frontend',
    greeting: 'Estimado equipo de selección,',
    bodyParagraphs: paragraphs([
      'Me dirijo a ustedes para expresar mi interés en la vacante de Desarrollador/a Frontend publicada recientemente. Cuento con varios años de experiencia construyendo interfaces web modernas y creo que mi perfil se ajusta bien a lo que buscan.',
      'En mi puesto actual he liderado la migración de una aplicación crítica a una arquitectura basada en componentes, mejorando el rendimiento percibido y reduciendo el tiempo de carga en más de un 30%. Disfruto especialmente trabajando en equipos multidisciplinares donde el diseño y la ingeniería van de la mano.',
      'Me encantaría tener la oportunidad de conversar sobre cómo puedo aportar valor a su equipo. Quedo a su disposición para una entrevista en el momento que mejor les convenga.',
    ]),
    closing: 'Atentamente,',
    signatureName: '',
  },
  en: {
    recipient: {
      companyName: 'Acme Corp',
      hiringManagerName: 'Hiring Team',
      role: 'Frontend Developer',
      address: '1 Main Street, New York',
    },
    date: new Date().toISOString().slice(0, 10),
    subject: 'Application for the Frontend Developer position',
    greeting: 'Dear Hiring Team,',
    bodyParagraphs: paragraphs([
      "I'm writing to express my interest in the Frontend Developer position you recently posted. I have several years of experience building modern web interfaces and believe my background is a strong match for what you're looking for.",
      'In my current role, I led the migration of a critical application to a component-based architecture, improving perceived performance and cutting load times by over 30%. I particularly enjoy working in cross-functional teams where design and engineering work closely together.',
      "I'd welcome the chance to discuss how I can contribute to your team. I'm happy to interview at whatever time works best for you.",
    ]),
    closing: 'Sincerely,',
    signatureName: '',
  },
}

/** Mirrors lib/sample-resume.ts's "load sample" affordance, for the cover-letter editor. */
export function generateSampleCoverLetter(locale: 'es' | 'en' = 'es'): Omit<CoverLetterData, 'personalInfo'> {
  return SAMPLES[locale]
}
