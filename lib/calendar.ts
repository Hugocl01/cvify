import { safeHref } from '@/lib/sanitize'
import type { JobApplication } from '@/types/application'

/**
 * Follow-up reminders as an iCalendar file (RFC 5545), for any calendar app: one all-day event per open application
 * with a follow-up date, with an alarm that morning. Built in the browser, nothing is sent anywhere.
 *
 * Each event's UID is derived from the application's id, so importing a newer file updates the same events in
 * calendars that honour UIDs (Google, Apple, Outlook) instead of adding duplicates.
 */

/** Words for the events; the caller passes them translated so this module stays free of UI copy. */
export interface CalendarLabels {
  calendarName: string
  /** Event title, e.g. "Seguimiento: {role} · {company}". Receives the already-joined "role · company". */
  summary: (what: string) => string
  /** Used when an application has neither role nor company. */
  untitled: string
  /** Description line before the posting link. */
  postingLabel: string
}

/** Hour of the follow-up day the reminder goes off (local time of whoever imports the file). */
const ALARM_HOUR = 9

/** Applications whose follow-up belongs in the calendar: dated, and still open. */
export function followUpsForCalendar(applications: JobApplication[]): JobApplication[] {
  return applications
    .filter((app) => /^\d{4}-\d{2}-\d{2}$/.test(app.followUpDate) && (app.status === 'applied' || app.status === 'interview'))
    .sort((a, b) => a.followUpDate.localeCompare(b.followUpDate))
}

/** RFC 5545 §3.3.11: backslash, semicolon, comma and newlines are escaped in TEXT values. */
export function escapeText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r\n|\r|\n/g, '\\n')
}

/** RFC 5545 §3.1: lines longer than 75 octets are folded, continuing with a space. Never splits a UTF-8 character. */
export function foldLine(line: string): string {
  const encoder = new TextEncoder()
  if (encoder.encode(line).length <= 75) return line
  const parts: string[] = []
  let current = ''
  let size = 0
  for (const char of line) {
    const bytes = encoder.encode(char).length
    // The first line holds 75 octets; continuation lines 74 plus their leading space.
    const limit = parts.length === 0 ? 75 : 74
    if (size + bytes > limit) {
      parts.push(current)
      current = ''
      size = 0
    }
    current += char
    size += bytes
  }
  parts.push(current)
  return parts.join('\r\n ')
}

const compactDate = (iso: string) => iso.replace(/-/g, '')

function nextDay(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d + 1))
  return date.toISOString().slice(0, 10)
}

const utcStamp = (at: Date) => at.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')

export function buildFollowUpCalendar(applications: JobApplication[], labels: CalendarLabels, now: Date = new Date()): string {
  const stamp = utcStamp(now)
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CVify//Seguimiento de candidaturas//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeText(labels.calendarName)}`,
  ]

  for (const app of followUpsForCalendar(applications)) {
    const what = [app.role.trim(), app.company.trim()].filter(Boolean).join(' · ') || labels.untitled
    const link = safeHref(app.url)
    const description = [app.notes.trim(), link ? `${labels.postingLabel}: ${link}` : ''].filter(Boolean).join('\n\n')
    lines.push(
      'BEGIN:VEVENT',
      `UID:${app.id}-follow-up@cvify`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compactDate(app.followUpDate)}`,
      `DTEND;VALUE=DATE:${compactDate(nextDay(app.followUpDate))}`,
      `SUMMARY:${escapeText(labels.summary(what))}`,
      ...(description ? [`DESCRIPTION:${escapeText(description)}`] : []),
      ...(link ? [`URL:${link}`] : []),
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeText(labels.summary(what))}`,
      `TRIGGER:PT${ALARM_HOUR}H`,
      'END:VALARM',
      'END:VEVENT',
    )
  }

  lines.push('END:VCALENDAR')
  return lines.map(foldLine).join('\r\n') + '\r\n'
}
