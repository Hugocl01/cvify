import { APPLICATION_STATUSES, type ApplicationStatus, type JobApplication } from '@/types/application'

const isStatus = (value: unknown): value is ApplicationStatus => APPLICATION_STATUSES.includes(value as ApplicationStatus)
const str = (value: unknown) => (typeof value === 'string' ? value : '')

export function todayIso(now = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

/** Coerces untrusted input (localStorage, a backup file) into well-formed applications, dropping what is unusable. */
export function normalizeApplications(raw: unknown): JobApplication[] {
  if (!Array.isArray(raw)) return []
  const out: JobApplication[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const a = item as Record<string, unknown>
    if (typeof a.id !== 'string' || !a.id) continue
    out.push({
      id: a.id,
      company: str(a.company),
      role: str(a.role),
      status: isStatus(a.status) ? a.status : 'applied',
      url: str(a.url),
      date: str(a.date) || todayIso(),
      notes: str(a.notes),
      followUpDate: str(a.followUpDate),
      resumeId: str(a.resumeId),
      letterId: str(a.letterId),
      updatedAt: typeof a.updatedAt === 'number' ? a.updatedAt : Date.now(),
    })
  }
  return out
}

export function groupByStatus(applications: JobApplication[]): Record<ApplicationStatus, JobApplication[]> {
  const groups = Object.fromEntries(APPLICATION_STATUSES.map((s) => [s, [] as JobApplication[]])) as Record<ApplicationStatus, JobApplication[]>
  for (const app of applications) groups[app.status].push(app)
  for (const status of APPLICATION_STATUSES) groups[status].sort((a, b) => b.updatedAt - a.updatedAt)
  return groups
}

export interface ApplicationStats {
  total: number
  /** Sent and still in play. */
  active: number
  interviews: number
  offers: number
  /** Share of sent applications that reached an interview or an offer (0–100), or null before any was sent. */
  responseRate: number | null
}

export function summarize(applications: JobApplication[]): ApplicationStats {
  const sent = applications.filter((a) => a.status !== 'wishlist')
  const progressed = sent.filter((a) => a.status === 'interview' || a.status === 'offer')
  return {
    total: applications.length,
    active: applications.filter((a) => a.status === 'applied' || a.status === 'interview').length,
    interviews: applications.filter((a) => a.status === 'interview').length,
    offers: applications.filter((a) => a.status === 'offer').length,
    responseRate: sent.length === 0 ? null : Math.round((progressed.length / sent.length) * 100),
  }
}

/** The column to move a card to with the quick "advance" action, or null at the end of the pipeline. */
export function nextStatus(status: ApplicationStatus): ApplicationStatus | null {
  const flow: ApplicationStatus[] = ['wishlist', 'applied', 'interview', 'offer']
  const index = flow.indexOf(status)
  return index >= 0 && index < flow.length - 1 ? flow[index + 1] : null
}

/** Days to wait before the suggested follow-up. */
export const FOLLOW_UP_DAYS = 7

export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  return todayIso(new Date(y, (m || 1) - 1, (d || 1) + days))
}

/** A follow-up is due once its date arrives, while the process is still open. */
export function isFollowUpDue(app: JobApplication, today = todayIso()): boolean {
  return app.followUpDate !== '' && app.followUpDate <= today && (app.status === 'applied' || app.status === 'interview')
}

export function dueFollowUps(applications: JobApplication[], today = todayIso()): JobApplication[] {
  return applications.filter((app) => isFollowUpDue(app, today))
}

/** Changes that go with moving an application to a new column (a reminder only makes sense while it's open). */
export function statusChange(app: JobApplication, status: ApplicationStatus, today = todayIso()): Partial<JobApplication> {
  if (status === 'applied' && !app.followUpDate) return { status, followUpDate: addDays(today, FOLLOW_UP_DAYS) }
  if (status === 'offer' || status === 'rejected' || status === 'wishlist') return { status, followUpDate: '' }
  return { status }
}
