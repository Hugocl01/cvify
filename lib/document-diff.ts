import type { PersonalInfo, ResumeData } from '@/types/resume'
import type { CoverLetterData } from '@/types/cover-letter'

/**
 * Structural diff between two versions of the same kind of document (a snapshot vs the live CV, or a CV vs its
 * adapted copy). List items are paired by id — duplicating a document keeps them — falling back to their visible
 * label, so an entry rewritten in place reads as "changed" rather than "removed + added". Field and section names
 * are returned as keys; only user content travels as text, and the UI translates the rest.
 */

type DocData = ResumeData | CoverLetterData

export type TextPart = { type: 'same' | 'add' | 'del'; text: string }

/** Every section a diff can report. Closed on purpose: the UI translates each one (`editor.history.sections.*`). */
export type SectionId =
  | 'personalInfo' | 'summary' | 'experiences' | 'education' | 'skills' | 'languages' | 'certifications' | 'projects'
  | 'customSection' | 'sectionOrder' | 'recipient' | 'letter' | 'bodyParagraphs' | 'closing'

/** Every field a diff can report, translated by the UI (`editor.history.fields.*`). */
export type FieldKey =
  | 'photo' | 'fullName' | 'jobTitle' | 'email' | 'phone' | 'location' | 'website' | 'linkedin' | 'summary'
  | 'position' | 'company' | 'startDate' | 'endDate' | 'description' | 'degree' | 'institution'
  | 'name' | 'level' | 'issuer' | 'date' | 'url' | 'technologies' | 'title' | 'subtitle' | 'sectionTitle'
  | 'companyName' | 'hiringManagerName' | 'role' | 'address' | 'subject' | 'greeting' | 'text' | 'closing' | 'signatureName'

export interface FieldChange {
  /** Field key (`fullName`, `description`…); the UI turns it into a label. */
  field: FieldKey
  before: string
  after: string
  parts: TextPart[]
  /** Only for `photo`: the two images (null = no photo). Text fields are empty then — a photo isn't diffed as text. */
  images?: { before: string | null; after: string | null }
}

export type EntryStatus = 'added' | 'removed' | 'changed'

export interface DiffEntry {
  status: EntryStatus
  /** User-visible name of a list item (e.g. "Frontend · Acme"; empty when untitled), or null for a group of plain fields. */
  label: string | null
  /** Changed fields; empty for whole items added or removed. */
  fields: FieldChange[]
}

export interface SectionDiff {
  /** Section key (`personalInfo`, `experiences`, `customSection`…). */
  id: SectionId
  /** User-given title — only custom sections have one. */
  title?: string
  /** Set when the whole section (a custom one) was added or removed. */
  status?: Exclude<EntryStatus, 'changed'>
  /** The items that exist in both versions are in a different order. */
  reordered?: boolean
  entries: DiffEntry[]
}

/* ------------------------------------------------------------------ text */

/** Above this many token pairs the LCS table gets too costly; the field is shown as replaced wholesale. */
const MAX_LCS_CELLS = 400_000

function pushPart(parts: TextPart[], type: TextPart['type'], text: string) {
  if (!text) return
  const last = parts[parts.length - 1]
  if (last && last.type === type) last.text += text
  else parts.push({ type, text })
}

/** Word-level diff (whitespace kept as its own tokens), merged into runs of the same kind. */
export function diffText(before: string, after: string): TextPart[] {
  if (before === after) return before ? [{ type: 'same', text: before }] : []
  const a = before.split(/(\s+)/).filter(Boolean)
  const b = after.split(/(\s+)/).filter(Boolean)
  const parts: TextPart[] = []

  if (a.length * b.length > MAX_LCS_CELLS) {
    pushPart(parts, 'del', before)
    pushPart(parts, 'add', after)
    return parts
  }

  // lcs[i][j] = length of the LCS of a[i..] and b[j..], filled back to front so the walk below goes forwards.
  const width = b.length + 1
  const lcs = new Uint32Array((a.length + 1) * width)
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lcs[i * width + j] = a[i] === b[j] ? lcs[(i + 1) * width + j + 1] + 1 : Math.max(lcs[(i + 1) * width + j], lcs[i * width + j + 1])
    }
  }

  let i = 0
  let j = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      pushPart(parts, 'same', a[i])
      i++
      j++
    } else if (lcs[(i + 1) * width + j] >= lcs[i * width + j + 1]) {
      pushPart(parts, 'del', a[i++])
    } else {
      pushPart(parts, 'add', b[j++])
    }
  }
  while (i < a.length) pushPart(parts, 'del', a[i++])
  while (j < b.length) pushPart(parts, 'add', b[j++])
  return groupEdits(parts)
}

/**
 * Turns "~~Ingeniera de~~ Chef ~~Software~~ Ejecutiva" into "~~Ingeniera de Software~~ Chef Ejecutiva": a run of
 * edits split only by whitespace reads as one replacement, with everything removed shown before everything added.
 */
function groupEdits(parts: TextPart[]): TextPart[] {
  const out: TextPart[] = []
  let del = ''
  let add = ''
  const flush = () => {
    pushPart(out, 'del', del)
    pushPart(out, 'add', add)
    del = add = ''
  }
  parts.forEach((part, index) => {
    if (part.type === 'del') del += part.text
    else if (part.type === 'add') add += part.text
    else if ((del || add) && !part.text.trim() && parts[index + 1] && parts[index + 1].type !== 'same') {
      del += part.text
      add += part.text
    } else {
      flush()
      pushPart(out, 'same', part.text)
    }
  })
  flush()
  return out
}

/* ---------------------------------------------------------------- fields */

type Getter<T> = (item: T) => string
type Getters<T> = Partial<Record<FieldKey, Getter<T>>>

function fieldChanges<T>(before: T, after: T, fields: Getters<T>): FieldChange[] {
  const out: FieldChange[] = []
  for (const [field, get] of Object.entries(fields) as [FieldKey, Getter<T>][]) {
    const a = (get(before) ?? '').trim()
    const b = (get(after) ?? '').trim()
    if (a !== b) out.push({ field, before: a, after: b, parts: diffText(a, b) })
  }
  return out
}

/** A section made of plain fields (personal info, summary…): one entry holding every field that changed. */
function plainSection<T>(id: SectionId, before: T, after: T, fields: Getters<T>): SectionDiff | null {
  const changed = fieldChanges(before, after, fields)
  return changed.length ? { id, entries: [{ status: 'changed', label: null, fields: changed }] } : null
}

const pick = <T,>(...keys: (keyof T & FieldKey)[]) =>
  Object.fromEntries(keys.map((k) => [k, (item: T) => String(item[k] ?? '')])) as Getters<T>

/* ----------------------------------------------------------------- lists */

interface ListSpec<T> {
  label: Getter<T>
  fields: Getters<T>
}

/** Pairs items by id, then pairs what is left by identical (non-empty) label, in order; returns the pairs and the removed items. */
function pairItems<T extends { id: string }>(before: T[], after: T[], label: Getter<T>) {
  const pairs: [T, T][] = []
  const afterById = new Map(after.map((item) => [item.id, item]))
  const usedAfter = new Set<T>()
  const unmatchedBefore: T[] = []

  for (const item of before) {
    const match = afterById.get(item.id)
    if (match && !usedAfter.has(match)) {
      pairs.push([item, match])
      usedAfter.add(match)
    } else {
      unmatchedBefore.push(item)
    }
  }

  const removed: T[] = []
  for (const item of unmatchedBefore) {
    const key = label(item)
    const match = key ? after.find((candidate) => !usedAfter.has(candidate) && label(candidate) === key) : undefined
    if (match) {
      pairs.push([item, match])
      usedAfter.add(match)
    } else {
      removed.push(item)
    }
  }

  // Whatever in `after` isn't in a pair is new; callers find it by walking `after`.
  return { pairs, removed }
}

function listSection<T extends { id: string }>(id: SectionId, before: T[], after: T[], spec: ListSpec<T>, title?: string): SectionDiff | null {
  const { pairs, removed } = pairItems(before, after, spec.label)
  const entries: DiffEntry[] = []

  // Walk in the new order so the diff reads like the current document; removals go last.
  const pairByAfter = new Map(pairs.map(([a, b]) => [b, a]))
  for (const item of after) {
    const previous = pairByAfter.get(item)
    if (!previous) {
      entries.push({ status: 'added', label: spec.label(item), fields: [] })
      continue
    }
    const changed = fieldChanges(previous, item, spec.fields)
    if (changed.length) entries.push({ status: 'changed', label: spec.label(item) || spec.label(previous), fields: changed })
  }
  for (const item of removed) entries.push({ status: 'removed', label: spec.label(item), fields: [] })

  // Reordered: the items present in both versions don't appear in the same relative order.
  const beforeIndex = new Map(before.map((item, index) => [item, index]))
  const pairedInNewOrder = after.filter((item) => pairByAfter.has(item)).map((item) => beforeIndex.get(pairByAfter.get(item)!)!)
  const reordered = pairedInNewOrder.some((index, k) => k > 0 && index < pairedInNewOrder[k - 1])

  if (!entries.length && !reordered) return null
  return { id, title, reordered: reordered || undefined, entries }
}

/** Plain strings (skills): set difference, no "changed" state. */
function stringListSection(id: SectionId, before: string[], after: string[]): SectionDiff | null {
  const norm = (s: string) => s.trim().toLowerCase()
  const beforeSet = new Set(before.map(norm))
  const afterSet = new Set(after.map(norm))
  const entries: DiffEntry[] = [
    ...after.filter((s) => s.trim() && !beforeSet.has(norm(s))).map((s): DiffEntry => ({ status: 'added', label: s.trim(), fields: [] })),
    ...before.filter((s) => s.trim() && !afterSet.has(norm(s))).map((s): DiffEntry => ({ status: 'removed', label: s.trim(), fields: [] })),
  ]
  const kept = after.map(norm).filter((s) => beforeSet.has(s))
  const keptBefore = before.map(norm).filter((s) => afterSet.has(s))
  const reordered = kept.join('\u0000') !== keptBefore.join('\u0000')
  if (!entries.length && !reordered) return null
  return { id, reordered: reordered || undefined, entries }
}

const join = (...parts: string[]) => parts.map((p) => p.trim()).filter(Boolean).join(' · ')
const excerpt = (text: string, max = 60) => {
  const flat = text.trim().replace(/\s+/g, ' ')
  return flat.length > max ? `${flat.slice(0, max - 1).trimEnd()}…` : flat
}

/* -------------------------------------------------------------- documents */

const PERSONAL_FIELDS = pick<PersonalInfo>('fullName', 'jobTitle', 'email', 'phone', 'location', 'website', 'linkedin')

export interface DiffOptions {
  /**
   * Compare the profile photo too. Off for versions from the old localStorage history, which were stored without the
   * photo: every one of them would otherwise read as "photo removed".
   */
  photo?: boolean
}

/** Contact details, plus the photo when asked for. */
function personalSection(a: PersonalInfo, b: PersonalInfo, options: DiffOptions): SectionDiff | null {
  const changed = fieldChanges(a, b, PERSONAL_FIELDS)
  if (options.photo && (a.photo ?? null) !== (b.photo ?? null)) {
    changed.unshift({ field: 'photo', before: '', after: '', parts: [], images: { before: a.photo ?? null, after: b.photo ?? null } })
  }
  return changed.length ? { id: 'personalInfo', entries: [{ status: 'changed', label: null, fields: changed }] } : null
}

function diffResume(a: ResumeData, b: ResumeData, options: DiffOptions): SectionDiff[] {
  const sections: (SectionDiff | null)[] = [
    personalSection(a.personalInfo, b.personalInfo, options),
    plainSection('summary', a, b, { summary: (d) => d.summary }),
    listSection('experiences', a.experiences, b.experiences, {
      label: (e) => join(e.position, e.company),
      fields: pick('position', 'company', 'startDate', 'endDate', 'description'),
    }),
    listSection('education', a.education, b.education, {
      label: (e) => join(e.degree, e.institution),
      fields: pick('degree', 'institution', 'startDate', 'endDate', 'description'),
    }),
    stringListSection('skills', a.skills, b.skills),
    listSection('languages', a.languages, b.languages, {
      label: (l) => l.name.trim(),
      fields: pick('name', 'level'),
    }),
    listSection('certifications', a.certifications, b.certifications, {
      label: (c) => join(c.name, c.issuer),
      fields: pick('name', 'issuer', 'date', 'url'),
    }),
    listSection('projects', a.projects, b.projects, {
      label: (p) => p.name.trim(),
      fields: { ...pick('name', 'description', 'url'), technologies: (p) => p.technologies.join(', ') },
    }),
  ]

  // Custom sections: each is its own block, paired like any list item.
  const customLabel = (s: ResumeData['customSections'][number]) => s.title.trim()
  const { pairs, removed } = pairItems(a.customSections, b.customSections, customLabel)
  const pairByAfter = new Map(pairs.map(([x, y]) => [y, x]))
  for (const section of b.customSections) {
    const previous = pairByAfter.get(section)
    if (!previous) {
      sections.push({ id: 'customSection', title: section.title.trim(), status: 'added', entries: [] })
      continue
    }
    const items = listSection('customSection', previous.items, section.items, {
      label: (i) => i.title.trim(),
      fields: pick('title', 'subtitle', 'date', 'description'),
    }, section.title.trim())
    const renamed = previous.title.trim() !== section.title.trim()
    if (renamed) {
      const rename: DiffEntry = { status: 'changed', label: null, fields: fieldChanges(previous, section, { sectionTitle: (s) => s.title }) }
      sections.push({ id: 'customSection', title: section.title.trim(), reordered: items?.reordered, entries: [rename, ...(items?.entries ?? [])] })
    } else if (items) {
      sections.push(items)
    }
  }
  for (const section of removed) sections.push({ id: 'customSection', title: section.title.trim(), status: 'removed', entries: [] })

  if (a.sectionOrder.join() !== b.sectionOrder.join()) sections.push({ id: 'sectionOrder', reordered: true, entries: [] })
  return sections.filter((s): s is SectionDiff => s !== null)
}

function diffLetter(a: CoverLetterData, b: CoverLetterData, options: DiffOptions): SectionDiff[] {
  const sections: (SectionDiff | null)[] = [
    personalSection(a.personalInfo, b.personalInfo, options),
    plainSection('recipient', a.recipient, b.recipient, pick('companyName', 'hiringManagerName', 'role', 'address')),
    plainSection('letter', a, b, pick('date', 'subject', 'greeting')),
    listSection('bodyParagraphs', a.bodyParagraphs, b.bodyParagraphs, {
      label: (p) => excerpt(p.text),
      fields: { text: (p) => p.text },
    }),
    plainSection('closing', a, b, pick('closing', 'signatureName')),
  ]
  return sections.filter((s): s is SectionDiff => s !== null)
}

const isResume = (data: DocData): data is ResumeData => 'experiences' in data

/** Changes that turn `before` into `after`, grouped by section in document order. Mixed kinds compare as empty. */
export function diffDocuments(before: DocData, after: DocData, options: DiffOptions = {}): SectionDiff[] {
  if (isResume(before) && isResume(after)) return diffResume(before, after, options)
  if (!isResume(before) && !isResume(after)) return diffLetter(before, after, options)
  return []
}

/** Totals for the summary line: one per item added / removed / changed, one per plain field changed. */
export function countChanges(sections: SectionDiff[]) {
  const totals = { added: 0, removed: 0, changed: 0 }
  for (const section of sections) {
    if (section.status) {
      totals[section.status]++
      continue
    }
    if (section.reordered) totals.changed++
    for (const entry of section.entries) {
      if (entry.label === null) totals.changed += entry.fields.length
      else totals[entry.status]++
    }
  }
  return totals
}
