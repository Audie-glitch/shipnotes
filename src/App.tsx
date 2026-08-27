import { useMemo, useState } from 'react'
import { fetchRepoCommits, parseRepoInput, repoLabel } from './lib/github.ts'
import { generateChangelog, generateDrafts } from './lib/generate.ts'
import { SAMPLE_LOG, parseGitLog } from './lib/parseLog.ts'
import type { Commit, GenerateResult } from './types.ts'

export default function App() {
  const [repoUrl, setRepoUrl] = useState('')
  const [logText, setLogText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<GenerateResult | null>(null)
  const [copied, setCopied] = useState<string | null>(null)

  const parsedLogCount = useMemo(() => parseGitLog(logText).length, [logText])

  async function generate() {
    setBusy(true)
    setError(null)
    setCopied(null)

    const ref = parseRepoInput(repoUrl)
    let commits: Commit[] = []
    let source: GenerateResult['source'] = 'log'
    let label: string | undefined
    let notice: string | undefined

    if (ref) {
      try {
        commits = await fetchRepoCommits(ref)
        source = 'github'
        label = repoLabel(ref)
      } catch (err) {
        const fallback = parseGitLog(logText)
        if (fallback.length > 0) {
          commits = fallback
          source = 'log'
          label = repoLabel(ref)
          notice =
            err instanceof Error
              ? `${err.message} Used the pasted git log instead.`
              : 'GitHub fetch failed. Used the pasted git log instead.'
        } else {
          setBusy(false)
          setResult(null)
          setError(err instanceof Error ? err.message : 'GitHub fetch failed. Paste a git log.')
          return
        }
      }
    } else {
      commits = parseGitLog(logText)
      if (commits.length === 0) {
        setBusy(false)
        setResult(null)
        setError(
          repoUrl.trim()
            ? 'That does not look like a GitHub repo URL. Use owner/repo or paste a git log.'
            : 'Paste a public GitHub repo URL or a raw git log.',
        )
        return
      }
    }

    const drafts = generateDrafts(commits, label)
    const changelog = generateChangelog(commits, label)
    setResult({ drafts, changelog, commits, source, repoLabel: label, notice })
    setBusy(false)
  }

  async function copy(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(key)
      window.setTimeout(() => {
        setCopied((current) => (current === key ? null : current))
      }, 1400)
    } catch {
      setError('Could not copy. Select the text and copy it yourself.')
    }
  }

  function loadSample() {
    setRepoUrl('')
    setLogText(SAMPLE_LOG)
    setError(null)
    const commits = parseGitLog(SAMPLE_LOG)
    setResult({
      drafts: generateDrafts(commits),
      changelog: generateChangelog(commits),
      commits,
      source: 'log',
      notice: 'Sample log — nothing was fetched.',
    })
  }

  return (
    <div className="page">
      <header className="mast">
        <div className="brand">
          <h1>ShipNotes</h1>
          <p>Turn commit subjects into draft X posts and a short changelog. Drafts only. Nothing is posted.</p>
        </div>
        <div className="stamp">Drafts only</div>
      </header>

      <section className="panel">
        <div className="row">
          <div style={{ flex: 1 }}>
            <label htmlFor="repo">Public GitHub repo</label>
            <input
              id="repo"
              type="text"
              spellCheck={false}
              placeholder="https://github.com/owner/repo or owner/repo"
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void generate()
              }}
            />
          </div>
        </div>

        <div style={{ marginTop: 14 }}>
          <label htmlFor="log">Raw git log (or fallback if GitHub is unreachable)</label>
          <textarea
            id="log"
            spellCheck={false}
            placeholder={'git log --oneline\n# or paste a full git log'}
            value={logText}
            onChange={(e) => setLogText(e.target.value)}
          />
        </div>

        <div className="actions">
          <button className="btn" type="button" disabled={busy} onClick={() => void generate()}>
            {busy ? 'Working…' : 'Generate drafts'}
          </button>
          <button className="btn btn-ghost" type="button" onClick={loadSample}>
            Try a sample log
          </button>
        </div>

        {parsedLogCount > 0 && (
          <p className="note">{parsedLogCount} commit{parsedLogCount === 1 ? '' : 's'} in the pasted log.</p>
        )}
        {error && <p className="warn">{error}</p>}
      </section>

      {result && (
        <>
          <div className="meta">
            <span>
              {result.commits.length} commit{result.commits.length === 1 ? '' : 's'}
              {result.repoLabel ? ` · ${result.repoLabel}` : ''}
            </span>
            <span>
              {result.source === 'github' ? 'Loaded from GitHub API' : 'Built from pasted log'}
            </span>
          </div>
          {result.notice && <p className="note">{result.notice}</p>}

          <section>
            <h2>Draft posts</h2>
            <div className="drafts">
              {result.drafts.map((draft, i) => (
                <article className="card" key={draft}>
                  <pre>{draft}</pre>
                  <div className="card-foot">
                    <span>
                      {i + 1} of {result.drafts.length} · {draft.length} chars
                    </span>
                    <button className="btn btn-ghost" type="button" onClick={() => void copy(`d${i}`, draft)}>
                      {copied === `d${i}` ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section>
            <h2>Changelog</h2>
            <article className="card changelog">
              <pre>{result.changelog}</pre>
              <div className="card-foot">
                <span>Plain list from commit subjects</span>
                <button
                  className="btn btn-ghost"
                  type="button"
                  onClick={() => void copy('cl', result.changelog)}
                >
                  {copied === 'cl' ? 'Copied' : 'Copy'}
                </button>
              </div>
            </article>
          </section>

          <section>
            <h2>Subjects used</h2>
            <ol className="commits">
              {result.commits.slice(0, 20).map((c, i) => (
                <li key={`${c.sha}-${i}`}>
                  {c.sha ? `${c.sha} ` : ''}
                  {c.subject}
                </li>
              ))}
            </ol>
          </section>
        </>
      )}

      <p className="foot">
        Public unauthenticated GitHub API only. If that fails, the pasted log still works. No login, no OAuth, no posting.
      </p>
    </div>
  )
}
