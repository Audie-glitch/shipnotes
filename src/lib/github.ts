import type { Commit } from '../types.ts'

export type RepoRef = {
  owner: string
  repo: string
}

export function parseRepoInput(raw: string): RepoRef | null {
  const s = raw.trim().replace(/\/+$/, '')
  if (!s) return null

  const ssh = s.match(/^git@github\.com:([^/\s]+)\/([^/\s]+?)(?:\.git)?$/i)
  if (ssh) return { owner: ssh[1], repo: stripGit(ssh[2]) }

  const noProto = s.replace(/^https?:\/\//i, '').replace(/^www\./i, '')
  const web = noProto.match(/^github\.com\/([^/\s?#]+)\/([^/\s?#]+)/i)
  if (web) return { owner: web[1], repo: stripGit(web[2]) }

  const short = s.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/)
  if (short) return { owner: short[1], repo: stripGit(short[2]) }

  return null
}

function stripGit(name: string): string {
  return name.replace(/\.git$/i, '')
}

export function repoLabel(ref: RepoRef): string {
  return `${ref.owner}/${ref.repo}`
}

type GithubCommit = {
  sha?: string
  commit?: {
    message?: string
    author?: { date?: string }
    committer?: { date?: string }
  }
}

export async function fetchRepoCommits(ref: RepoRef): Promise<Commit[]> {
  const url = `https://api.github.com/repos/${encodeURIComponent(ref.owner)}/${encodeURIComponent(ref.repo)}/commits?per_page=40`
  const res = await fetch(url, {
    headers: {
      Accept: 'application/vnd.github+json',
    },
  })

  if (!res.ok) {
    if (res.status === 404) {
      throw new Error('Repo not found or private. Paste a git log instead.')
    }
    if (res.status === 403) {
      throw new Error('GitHub rate limit or blocked request. Paste a git log instead.')
    }
    throw new Error(`GitHub returned ${res.status}. Paste a git log instead.`)
  }

  const data = (await res.json()) as unknown
  if (!Array.isArray(data)) {
    throw new Error('Unexpected GitHub response. Paste a git log instead.')
  }

  const commits: Commit[] = []
  for (const item of data as GithubCommit[]) {
    const message = item.commit?.message ?? ''
    const subject = message.split('\n')[0]?.trim()
    if (!subject) continue
    commits.push({
      sha: (item.sha ?? '').slice(0, 7),
      subject,
      date: item.commit?.author?.date ?? item.commit?.committer?.date,
    })
  }

  if (commits.length === 0) {
    throw new Error('No commits in that repo. Paste a git log instead.')
  }

  return commits
}
