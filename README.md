# AI Roadmap

Local-first AI routing roadmap app. It serves a browser UI and a route proxy that can call Cursor's chat completion API when configured, while keeping a deterministic local routing fallback for offline or API-error cases.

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

Copy `.env.example` into `AI_roadmap/.env` for local configuration.

Common settings:

- `CURSOR_API_KEY`: enables remote route completion
- `CURSOR_MODEL`: defaults to `claude-4-sonnet`
- `APP_ENV`: set to `production` for production validation
- `ALLOWED_HOSTS`: comma-separated host allowlist
- `APP_BASIC_AUTH_USERNAME` and `APP_BASIC_AUTH_PASSWORD`: enable Basic auth

If `CURSOR_API_KEY` is missing or the remote call fails, the app can still use its local routing fallback when the UI sends route rows.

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
