import type { Commit } from '../types.ts'

type Kind = 'fix' | 'add' | 'change' | 'other'

const CONV = /^(feat|fix|docs|chore|refactor|test|style|perf|build|ci|revert)(\([^)]+\))?!?:\s*/i

export function stripConventional(subject: string): string {
  return subject.replace(CONV, '').trim()
}

export function isNoise(subject: string): boolean {
  const s = subject.trim().toLowerCase()
  if (/^merge (pull request|branch|remote-tracking)\b/.test(s)) return true
  if (/^merge [a-f0-9]{7,}\b/.test(s)) return true
  if (/^(wip|tmp|typo)\b/.test(s)) return true
  return false
}

function kindOf(subject: string): Kind {
  const s = stripConventional(subject).toLowerCase()
  if (/\b(fix|fixed|fixes|bug|crash|error|broken|hotfix|patch|timeout)\b/.test(s)) return 'fix'
  if (/\b(add|added|adds|new|implement|implemented|support|introduce|introduced)\b/.test(s)) return 'add'
  if (/\b(update|updated|change|changed|improve|improved|refactor|cleanup|tweak|drop|remove)\b/.test(s)) return 'change'
  return 'other'
}

function capitalize(s: string): string {
  if (!s) return s
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function uncapitalize(s: string): string {
  if (!s) return s
  return s.charAt(0).toLowerCase() + s.slice(1)
}

function period(s: string): string {
  const t = s.trim().replace(/[.]+$/, '')
  return `${t}.`
}

function leadIn(subject: string, kind: Kind): string {
  const clean = stripConventional(subject)
  if (/^(i |i'm |i’ve |ive |we |fixed |added |updated |shipped |dropped |removed )/i.test(clean)) {
    return period(capitalize(clean))
  }

  const stripped = clean
    .replace(/^(fix|fixed|fixes|hotfix|bugfix)(:|\s)+/i, '')
    .replace(/^(add|added|adds|implement|implemented|introduce|introduced)(:|\s)+/i, '')
    .replace(/^(update|updated|change|changed|improve|improved|refactor|refactored|cleanup|clean up)(:|\s)+/i, '')
    .trim()

  switch (kind) {
    case 'fix':
      return period(`Fixed ${uncapitalize(stripped)}`)
    case 'add':
      return period(`Added ${uncapitalize(stripped)}`)
    case 'change':
      return period(`Updated ${uncapitalize(stripped)}`)
    default:
      return period(capitalize(clean))
  }
}

function themePhrase(commits: Commit[]): string {
  const kinds = commits.map((c) => kindOf(c.subject))
  const fixes = kinds.filter((k) => k === 'fix').length
  const adds = kinds.filter((k) => k === 'add').length
  const changes = kinds.filter((k) => k === 'change').length
  const parts: string[] = []
  if (fixes) parts.push(fixes === 1 ? 'a fix' : `${fixes} fixes`)
  if (adds) parts.push(adds === 1 ? 'a new piece' : `${adds} additions`)
  if (changes) parts.push(changes === 1 ? 'a cleanup' : `${changes} cleanups`)
  if (parts.length === 0) return 'a few small commits'
  if (parts.length === 1) return parts[0]
  if (parts.length === 2) return `${parts[0]} and ${parts[1]}`
  return `${parts[0]}, ${parts[1]}, and ${parts[2]}`
}

function useful(commits: Commit[]): Commit[] {
  const kept = commits.filter((c) => !isNoise(c.subject))
  return kept.length > 0 ? kept : commits
}

export function generateDrafts(commits: Commit[], repoLabel?: string): string[] {
  const list = useful(commits).slice(0, 20)
  if (list.length === 0) return []

  const where = repoLabel ? ` on ${repoLabel}` : ''
  const drafts: string[] = []

  drafts.push(
    `Shipped ${list.length === 1 ? 'one commit' : `${list.length} commits`}${where} — ${themePhrase(list)}.`,
  )

  const byKind: Record<Kind, Commit[]> = { fix: [], add: [], change: [], other: [] }
  for (const c of list) {
    byKind[kindOf(c.subject)].push(c)
  }

  const highlight = byKind.add[0] ?? byKind.fix[0] ?? byKind.change[0] ?? list[0]
  drafts.push(leadIn(highlight.subject, kindOf(highlight.subject)))

  const second =
    byKind.fix.find((c) => c !== highlight) ??
    byKind.change.find((c) => c !== highlight) ??
    list.find((c) => c !== highlight)
  if (second) {
    drafts.push(leadIn(second.subject, kindOf(second.subject)))
  }

  const bullets = list.slice(0, 4).map((c) => `• ${stripConventional(c.subject)}`)
  drafts.push(`Recent work${where}:\n${bullets.join('\n')}`)

  if (list.length >= 3) {
    drafts.push(
      `Notes from the last ${list.length} commits${where}. Mainly ${themePhrase(list)}. Nothing flashy.`,
    )
  }

  return drafts.slice(0, 5)
}

export function generateChangelog(commits: Commit[], repoLabel?: string): string {
  const header = repoLabel ? `${repoLabel} — recent commits` : 'Recent commits'
  const lines = commits.slice(0, 30).map((c) => {
    const sha = c.sha ? `${c.sha} ` : ''
    return `- ${sha}${c.subject}`
  })
  return [header, '', ...lines].join('\n')
}
