# AI Roadmap

Route a task to one owner using Roosa’s AI Team Ownership rules.

| Owner | Role | Responsibility |
| --- | --- | --- |
| Codex | Lead Developer | Build features, debug code, write tests, commit changes, and verify claims against local files. |
| Claude Code | Code Reviewer & Backup Dev | Review diffs, run tests, and check regressions, security, and production readiness. |
| Antigravity | Scrum Master, Release & Vault Manager | Maintain Jira, Confluence and SecondBrain, check the running frontend, and manage releases. |
| Claude (chat) | Architect, Study Guide & Career Master | Own architecture, planning, study guidance, second opinions and the master Career Doc. |
| Kip | Job Watch & Application Drafts | Track jobs and deadlines and draft applications. |
| Gemini | Multimodal & Long-Context Researcher | Analyze large PDFs, decks, video and audio, and create visual mockups. |
| Cursor | Inactive / Bench | Spare editor with no default ownership. |

Codex builds and commits. Claude Code reviews the diff, runs tests and returns findings to Codex. After Roosa approves, Antigravity deploys to cPanel and updates Jira. Kip leaves application submission to Roosa and never edits code. Gemini research can use the web app, AI Studio or NotebookLM.

## Run

Python server:

```bash
python3 AI_roadmap/server.py
```

Node server:

```bash
cd AI_roadmap
npm start
```

Open `http://localhost:5173/Route.html`.

## Configuration

Both servers route locally without an API key. The browser UI loads React and Babel from a CDN on first use.

For optional Together AI routing, set `TOGETHER_API_KEY` in the server environment or in an ignored `AI_roadmap/.env` file. Override the default `MiniMaxAI/MiniMax-M3.1-Flash` model with `TOGETHER_MODEL`. If Together AI fails or returns an unknown owner, the server uses its local rules.

## Enterprise Runtime

The Python server and Node server both provide:

- production config validation
- optional Basic auth
- allowed host checks
- request IDs
- security headers
- `/healthz`
- `/metrics`
- request body limits

## Data Safety

The repository intentionally excludes local `.env`, routing spreadsheets, generated archives, sketches, TLS keys, caches, and other private local artifacts.
