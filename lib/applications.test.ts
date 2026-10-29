import { describe, expect, it } from 'vitest'
import { addDays, dueFollowUps, groupByStatus, isFollowUpDue, nextStatus, normalizeApplications, statusChange, summarize, todayIso } from './applications'
import type { JobApplication } from '@/types/application'

const app = (over: Partial<JobApplication>): JobApplication => ({
  id: crypto.randomUUID(), company: 'Acme', role: 'Dev', status: 'applied', url: '', date: '2026-01-01', notes: '', followUpDate: '', resumeId: '', letterId: '', updatedAt: 1, ...over,
})

describe('normalizeApplications', () => {
  it('drops junk and fills defaults', () => {
    const out = normalizeApplications([null, 5, { company: 'x' }, { id: 'a', status: 'bogus', company: 'Zed' }])
    expect(out).toHaveLength(1)
    expect(out[0]).toMatchObject({ id: 'a', status: 'applied', company: 'Zed', notes: '' })
  })

  it('returns [] for non-arrays', () => {
    expect(normalizeApplications({})).toEqual([])
    expect(normalizeApplications(undefined)).toEqual([])
  })
})

describe('groupByStatus', () => {
  it('puts every application in its column, newest first', () => {
    const groups = groupByStatus([app({ id: 'a', updatedAt: 1 }), app({ id: 'b', updatedAt: 9 }), app({ id: 'c', status: 'offer' })])
    expect(groups.applied.map((x) => x.id)).toEqual(['b', 'a'])
    expect(groups.offer).toHaveLength(1)
    expect(groups.rejected).toEqual([])
  })
})

describe('summarize', () => {
  it('computes counts and response rate over sent applications only', () => {
    const stats = summarize([
      app({ status: 'wishlist' }),
      app({ status: 'applied' }),
      app({ status: 'interview' }),
      app({ status: 'offer' }),
      app({ status: 'rejected' }),
    ])
    expect(stats).toMatchObject({ total: 5, active: 2, interviews: 1, offers: 1, responseRate: 50 })
  })

  it('has no response rate before anything is sent', () => {
    expect(summarize([app({ status: 'wishlist' })]).responseRate).toBeNull()
    expect(summarize([]).responseRate).toBeNull()
  })
})

describe('nextStatus', () => {
  it('walks the pipeline and stops at the end', () => {
    expect(nextStatus('wishlist')).toBe('applied')
    expect(nextStatus('interview')).toBe('offer')
    expect(nextStatus('offer')).toBeNull()
    expect(nextStatus('rejected')).toBeNull()
  })
})

describe('todayIso', () => {
  it('formats a local date', () => {
    expect(todayIso(new Date(2026, 2, 5))).toBe('2026-03-05')
  })
})

describe('follow-up reminders', () => {
  it('adds days across month ends', () => {
    expect(addDays('2026-10-29', 7)).toBe('2026-11-05')
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02')
  })

  it('is due on or after its date, only while the process is open', () => {
    const today = '2026-11-05'
    expect(isFollowUpDue(app({ followUpDate: '2026-11-05' }), today)).toBe(true)
    expect(isFollowUpDue(app({ followUpDate: '2026-11-06' }), today)).toBe(false)
    expect(isFollowUpDue(app({ followUpDate: '' }), today)).toBe(false)
    expect(isFollowUpDue(app({ followUpDate: '2026-11-01', status: 'interview' }), today)).toBe(true)
    expect(isFollowUpDue(app({ followUpDate: '2026-11-01', status: 'rejected' }), today)).toBe(false)
    expect(isFollowUpDue(app({ followUpDate: '2026-11-01', status: 'offer' }), today)).toBe(false)
  })

  it('lists only the due ones', () => {
    const apps = [app({ id: 'a', followUpDate: '2026-11-01' }), app({ id: 'b', followUpDate: '2026-12-01' }), app({ id: 'c' })]
    expect(dueFollowUps(apps, '2026-11-05').map((x) => x.id)).toEqual(['a'])
  })

  it('sets a reminder when applying and clears it when the process ends', () => {
    expect(statusChange(app({ status: 'wishlist' }), 'applied', '2026-10-29')).toEqual({ status: 'applied', followUpDate: '2026-11-05' })
    expect(statusChange(app({ followUpDate: '2026-11-01' }), 'applied', '2026-10-29')).toEqual({ status: 'applied' }) // keeps the one already set
    expect(statusChange(app({ followUpDate: '2026-11-01' }), 'rejected')).toEqual({ status: 'rejected', followUpDate: '' })
    expect(statusChange(app({}), 'interview')).toEqual({ status: 'interview' })
  })
})
