# ShipNotes

Commit-to-X draft generator. Paste a public GitHub repo URL or a raw git log.
Get 3-5 first-person draft posts and a short changelog. Drafts only. Nothing is posted.

## Run

From this directory:

    npm install
    npm run dev

Dev server defaults to port 5174. If that port is taken, Vite uses the next free one.
Open the URL printed in the terminal, usually http://localhost:5174

Production build:

    npm run build
    npm run preview

## How to try it

1. Open the app in a browser.
2. Paste a public repo such as https://github.com/facebook/react and click Generate drafts.
3. Or paste a git log (oneline or full) into the log box.
4. If GitHub cannot be reached, the pasted log is still used.
5. Copy any draft or the changelog. These are drafts. Edit before posting.

Use the sample-log button to try the app fully offline.

## Behavior

- Public repo URL loads recent commits from the GitHub commits API (no credential).
- Raw git log parses oneline, full log, or a plain subject list.
- Writes 3-5 plain first-person drafts. No hype phrasing.
- Builds a short changelog from the same subjects.
- Copy buttons on each draft and the changelog.

No login, no payments, no posting.
