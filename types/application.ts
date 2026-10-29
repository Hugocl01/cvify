export const APPLICATION_STATUSES = ['wishlist', 'applied', 'interview', 'offer', 'rejected'] as const
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number]

export interface JobApplication {
  id: string
  company: string
  role: string
  status: ApplicationStatus
  /** Link to the posting. */
  url: string
  /** yyyy-mm-dd the application was sent (or the date it was saved, for the wishlist). */
  date: string
  notes: string
  /** yyyy-mm-dd to follow up on, or '' for none. Due once this date arrives and the process is still open. */
  followUpDate: string
  /** Ids of the CVify documents used for this application, if any. */
  resumeId: string
  letterId: string
  updatedAt: number
}
