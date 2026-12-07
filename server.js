// Live Translator: local HTTP server.
// Serves the single-page app, issues short-lived Azure Speech tokens and
// proxies text translation to Azure Translator. Permanent keys never leave
// this process and are never logged.

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { byLocale, TRANSLATOR_CODES } from './public/languages.js';

const ROOT = dirname(fileURLToPath(import.meta.url));
const HOST = '127.0.0.1';
const PORT = Number(process.env.PORT) || 3000;
const DEMO = process.argv.includes('--demo');

const env = (name) => (process.env[name] || '').trim();
const config = {
  speechKey: env('AZURE_SPEECH_KEY'),
  speechRegion: env('AZURE_SPEECH_REGION'),
  translatorKey: env('AZURE_TRANSLATOR_KEY'),
  translatorRegion: env('AZURE_TRANSLATOR_REGION'),
  defaultLanguages: (env('DEFAULT_LANGUAGES') || 'en-US,es-ES').split(',').map((s) => s.trim()),
  maxActiveMinutes: Number(env('MAX_ACTIVE_MINUTES')) || 300,
};

// ---------- Startup validation ----------

const [defA, defB] = config.defaultLanguages.map(byLocale);
if (config.defaultLanguages.length !== 2 || !defA || !defB || defA === defB) {
  console.error(
    `DEFAULT_LANGUAGES must be two different supported locales (e.g. en-US,es-ES); got "${config.defaultLanguages.join(',')}".`,
  );
  process.exit(1);
}
config.defaultLanguages = [defA.locale, defB.locale];

const missing = [
  ['AZURE_SPEECH_KEY', config.speechKey],
  ['AZURE_SPEECH_REGION', config.speechRegion],
  ['AZURE_TRANSLATOR_KEY', config.translatorKey],
  ['AZURE_TRANSLATOR_REGION', config.translatorRegion],
].filter(([, v]) => !v).map(([k]) => k);

const speechReady = Boolean(config.speechKey && config.speechRegion);
const translatorReady = Boolean(config.translatorKey && config.translatorRegion);

// ---------- Static files (explicit allow-list only) ----------

const STATIC = {
  '/': ['public/index.html', 'text/html; charset=utf-8'],
  '/index.html': ['public/index.html', 'text/html; charset=utf-8'],
  '/styles.css': ['public/styles.css', 'text/css; charset=utf-8'],
  '/app.js': ['public/app.js', 'text/javascript; charset=utf-8'],
  '/languages.js': ['public/languages.js', 'text/javascript; charset=utf-8'],
  '/demo.js': ['public/demo.js', 'text/javascript; charset=utf-8'],
  '/theme.js': ['public/theme.js', 'text/javascript; charset=utf-8'],
  '/favicon.svg': ['public/favicon.svg', 'image/svg+xml'],
  '/vendor/speech-sdk.js': [
    'node_modules/microsoft-cognitiveservices-speech-sdk/distrib/browser/microsoft.cognitiveservices.speech.sdk.bundle-min.js',
    'text/javascript; charset=utf-8',
  ],
};

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self' blob:", // the Speech SDK loads its audio worklet from a blob URL
    "style-src 'self'",
    "img-src 'self' data:",
    "connect-src 'self' wss://*.stt.speech.microsoft.com https://*.stt.speech.microsoft.com",
    "frame-ancestors 'none'",
  ].join('; '),
};

// ---------- Helpers ----------

function send(res, status, body, headers = {}) {
  const isJson = typeof body !== 'string' && !Buffer.isBuffer(body);
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    ...(isJson ? { 'Content-Type': 'application/json; charset=utf-8' } : {}),
    ...headers,
  });
  res.end(isJson ? JSON.stringify(body) : body);
}

const fail = (res, status, code, message) => send(res, status, { error: { code, message } }, { 'Cache-Control': 'no-store' });

const allowedHosts = new Set([`127.0.0.1:${PORT}`, `localhost:${PORT}`]);
const allowedOrigins = new Set([`http://127.0.0.1:${PORT}`, `http://localhost:${PORT}`]);

// Same-origin only: reject cross-origin API calls and DNS-rebinding hosts.
function isSameOrigin(req) {
  if (!allowedHosts.has(req.headers.host)) return false;
  const origin = req.headers.origin;
  if (origin && !allowedOrigins.has(origin)) return false;
  const site = req.headers['sec-fetch-site'];
  if (site && site !== 'same-origin' && site !== 'none') return false;
  return true;
}

async function readJson(req, limit = 8 * 1024) {
  if (!String(req.headers['content-type'] || '').startsWith('application/json')) {
    throw Object.assign(new Error('Expected application/json'), { status: 415 });
  }
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw Object.assign(new Error('Request too large'), { status: 413 });
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
  } catch {
    throw Object.assign(new Error('Invalid JSON'), { status: 400 });
  }
}

// Map an upstream Azure status to an error code the browser understands.
function upstreamError(status) {
  if (status === 401) return ['auth', 'Azure rejected the key or region.'];
  if (status === 403) return ['quota', 'Azure free-tier quota is exhausted.'];
  if (status === 429) return ['throttled', 'Azure is rate limiting requests.'];
  return ['upstream', `Azure returned ${status}.`];
}

// ---------- API handlers ----------

async function speechToken(req, res) {
  if (!speechReady) return fail(res, 503, 'config', 'Azure Speech key or region is missing.');
  let upstream;
  try {
    upstream = await fetch(`https://${config.speechRegion}.api.cognitive.microsoft.com/sts/v1.0/issueToken`, {
      method: 'POST',
      headers: { 'Ocp-Apim-Subscription-Key': config.speechKey, 'Content-Length': '0' },
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    return fail(res, 504, 'network', 'Could not reach Azure Speech.');
  }
  if (!upstream.ok) {
    const [code, message] = upstreamError(upstream.status);
    return fail(res, 502, code, message);
  }
  const token = await upstream.text();
  send(res, 200, { token, region: config.speechRegion }, { 'Cache-Control': 'no-store' });
}

async function translate(req, res) {
  if (!translatorReady) return fail(res, 503, 'config', 'Azure Translator key or region is missing.');
  let body;
  try {
    body = await readJson(req);
  } catch (err) {
    return fail(res, err.status || 400, 'bad_request', err.message);
  }
  const { text, from, to } = body || {};
  if (typeof text !== 'string' || !text.trim() || text.length > 1000) {
    return fail(res, 400, 'bad_request', 'text must be a non-empty string of at most 1000 characters.');
  }
  if (!TRANSLATOR_CODES.has(from) || !TRANSLATOR_CODES.has(to) || from === to) {
    return fail(res, 400, 'bad_request', 'from and to must be two different supported languages.');
  }

  const url = new URL('https://api.cognitive.microsofttranslator.com/translate');
  url.searchParams.set('api-version', '3.0');
  url.searchParams.set('from', from);
  url.searchParams.set('to', to);

  let upstream;
  try {
    upstream = await fetch(url, {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': config.translatorKey,
        'Ocp-Apim-Subscription-Region': config.translatorRegion,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([{ Text: text.trim() }]),
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    return fail(res, 504, 'network', 'Could not reach Azure Translator.');
  }
  if (!upstream.ok) {
    const [code, message] = upstreamError(upstream.status);
    return fail(res, 502, code, message);
  }
  let translation;
  try {
    translation = (await upstream.json())?.[0]?.translations?.[0]?.text;
  } catch {
    translation = undefined;
  }
  if (typeof translation !== 'string' || !translation) {
    return fail(res, 502, 'upstream', 'Azure Translator returned no translation.');
  }
  send(res, 200, { translation }, { 'Cache-Control': 'no-store' });
}

function appConfig(req, res) {
  send(
    res,
    200,
    {
      defaultLanguages: config.defaultLanguages,
      maxActiveMinutes: config.maxActiveMinutes,
      ready: { speech: speechReady, translator: translatorReady },
    },
    { 'Cache-Control': 'no-store' },
  );
}

// ---------- Router ----------

const server = createServer(async (req, res) => {
  const { pathname } = new URL(req.url, `http://${HOST}`);

  if (pathname.startsWith('/api/')) {
    if (!isSameOrigin(req)) return fail(res, 403, 'forbidden', 'Cross-origin requests are not allowed.');
    try {
      if (pathname === '/api/config' && req.method === 'GET') return appConfig(req, res);
      if (pathname === '/api/speech-token' && req.method === 'POST') return await speechToken(req, res);
      if (pathname === '/api/translate' && req.method === 'POST') return await translate(req, res);
    } catch {
      return fail(res, 500, 'internal', 'Unexpected server error.');
    }
    return fail(res, 404, 'not_found', 'Unknown endpoint.');
  }

  const entry = STATIC[pathname];
  if (!entry || (req.method !== 'GET' && req.method !== 'HEAD')) {
    return send(res, 404, 'Not found', { 'Content-Type': 'text/plain; charset=utf-8' });
  }
  try {
    const data = await readFile(join(ROOT, entry[0]));
    send(res, 200, req.method === 'HEAD' ? '' : data, { 'Content-Type': entry[1], 'Cache-Control': 'no-cache' });
  } catch {
    send(res, 404, 'Not found', { 'Content-Type': 'text/plain; charset=utf-8' });
  }
});

server.on('error', (err) => {
  console.error(err.code === 'EADDRINUSE' ? `Port ${PORT} is already in use. Set PORT in .env.` : err.message);
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  const url = `http://localhost:${PORT}/${DEMO ? '?demo' : ''}`;
  console.log(`Live Translator running at ${url}`);
  console.log(`Default languages: ${config.defaultLanguages.join(' ⇄ ')}`);
  if (missing.length && !DEMO) {
    console.warn(`Missing configuration: ${missing.join(', ')}. Copy .env.example to .env and fill them in.`);
  }
});
