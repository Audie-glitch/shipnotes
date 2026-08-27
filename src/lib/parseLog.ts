import type { Commit } from '../types.ts'

export function parseGitLog(text: string): Commit[] {
  const raw = text.replace(/\r\n/g, '\n')
  if (!raw.trim()) return []

  const full = parseFullLog(raw)
  if (full.length > 0) return dedupe(full)

  const oneline = parseOneline(raw)
  if (oneline.length > 0) return dedupe(oneline)

  return dedupe(parsePlainSubjects(raw))
}

function parseFullLog(text: string): Commit[] {
  const chunks = text.split(/^commit\s+([0-9a-f]{7,40})\b/im)
  if (chunks.length < 3) return []

  const commits: Commit[] = []
  for (let i = 1; i < chunks.length; i += 2) {
    const sha = chunks[i]?.slice(0, 7) ?? ''
    const body = chunks[i + 1] ?? ''
    const dateMatch = body.match(/^Date:\s+(.+)$/m)
    const subjectMatch = body.match(/\n\n\s*(.+)/)
    const subject = subjectMatch?.[1]?.trim()
    if (!subject) continue
    commits.push({
      sha,
      subject,
      date: dateMatch?.[1]?.trim(),
    })
  }
  return commits
}

function parseOneline(text: string): Commit[] {
  const commits: Commit[] = []
  for (const line of text.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed) continue
    const deco = trimmed.replace(/^[*|\\/_+\s-]+/, '')
    const match = deco.match(/^([0-9a-f]{7,40})\s+(.+)$/i)
    if (!match) continue
    commits.push({
      sha: match[1].slice(0, 7),
      subject: match[2].trim(),
    })
  }
  return commits
}

function parsePlainSubjects(text: string): Commit[] {
  const commits: Commit[] = []
  for (const line of text.split('\n')) {
    const subject = line.trim().replace(/^[-*•]\s+/, '')
    if (!subject) continue
    if (/^(author|date|merge|commit):/i.test(subject)) continue
    commits.push({ sha: '', subject })
  }
  return commits
}

function dedupe(commits: Commit[]): Commit[] {
  const seen = new Set<string>()
  const out: Commit[] = []
  for (const c of commits) {
    const key = `${c.sha}|${c.subject}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push(c)
  }
  return out
}

export const SAMPLE_LOG = `a1b2c3d fix session timeout on idle tabs
b2c3d4e add offline draft generation when GitHub is down
c3d4e5f parse git log --oneline and full format
d4e5f6g drop hype phrases from generated posts
e5f6g7h copy button for each draft and the changelog
f6g7h8i readme with local run steps
g7h8i9j merge pull request #12 from helper/docs
`

