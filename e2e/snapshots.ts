import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import type { TestInfo } from '@playwright/test'

/**
 * Snapshot tests that compare what the app *renders*, not pixels: each page's HTML is reduced to a short hash and
 * checked against `e2e/__snapshots__/<name>.json`. A change to a template, to the editor's markup or to a class
 * name shows up as a named entry that no longer matches; the actual HTML of every mismatch is attached to the test
 * report to diff against `git stash`'d output.
 *
 * After a change you meant to make:   UPDATE_SNAPSHOTS=1 pnpm e2e e2e/visual-*.spec.ts
 * To see what differs between two runs: SNAPSHOT_DUMP=some/folder (writes every page's HTML there).
 */

const DIR = path.join(process.cwd(), 'e2e', '__snapshots__')
const UPDATE = process.env.UPDATE_SNAPSHOTS === '1'

export const hashOf = (html: string) => createHash('sha256').update(html).digest('hex').slice(0, 16)

export async function compareSnapshots(name: string, actual: Record<string, string>, testInfo: TestInfo): Promise<string[]> {
  const file = path.join(DIR, `${name}.json`)
  if (process.env.SNAPSHOT_DUMP) {
    // Debugging aid: write every page's HTML to this folder (one run's folder can be diffed against another's).
    mkdirSync(process.env.SNAPSHOT_DUMP, { recursive: true })
    for (const [key, html] of Object.entries(actual)) writeFileSync(path.join(process.env.SNAPSHOT_DUMP, `${name}-${key.replace(/[^\w.-]+/g, '_')}.html`), html.replace(/></g, '>\n<'))
  }
  const hashes = Object.fromEntries(Object.entries(actual).map(([key, html]) => [key, hashOf(html)]))

  if (UPDATE || !existsSync(file)) {
    mkdirSync(DIR, { recursive: true })
    const previous: Record<string, string> = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}
    writeFileSync(file, JSON.stringify({ ...previous, ...hashes }, Object.keys({ ...previous, ...hashes }).sort(), 2) + '\n')
    return []
  }

  const expected: Record<string, string> = JSON.parse(readFileSync(file, 'utf8'))
  const mismatches = Object.keys(hashes).filter((key) => expected[key] !== hashes[key])
  for (const key of mismatches) {
    // Written under the test's output folder (test-results/…), so it can be diffed against another run's.
    const file = testInfo.outputPath(`${key.replace(/[^\w.-]+/g, '_')}.html`)
    writeFileSync(file, actual[key].replace(/></g, '>\n<'))
    await testInfo.attach(path.basename(file), { path: file, contentType: 'text/html' })
  }
  return mismatches.map((key) => (expected[key] ? key : `${key} (no snapshot yet)`))
}
