export type Commit = {
  sha: string
  subject: string
  date?: string
}

export type SourceKind = 'github' | 'log'

export type GenerateResult = {
  drafts: string[]
  changelog: string
  commits: Commit[]
  source: SourceKind
  repoLabel?: string
  notice?: string
}
