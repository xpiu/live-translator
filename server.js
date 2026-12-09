// Live Translator: local HTTP server.
// The local app server keeps permanent provider credentials out of responses.

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { byLocale, TRANSLATOR_CODES } from './public/languages.js';
import { loadProviderSettings } from './provider-settings.js';
import { cloudCaption } from './cloud-captions.js';

const ROOT = dirname(fileURLToPath(import.meta.url));
const HOST = '127.0.0.1';
const DEMO = process.argv.includes('--demo');
const envPath = join(ROOT, '.env');
if (!DEMO) {
  try {
    process.loadEnvFile(envPath);
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
}
const PORT = Number(process.env.PORT) || 3000;

const env = (name) => (process.env[name] || '').trim();
const configuredLimit = Number(env('MAX_ACTIVE_MINUTES'));
const config = {
  defaultLanguages: (env('DEFAULT_LANGUAGES') || 'en-US,es-ES').split(',').map((s) => s.trim()),
  maxActiveMinutes: Number.isFinite(configuredLimit) && configuredLimit > 0 ? configuredLimit : 1000,
};
const providerSettings = await loadProviderSettings(envPath);

// ---------- Startup validation ----------

const [defA, defB] = config.defaultLanguages.map(byLocale);
if (config.defaultLanguages.length !== 2 || !defA || !defB || defA === defB) {
  console.error(
    `DEFAULT_LANGUAGES must be two different supported locales (e.g. en-US,es-ES); got "${config.defaultLanguages.join(',')}".`,
  );
  process.exit(1);
}
config.defaultLanguages = [defA.locale, defB.locale];

// ---------- Static files (explicit allow-list only) ----------

const STATIC = {
  '/': ['public/index.html', 'text/html; charset=utf-8'],
  '/index.html': ['public/index.html', 'text/html; charset=utf-8'],
  '/styles.css': ['public/styles.css', 'text/css; charset=utf-8'],
  '/app.js': ['public/app.js', 'text/javascript; charset=utf-8'],
  '/languages.js': ['public/languages.js', 'text/javascript; charset=utf-8'],
  '/providers.js': ['public/providers.js', 'text/javascript; charset=utf-8'],
  '/provider-controls.js': ['public/provider-controls.js', 'text/javascript; charset=utf-8'],
  '/audio-capture.js': ['public/audio-capture.js', 'text/javascript; charset=utf-8'],
  '/phrase-processor.js': ['public/phrase-processor.js', 'text/javascript; charset=utf-8'],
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
  if ((req.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase() !== 'application/json') {
    throw Object.assign(new Error('Expected application/json'), { status: 415 });
  }
  const buffer = await readBody(req, limit);
  try {
    return JSON.parse(buffer.toString('utf8') || '{}');
  } catch {
    throw Object.assign(new Error('Invalid JSON'), { status: 400 });
  }
}

async function readBody(req, limit) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > limit) throw Object.assign(new Error('Request too large'), { status: 413 });
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

function assertRevision(expected, current) {
  if (expected !== undefined && expected !== current) {
    throw Object.assign(new Error('Provider settings changed. Start listening again.'), { status: 409, code: 'settings_changed' });
  }
}

function azureConfig(revision) {
  const settings = providerSettings.current();
  assertRevision(revision, settings.revision);
  if (settings.active !== 'azure') {
    throw Object.assign(new Error('Microsoft Azure is not selected.'), { status: 409, code: 'settings_changed' });
  }
  return settings.values;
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
  const { AZURE_SPEECH_KEY: key, AZURE_SPEECH_REGION: region } = azureConfig(req.headers['x-provider-revision']);
  if (!key || !region) return fail(res, 503, 'config', 'Add the Azure Speech key and region in Settings.');
  let upstream;
  try {
    upstream = await fetch(`https://${region}.api.cognitive.microsoft.com/sts/v1.0/issueToken`, {
      method: 'POST',
      headers: { 'Ocp-Apim-Subscription-Key': key, 'Content-Length': '0' },
      signal: AbortSignal.timeout(10_000),
      redirect: 'error',
    });
  } catch {
    return fail(res, 504, 'network', 'Could not reach Azure Speech.');
  }
  if (!upstream.ok) {
    const [code, message] = upstreamError(upstream.status);
    return fail(res, 502, code, message);
  }
  const token = await upstream.text();
  assertRevision(req.headers['x-provider-revision'], providerSettings.current().revision);
  send(res, 200, { token, region }, { 'Cache-Control': 'no-store' });
}

async function translate(req, res) {
  const body = await readJson(req);
  const { AZURE_TRANSLATOR_KEY: key, AZURE_TRANSLATOR_REGION: region } = azureConfig(req.headers['x-provider-revision']);
  if (!key) return fail(res, 503, 'config', 'Add the Azure Translator key in Settings.');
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
        'Ocp-Apim-Subscription-Key': key,
        ...(region ? { 'Ocp-Apim-Subscription-Region': region } : {}),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([{ Text: text.trim() }]),
      signal: AbortSignal.timeout(10_000),
      redirect: 'error',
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
  assertRevision(req.headers['x-provider-revision'], providerSettings.current().revision);
  send(res, 200, { translation }, { 'Cache-Control': 'no-store' });
}

function appConfig(res) {
  send(res, 200, { ...config, ...providerSettings.summary() }, { 'Cache-Control': 'no-store' });
}

async function saveProvider(req, res) {
  const body = await readJson(req);
  try {
    await providerSettings.update(body);
  } catch (err) {
    if (err.status === 400) throw err;
    return fail(res, 500, 'storage', 'Could not save .env. Check that the app folder is writable.');
  }
  appConfig(res);
}

async function caption(req, res, url) {
  const revision = req.headers['x-provider-revision'];
  const wav = await readBody(req, 16_000 * 2 * 8 + 44);
  const settings = providerSettings.current();
  if (!revision) return fail(res, 400, 'bad_request', 'Missing provider revision.');
  assertRevision(revision, settings.revision);
  if (settings.active === 'azure' || !settings.ready) {
    return fail(res, 503, 'config', 'Choose a configured provider in Settings.');
  }
  const a = byLocale(url.searchParams.get('a'));
  const b = byLocale(url.searchParams.get('b'));
  const mode = url.searchParams.get('mode');
  if (!a || !b || a === b || !['auto', 'ab', 'ba'].includes(mode)) {
    return fail(res, 400, 'bad_request', 'Choose two different languages and a direction.');
  }
  if (req.headers['content-type'] !== 'audio/wav' || wav.length < 46
    || wav.toString('ascii', 0, 4) !== 'RIFF' || wav.toString('ascii', 8, 12) !== 'WAVE') {
    return fail(res, 400, 'bad_request', 'Expected a WAV audio phrase.');
  }
  const controller = new AbortController();
  const abort = () => controller.abort();
  res.once('close', abort);
  try {
    const result = await cloudCaption(settings, {
      wav,
      languages: [a, b],
      allowed: mode === 'ab' ? [a] : mode === 'ba' ? [b] : [a, b],
      signal: controller.signal,
    });
    assertRevision(revision, providerSettings.current().revision);
    send(res, 200, { caption: result }, { 'Cache-Control': 'no-store' });
  } finally {
    res.off('close', abort);
  }
}

// ---------- Router ----------

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${HOST}`);
  const { pathname } = url;

  if (pathname.startsWith('/api/')) {
    if (!isSameOrigin(req)) return fail(res, 403, 'forbidden', 'Cross-origin requests are not allowed.');
    try {
      if (pathname === '/api/config' && req.method === 'GET') return appConfig(res);
      if (pathname === '/api/providers' && req.method === 'POST') return await saveProvider(req, res);
      if (pathname === '/api/speech-token' && req.method === 'POST') return await speechToken(req, res);
      if (pathname === '/api/translate' && req.method === 'POST') return await translate(req, res);
      if (pathname === '/api/caption' && req.method === 'POST') return await caption(req, res, url);
    } catch (err) {
      if (res.destroyed) return;
      if (err.status) return fail(res, err.status, err.code || 'bad_request', err.message);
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
  const { active, providers } = providerSettings.summary();
  if (!providers[active].ready && !DEMO) {
    console.warn('Add provider credentials in Settings to start listening.');
  }
});
