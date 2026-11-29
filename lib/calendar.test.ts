import { describe, expect, it } from 'vitest'
import type { JobApplication } from '@/types/application'
import { buildFollowUpCalendar, escapeText, foldLine, followUpsForCalendar, type CalendarLabels } from './calendar'

const labels: CalendarLabels = {
  calendarName: 'Seguimientos CVify',
  summary: (what) => `Seguimiento: ${what}`,
  untitled: 'Candidatura',
  postingLabel: 'Oferta',
}

const app = (patch: Partial<JobApplication> = {}): JobApplication => ({
  id: 'a1', company: 'Acme', role: 'Frontend', status: 'applied', url: '', date: '2026-11-01', notes: '',
  followUpDate: '2026-12-01', resumeId: '', letterId: '', updatedAt: 1, ...patch,
})

const NOW = new Date('2026-11-29T10:20:30.456Z')
/** Unfolds and splits the file into its logical lines. */
const linesOf = (ics: string) => ics.replace(/\r\n /g, '').split('\r\n').filter(Boolean)

describe('followUpsForCalendar', () => {
  it('keeps open applications with a follow-up date, soonest first', () => {
    const picked = followUpsForCalendar([
      app({ id: 'late', followUpDate: '2026-12-20' }),
      app({ id: 'none', followUpDate: '' }),
      app({ id: 'offer', status: 'offer' }),
      app({ id: 'rejected', status: 'rejected' }),
      app({ id: 'wish', status: 'wishlist' }),
      app({ id: 'soon', status: 'interview', followUpDate: '2026-12-02' }),
      app({ id: 'bad', followUpDate: 'mañana' }),
    ])
    expect(picked.map((a) => a.id)).toEqual(['soon', 'late'])
  })
})

describe('buildFollowUpCalendar', () => {
  it('writes one all-day event per follow-up, with a stable UID and a morning alarm', () => {
    const lines = linesOf(buildFollowUpCalendar([app()], labels, NOW))
    expect(lines[0]).toBe('BEGIN:VCALENDAR')
    expect(lines.at(-1)).toBe('END:VCALENDAR')
    expect(lines).toContain('X-WR-CALNAME:Seguimientos CVify')
    expect(lines).toContain('UID:a1-follow-up@cvify')
    expect(lines).toContain('DTSTAMP:20261129T102030Z')
    expect(lines).toContain('DTSTART;VALUE=DATE:20261201')
    expect(lines).toContain('DTEND;VALUE=DATE:20261202')
    expect(lines).toContain('SUMMARY:Seguimiento: Frontend · Acme')
    expect(lines).toContain('TRIGGER:PT9H')
  })

  it('ends an event on the last day of a month or year correctly', () => {
    const lines = linesOf(buildFollowUpCalendar([app({ followUpDate: '2026-12-31' })], labels, NOW))
    expect(lines).toContain('DTEND;VALUE=DATE:20270101')
  })

  it('uses CRLF line endings throughout', () => {
    const ics = buildFollowUpCalendar([app()], labels, NOW)
    expect(ics.endsWith('\r\n')).toBe(true)
    expect(ics.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/)
  })

  it('puts notes and a safe posting link in the description, and drops unsafe links', () => {
    const safe = linesOf(buildFollowUpCalendar([app({ notes: 'Hablar con Ana, RRHH; llamar', url: 'acme.com/jobs/1' })], labels, NOW))
    expect(safe).toContain('DESCRIPTION:Hablar con Ana\\, RRHH\\; llamar\\n\\nOferta: https://acme.com/jobs/1')
    expect(safe).toContain('URL:https://acme.com/jobs/1')

    const unsafe = linesOf(buildFollowUpCalendar([app({ url: 'javascript:alert(1)' })], labels, NOW))
    expect(unsafe.some((l) => l.startsWith('URL:'))).toBe(false)
    expect(unsafe.join('\n')).not.toContain('javascript')
  })

  it('names an application with neither role nor company', () => {
    const lines = linesOf(buildFollowUpCalendar([app({ role: ' ', company: '' })], labels, NOW))
    expect(lines).toContain('SUMMARY:Seguimiento: Candidatura')
  })

  it('is a valid empty calendar when there is nothing to remind', () => {
    const lines = linesOf(buildFollowUpCalendar([app({ followUpDate: '' })], labels, NOW))
    expect(lines.some((l) => l === 'BEGIN:VEVENT')).toBe(false)
    expect(lines.at(-1)).toBe('END:VCALENDAR')
  })
})

describe('text encoding', () => {
  it('escapes the characters RFC 5545 reserves', () => {
    expect(escapeText('a\\b;c,d\ne')).toBe('a\\\\b\\;c\\,d\\ne')
  })

  it('folds long lines at 75 octets without splitting a multi-byte character', () => {
    const line = `SUMMARY:${'ñ'.repeat(80)}`
    const folded = foldLine(line)
    const encoder = new TextEncoder()
    for (const part of folded.split('\r\n')) expect(encoder.encode(part).length).toBeLessThanOrEqual(75)
    expect(folded.replace(/\r\n /g, '')).toBe(line)
    expect(foldLine('SHORT:ok')).toBe('SHORT:ok')
  })
})
