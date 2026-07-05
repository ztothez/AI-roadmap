import crypto from 'node:crypto';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('.', import.meta.url));

loadEnvFile();

const APP_NAME = 'AI Roadmap';
const APP_ENV = process.env.APP_ENV || 'development';
const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT || 5173);
const CURSOR_MODEL = process.env.CURSOR_MODEL || 'claude-4-sonnet';
const MAX_BODY_BYTES = Number(process.env.MAX_BODY_MB || 25) * 1024 * 1024;
const ALLOWED_HOSTS = (process.env.ALLOWED_HOSTS || `127.0.0.1,localhost,${HOST}`)
  .split(',')
  .map(host => host.trim().toLowerCase())
  .filter(Boolean);
const ADMIN_USERNAME = process.env.APP_BASIC_AUTH_USERNAME || '';
const ADMIN_PASSWORD = process.env.APP_BASIC_AUTH_PASSWORD || '';
const AUTH_ENABLED = Boolean(ADMIN_USERNAME && ADMIN_PASSWORD);
const startedAt = Date.now();
const metrics = {
  requests: 0,
  authFailures: 0,
  hostRejections: 0,
  statusCodes: new Map(),
};

validateConfig();

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.jsx': 'text/babel; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

const server = createServer(async (req, res) => {
  req.requestId = req.headers['x-request-id'] || cryptoRandomId();
  const path = new URL(req.url, `http://${req.headers.host || 'localhost'}`).pathname;
  const publicHealth = path === '/healthz' || path === '/api/healthz';

  if (!hostAllowed(req)) {
    metrics.hostRejections += 1;
    sendJson(res, 400, { error: 'Host is not allowed.', request_id: req.requestId });
    return;
  }

  const contentLength = Number(req.headers['content-length'] || 0);
  if (contentLength > MAX_BODY_BYTES) {
    sendJson(res, 413, {
      error: 'Request body is too large.',
      max_bytes: MAX_BODY_BYTES,
      request_id: req.requestId,
    });
    return;
  }

  if (publicHealth) {
    sendJson(res, 200, {
      status: 'ok',
      app: APP_NAME,
      env: APP_ENV,
      auth_enabled: AUTH_ENABLED,
    });
    return;
  }

  if (path === '/metrics' || path === '/api/metrics') {
    if (!checkAuth(req, res)) return;
    sendMetrics(res);
    return;
  }

  if (!checkAuth(req, res)) return;

  if (req.method === 'POST' && req.url === '/route') {
    await handleRoute(req, res);
    return;
  }

  if (req.method === 'GET' || req.method === 'HEAD') {
    await serveStatic(req, res);
    return;
  }

  sendJson(res, 405, { error: 'Method not allowed.' });
});

server.listen(PORT, HOST, () => {
  const displayHost = ['127.0.0.1', '0.0.0.0', '::'].includes(HOST) ? 'localhost' : HOST;
  console.log(`Route app listening on http://${displayHost}:${PORT}/Route.html`);
});

function validateConfig() {
  if (APP_ENV.toLowerCase() !== 'production') return;
  if (!AUTH_ENABLED) {
    throw new Error('APP_BASIC_AUTH_USERNAME and APP_BASIC_AUTH_PASSWORD must be set in production.');
  }
  if (ADMIN_PASSWORD.length < 16) {
    throw new Error('APP_BASIC_AUTH_PASSWORD must be at least 16 characters in production.');
  }
  if (!ALLOWED_HOSTS.length || ALLOWED_HOSTS.includes('*')) {
    throw new Error('ALLOWED_HOSTS must be explicit in production.');
  }
}

function loadEnvFile() {
  const envPath = join(ROOT, '.env');
  if (!existsSync(envPath)) return;

  const lines = readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) continue;

    const [key, ...valueParts] = trimmed.split('=');
    if (process.env[key]) continue;

    process.env[key] = valueParts.join('=').replace(/^['"]|['"]$/g, '');
  }
}

async function handleRoute(req, res) {
  const body = await readJsonBody(req);
  const prompt = typeof body?.prompt === 'string' ? body.prompt.trim() : '';
  const task = typeof body?.task === 'string' ? body.task.trim() : '';
  const rows = Array.isArray(body?.rows) ? body.rows : [];
  const categories = Array.isArray(body?.categories) ? body.categories : [];

  if (!prompt) {
    sendJson(res, 400, { error: 'Missing prompt.' });
    return;
  }

  if (!process.env.CURSOR_API_KEY) {
    sendJson(res, 500, { error: 'CURSOR_API_KEY is not configured.' });
    return;
  }

  try {
    const response = await fetch('https://api.cursor.com/v0/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.CURSOR_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: CURSOR_MODEL,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 1024,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      if (rows.length) {
        sendJson(res, 200, { text: JSON.stringify(localRoute(task || prompt, rows, categories)) });
        return;
      }

      sendJson(res, response.status, {
        error: cursorErrorMessage(data),
      });
      return;
    }

    const text = data?.choices?.[0]?.message?.content || data?.choices?.[0]?.text || '';
    sendJson(res, 200, { text: text || JSON.stringify(localRoute(task || prompt, rows, categories)) });
  } catch (error) {
    if (rows.length) {
      sendJson(res, 200, { text: JSON.stringify(localRoute(task || prompt, rows, categories)) });
      return;
    }

    sendJson(res, 500, { error: error.message || 'Route proxy failed.' });
  }
}

async function serveStatic(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const requestedPath = url.pathname === '/' ? '/Route.html' : decodeURIComponent(url.pathname);
  const filePath = resolve(ROOT, `.${requestedPath}`);

  if (!filePath.startsWith(ROOT)) {
    sendJson(res, 403, { error: 'Forbidden.' });
    return;
  }

  try {
    const content = await readFile(filePath);
    recordStatus(200);
    res.writeHead(200, {
      'Content-Type': mimeTypes[extname(filePath)] || 'application/octet-stream',
      ...securityHeaders(req),
    });
    if (req.method !== 'HEAD') res.end(content);
    else res.end();
  } catch {
    sendJson(res, 404, { error: 'Not found.' });
  }
}

function readJsonBody(req) {
  return new Promise((resolveBody) => {
    let raw = '';
    let tooLarge = false;
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > MAX_BODY_BYTES) {
        tooLarge = true;
        req.destroy();
      }
    });
    req.on('end', () => {
      if (tooLarge) {
        resolveBody({ __tooLarge: true });
        return;
      }
      try {
        resolveBody(raw ? JSON.parse(raw) : {});
      } catch {
        resolveBody(null);
      }
    });
    req.on('error', () => resolveBody(null));
  });
}

function sendJson(res, status, body) {
  recordStatus(status);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    ...securityHeaders({ requestId: body?.request_id || cryptoRandomId() }),
  });
  res.end(JSON.stringify(body));
}

function sendMetrics(res) {
  const uptime = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
  const lines = [
    `local_app_uptime_seconds{app="${APP_NAME}"} ${uptime}`,
    `local_app_requests_total{app="${APP_NAME}"} ${metrics.requests}`,
    `local_app_auth_failures_total{app="${APP_NAME}"} ${metrics.authFailures}`,
    `local_app_host_rejections_total{app="${APP_NAME}"} ${metrics.hostRejections}`,
  ];
  for (const [status, count] of [...metrics.statusCodes.entries()].sort()) {
    lines.push(`local_app_responses_total{app="${APP_NAME}",status="${status}"} ${count}`);
  }
  const body = `${lines.join('\n')}\n`;
  recordStatus(200);
  res.writeHead(200, {
    'Content-Type': 'text/plain; version=0.0.4; charset=utf-8',
    ...securityHeaders(res.req || {}),
  });
  res.end(body);
}

function checkAuth(req, res) {
  if (!AUTH_ENABLED) return true;
  const auth = req.headers.authorization || '';
  if (!auth.toLowerCase().startsWith('basic ')) {
    metrics.authFailures += 1;
    sendAuthRequired(req, res);
    return false;
  }
  try {
    const decoded = Buffer.from(auth.slice(6), 'base64').toString('utf8');
    const [username, ...passwordParts] = decoded.split(':');
    const password = passwordParts.join(':');
    if (timingSafeEqual(username, ADMIN_USERNAME) && timingSafeEqual(password, ADMIN_PASSWORD)) {
      return true;
    }
  } catch {
    // handled by the auth failure below
  }
  metrics.authFailures += 1;
  sendAuthRequired(req, res);
  return false;
}

function sendAuthRequired(req, res) {
  const body = JSON.stringify({ error: 'Authentication required.', request_id: req.requestId });
  recordStatus(401);
  res.writeHead(401, {
    'WWW-Authenticate': 'Basic realm="Local enterprise apps"',
    'Content-Type': 'application/json; charset=utf-8',
    ...securityHeaders(req),
  });
  res.end(body);
}

function hostAllowed(req) {
  if (ALLOWED_HOSTS.includes('*')) return true;
  const raw = req.headers.host || '';
  if (!raw) return true;
  const host = raw.startsWith('[')
    ? raw.slice(1, raw.indexOf(']'))
    : raw.toLowerCase().split(':')[0];
  return ALLOWED_HOSTS.includes(host);
}

function securityHeaders(req) {
  const requestId = req?.requestId || cryptoRandomId();
  return {
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'same-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'X-Request-ID': requestId,
    'Content-Security-Policy': [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://unpkg.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "img-src 'self' data: blob: https:",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "frame-ancestors 'none'",
      "form-action 'self'",
    ].join('; '),
    ...(APP_ENV.toLowerCase() === 'production'
      ? { 'Strict-Transport-Security': 'max-age=31536000; includeSubDomains' }
      : {}),
  };
}

function recordStatus(status) {
  metrics.requests += 1;
  const key = String(status);
  metrics.statusCodes.set(key, (metrics.statusCodes.get(key) || 0) + 1);
}

function timingSafeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function cryptoRandomId() {
  return crypto.randomUUID ? crypto.randomUUID().replaceAll('-', '') : Math.random().toString(36).slice(2);
}

function cursorErrorMessage(data) {
  if (typeof data === 'string') return data;
  if (typeof data?.error === 'string') return data.error;
  return data?.error?.message || data?.message || 'Cursor API request failed.';
}

function localRoute(task, rows, categories) {
  const categoryTitles = {
    arch: 'Architecture & Systems Thinking',
    writing: 'Writing & Career Documents',
    sec: 'Security Analysis & Research',
    code: 'Active Coding & Debugging',
    life: 'General Life & Quick Tasks',
  };

  for (const category of categories) {
    if (category?.id && category?.title) categoryTitles[category.id] = category.title;
  }

  const taskTokens = tokenize(task);
  let best = rows[0] || {
    tool: 'either',
    cat: 'life',
    priority: 'Low',
    why: 'No close routing rule was available.',
    task: 'Quick factual questions',
  };
  let bestScore = -1;

  for (const row of rows) {
    if (!row || typeof row !== 'object') continue;

    const haystack = ['task', 'why', 'note', 'tool', 'cat'].map(key => String(row[key] || '')).join(' ');
    const rowTokens = tokenize(haystack);
    let score = [...taskTokens].filter(token => rowTokens.has(token)).length;

    const rowTask = String(row.task || '').toLowerCase();
    const taskLower = task.toLowerCase();
    if (rowTask && taskLower.includes(rowTask)) score += 8;
    if (String(row.tool || '').toLowerCase() && taskLower.includes(String(row.tool).toLowerCase())) score += 2;

    if (score > bestScore) {
      best = row;
      bestScore = score;
    }
  }

  const mode = recommendMode(task, best);

  return {
    tool: best.tool || 'either',
    mode: mode.id,
    mode_label: mode.label,
    mode_reason: mode.reason,
    category: categoryTitles[best.cat] || best.cat || 'General Life & Quick Tasks',
    priority: best.priority || 'Low',
    confidence: bestScore >= 3 ? 'High' : bestScore >= 1 ? 'Medium' : 'Low',
    why: best.why || 'This is the closest matching route in the local routing table.',
    playbook: best.note || `Use ${best.tool || 'the recommended tool'} for this task and keep the routing table open for context.`,
    closest_route: best.task || 'Quick factual questions',
  };
}

function recommendMode(task, row) {
  const text = `${task} ${row.task || ''} ${row.why || ''} ${row.note || ''}`.toLowerCase();
  if (row.tool === 'gpt') {
    return {
      id: 'gpt-default',
      label: 'GPT Default',
      reason: 'Use your normal ChatGPT model/context for quick life, Linux, study, and personal-history tasks.',
    };
  }

  if (row.tool === 'cursor') {
    return {
      id: 'cursor-agent',
      label: 'Cursor Agent',
      reason: 'Use Cursor Agent/Composer inside the codebase so it can edit files, run commands, and see project context.',
    };
  }

  if (row.tool === 'either') {
    return {
      id: 'either-default',
      label: 'Either default',
      reason: 'This task is low-stakes enough that whichever assistant is already open is fine.',
    };
  }

  const opusTerms = ['architecture', 'system', 'systems', 'rag', 'pipeline', 'thesis', 'methodology', 'research', 'forensics', 'veracrypt', 'multi-step', 'hard reasoning', 'complex', 'design'];
  const haikuTerms = ['quick', 'short', 'format', 'formatting', 'grammar', 'translation', 'translate', 'message', 'email', 'factual', 'small', 'simple'];

  if (opusTerms.some(term => text.includes(term)) || row.cat === 'arch') {
    return {
      id: 'claude-opus',
      label: 'Opus',
      reason: 'Use Opus when the task needs deep thinking: architecture, research, hard reasoning, or multi-step planning.',
    };
  }

  if (row.priority === 'Low' || (row.cat === 'life' && haikuTerms.some(term => text.includes(term)))) {
    return {
      id: 'claude-haiku',
      label: 'Haiku',
      reason: 'Use Haiku for quick, low-risk work like formatting, short answers, small edits, or simple messages.',
    };
  }

  return {
    id: 'claude-sonnet',
    label: 'Sonnet',
    reason: 'Use Sonnet for real work: writing, analysis, medium-complexity code, and practical research.',
  };
}

function tokenize(text) {
  const stopwords = new Set(['a', 'an', 'and', 'are', 'for', 'in', 'is', 'it', 'my', 'of', 'or', 'the', 'this', 'to', 'with', 'your', 'i', 'need', 'task']);
  return new Set(String(text).toLowerCase().match(/[a-z0-9]+/g)?.filter(token => !stopwords.has(token) && token.length > 1) || []);
}
