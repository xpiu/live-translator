// Live Translator: browser app.
// Microphone → selected provider → the newest phrase above a bilingual log.

import { LANGUAGES, byLocale } from './languages.js';
import { PROVIDERS } from './providers.js';
import { setupProviderControls } from './provider-controls.js';
import { capturePhrases } from './audio-capture.js';

const params = new URLSearchParams(location.search);
const DEMO = params.has('demo');

const TOKEN_REFRESH_MS = 8 * 60 * 1000;
const CHROME_HIDE_MS = 2500;
const MAX_RETRIES = 8;
const LOG_ROWS = 40; // rows kept in the bilingual log (older ones have scrolled away)
const PARAGRAPH_GAP_MS = 4000; // silence that starts a new paragraph row
const PARAGRAPH_MAX_CHARS = 280; // a row longer than this starts a new one
const SEGMENT_SILENCE_MS = 500; // silence that ends a phrase (Azure segmentation)
const SEGMENT_MAX_MS = 20000; // longest phrase before Azure must cut it
// Speech run through the wrong language's model comes back as plausible-looking
// nonsense with a very low recognition score. Measured on noisy test speech:
// wrong-model output 0.05–0.28 (mostly under 0.16), real phrases 0.34–1.00.
// Below this, a phrase is skipped rather than shown as a caption. Set low on
// purpose: dropping real speech is worse than an occasional odd line.
const MIN_CONFIDENCE = 0.25;
const SCALE_MIN = 0.6;
const SCALE_MAX = 1.8;
const SCALE_DEFAULT = 1.6;
const SCALE_STEP = 0.1;

const $ = (id) => document.getElementById(id);
const els = {
  body: document.body,
  dot: $('dot'),
  msg: $('msg'),
  toggle: $('toggle'),
  start: $('start'),
  smaller: $('smaller'),
  larger: $('larger'),
  clear: $('clear'),
  fullscreen: $('fullscreen'),
  current: $('current'),
  notice: $('notice'),
  curTranslation: $('cur-translation'),
  curOriginal: $('cur-original'),
  log: $('log'),
  settings: $('settings'),
  settingsButton: $('settings-button'),
  langA: $('lang-a'),
  langB: $('lang-b'),
  swap: $('swap'),
  modeButtons: [...document.querySelectorAll('.segmented button')],
  modeAB: $('mode-ab'),
  modeBA: $('mode-ba'),
  themeButtons: [...document.querySelectorAll('.theme-switch button')],
  colorScheme: document.querySelector('meta[name="color-scheme"]'),
  usage: $('usage'),
  usageBar: $('usage-bar'),
  usageText: $('usage-text'),
  usageEdit: $('usage-edit'),
  usageForm: $('usage-form'),
  usageLimit: $('usage-limit'),
  usageCancel: $('usage-cancel'),
  demo: $('demo'),
  demoLabel: $('demo-label'),
  demoTime: $('demo-time'),
  controls: document.querySelector('.controls'),
  tip: $('tip'),
};

// ---------- Persistence ----------

const storageKey = (name) => `lt.${name}`;
const store = {
  get(key, fallback) {
    try {
      const v = localStorage.getItem(storageKey(key));
      return v === null ? fallback : JSON.parse(v);
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(storageKey(key), JSON.stringify(value));
    } catch {
      /* storage full or blocked: settings simply won't persist */
    }
  },
};

const server = { defaultLanguages: ['en-US', 'es-ES'], maxActiveMinutes: 1000, active: 'azure' };

const settings = { a: null, b: null, mode: 'auto', scale: SCALE_DEFAULT, theme: 'dark', ...store.get('settings', {}) };
const saveSettings = () => store.set('settings', settings);

function pair() {
  return [byLocale(settings.a), byLocale(settings.b)];
}

// ---------- Tooltips ----------
// One shared tooltip for every control. It shows on mouse hover after a short
// delay (instantly when moving from one control to the next) and on keyboard
// focus, and it says what the control will do, with its shortcut key. The words
// live in data-tip / data-tip-detail / data-tip-key; aria-label stays the
// accessible name. No native title tooltips: they are slow, unstyled, never
// shown on focus, and would double up with this one.

const TIP_DELAY_MS = 400;
const TIP_WARM_MS = 500; // after a tip closes, the next one opens without delay
const TIP_GAP = 8;
const DEMO_DETAIL = 'A chat about AI and translation. No microphone or API usage.';

const tipState = { target: null, timer: 0, warmUntil: 0 };
const [tipLabel, tipKey, tipDetail] = els.tip.children;
const tipOpen = () => els.tip.matches(':popover-open');

function setTip(el, label, { detail = '', key = el.dataset.tipKey ?? '' } = {}) {
  el.dataset.tip = label;
  el.dataset.tipDetail = detail;
  el.dataset.tipKey = key;
  if (tipState.target === el && tipOpen()) renderTip();
}

// A control's tip is pointless while the popover it opens is showing.
function tipAllowed(el) {
  if (!el.isConnected || !el.checkVisibility({ opacityProperty: true })) return false;
  if (el.getAttribute('aria-expanded') === 'true') return false;
  const opens = el.getAttribute('popovertarget');
  return !(opens && document.getElementById(opens)?.matches(':popover-open'));
}

function renderTip() {
  const el = tipState.target;
  tipLabel.textContent = el.dataset.tip;
  tipKey.textContent = el.dataset.tipKey || '';
  tipDetail.textContent = el.dataset.tipDetail || '';
  // Under the control, centred on it, kept inside the window; above it if no room below.
  const r = el.getBoundingClientRect();
  const { width: w, height: h } = els.tip.getBoundingClientRect();
  const vw = document.documentElement.clientWidth;
  const vh = document.documentElement.clientHeight;
  let top = r.bottom + TIP_GAP;
  if (top + h > vh - TIP_GAP) top = Math.max(TIP_GAP, r.top - TIP_GAP - h);
  const left = Math.min(Math.max(TIP_GAP, r.left + r.width / 2 - w / 2), vw - w - TIP_GAP);
  els.tip.style.left = `${Math.round(left)}px`;
  els.tip.style.top = `${Math.round(top)}px`;
}

function openTip() {
  const el = tipState.target;
  if (!el || !tipAllowed(el)) return hideTip();
  // Re-enter the top layer so the tip sits above a popover opened since.
  if (tipOpen()) els.tip.hidePopover();
  els.tip.showPopover();
  renderTip();
}

function showTip(el) {
  clearTimeout(tipState.timer);
  tipState.target = el;
  if (tipOpen() || performance.now() < tipState.warmUntil) openTip();
  else tipState.timer = setTimeout(openTip, TIP_DELAY_MS);
}

function hideTip() {
  clearTimeout(tipState.timer);
  tipState.target = null;
  if (!tipOpen()) return;
  els.tip.hidePopover();
  tipState.warmUntil = performance.now() + TIP_WARM_MS;
}

const tipTarget = (node) => (node instanceof Element ? node.closest('[data-tip]') : null);

document.addEventListener('pointerover', (e) => {
  if (e.pointerType === 'touch') return;
  const el = tipTarget(e.target);
  if (el && el !== tipState.target) showTip(el);
});
document.addEventListener('pointerout', (e) => {
  const el = tipTarget(e.target);
  if (el && el === tipState.target && !el.contains(e.relatedTarget)) hideTip();
});
document.addEventListener('focusin', (e) => {
  const el = tipTarget(e.target);
  if (!el || !e.target.matches(':focus-visible')) return;
  // Wait a frame: closing a popover hands focus back to its button while the
  // browser is still mid-hide, and opening the tip then throws.
  requestAnimationFrame(() => {
    if (el.contains(document.activeElement)) showTip(el);
  });
});
document.addEventListener('focusout', (e) => {
  if (tipTarget(e.target) === tipState.target && !tipState.target?.matches(':hover')) hideTip();
});
// After a click the control may have changed (start → pause, clear → confirm)
// or opened something: refresh the tip once the app has reacted, or drop it.
document.addEventListener('click', (e) => {
  const el = tipTarget(e.target);
  if (!el || el !== tipState.target) return;
  requestAnimationFrame(() => (tipState.target === el && tipAllowed(el) ? openTip() : hideTip()));
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') hideTip();
});
addEventListener('blur', hideTip);

// ---------- Status and messages ----------

const STATUS_LABEL = {
  ready: 'Ready',
  starting: 'Connecting',
  listening: 'Listening',
  hearing: 'Listening',
  reconnecting: 'Reconnecting',
  paused: 'Paused',
  error: 'Error',
  'usage-limit': 'Usage limit reached',
  quota: 'Quota reached',
};

let status = 'ready';
function setStatus(next) {
  status = next;
  els.body.dataset.status = next;
  els.dot.setAttribute('aria-label', STATUS_LABEL[next]);
  setTip(els.dot, STATUS_LABEL[next]);
}

// Messages are words on screen, so only errors, warnings and the demo flag use them.
let messageTimer = 0;
let stickyMessage = null; // { text, kind } shown when no transient message is active
function showMessage(text, kind = 'err', { transientMs = 0 } = {}) {
  clearTimeout(messageTimer);
  els.msg.textContent = text;
  els.msg.dataset.kind = kind;
  if (transientMs) messageTimer = setTimeout(restoreMessage, transientMs);
  else stickyMessage = { text, kind };
}
function restoreMessage() {
  els.msg.textContent = stickyMessage?.text ?? '';
  els.msg.dataset.kind = stickyMessage?.kind ?? '';
}
function clearMessage() {
  clearTimeout(messageTimer);
  stickyMessage = DEMO ? { text: 'Demo', kind: 'info' } : null;
  restoreMessage();
}

// ---------- Captions ----------
// The newest phrase sits on top, large. Every earlier phrase lives in the
// bilingual log below: one column per language of the pair, one row per
// paragraph (consecutive phrases from the same language without a long pause).
// A phrase appears in its own language in its column, with its translation
// beside it in the other column.

let current = null;
let log = []; // [{ source, cells: { [locale]: string[] }, chars, last }]

function addPhrase(phrase) {
  const handoff = Boolean(current);
  if (current) appendToLog(log, current);
  current = phrase;
  render({ handoff });
}

// Group a phrase into the last row, or start a new one.
function appendToLog(rows, phrase) {
  const last = rows.at(-1);
  const sameParagraph =
    last &&
    last.source === phrase.sourceLanguage &&
    last.target === phrase.targetLanguage &&
    gapMs(last.last, phrase) < PARAGRAPH_GAP_MS &&
    last.chars + phrase.translation.length <= PARAGRAPH_MAX_CHARS;
  const row = sameParagraph
    ? last
    : { id: phrase.id, source: phrase.sourceLanguage, target: phrase.targetLanguage, cells: { [phrase.sourceLanguage]: [], [phrase.targetLanguage]: [] }, chars: 0 };
  row.cells[phrase.sourceLanguage].push(phrase.original);
  row.cells[phrase.targetLanguage].push(phrase.translation);
  row.chars += phrase.translation.length;
  row.last = phrase;
  if (!sameParagraph) rows.push(row);
  if (rows.length > LOG_ROWS) rows.splice(0, rows.length - LOG_ROWS);
}

// Silence between two phrases: from the audio timeline when Azure gave one
// (offsets are in 100-ns ticks), else from when they arrived.
function gapMs(prev, next) {
  if (Number.isFinite(prev.offset) && Number.isFinite(next.offset)) {
    return (next.offset - (prev.offset + (prev.duration || 0))) / 10000;
  }
  return next.timestamp - prev.timestamp;
}

// Restart the one handoff animation (CSS owns timing and reduced motion).
function replay(el) {
  el.classList.remove('enter');
  void el.offsetWidth;
  el.classList.add('enter');
}

function clearCaptions() {
  current = null;
  log = [];
  render();
}

const langAttr = (locale) => byLocale(locale)?.translator ?? '';
// Chinese and Japanese run sentences together; other scripts take a space.
const joiner = (locale) => (['zh', 'ja'].includes(String(locale).slice(0, 2)) ? '' : ' ');

function render({ handoff = false } = {}) {
  const has = Boolean(current);
  els.body.classList.toggle('empty', !has);
  els.curTranslation.textContent = has ? current.translation : '';
  els.curTranslation.lang = has ? langAttr(current.targetLanguage) : '';
  els.curOriginal.textContent = has ? current.original : '';
  els.curOriginal.lang = has ? langAttr(current.sourceLanguage) : '';
  if (has) replay(els.current);
  renderLog(handoff);
  fit();
}

function renderLog(handoff) {
  // Columns follow the configured pair (A left, B right); in the demo, its own pair.
  const [A, B] = logColumns();
  // Where each row sat before, so rows pushed down by a new one glide there.
  const before = new Map([...els.log.children].map((el) => [el.dataset.id, el.offsetTop]));
  // Newest first: the latest row sits just under the hairline, older ones below.
  els.log.replaceChildren(
    ...log.map((row, i) => {
      const el = document.createElement('div');
      el.className = 'row';
      el.dataset.id = String(row.id);
      for (const locale of [A, B]) {
        const p = document.createElement('p');
        p.lang = langAttr(locale);
        p.textContent = (row.cells[locale] || []).join(joiner(locale));
        el.append(p);
      }
      if (handoff && i === log.length - 1) el.querySelectorAll('p').forEach((p) => p.classList.add('new'));
      return el;
    }).reverse(),
  );
  els.log.hidden = log.length === 0;
  scrollLog();
  if (handoff) glideLog(before);
}

// Older rows are pushed down smoothly instead of jumping (FLIP).
function glideLog(before) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (const el of els.log.children) {
    const was = before.get(el.dataset.id);
    if (was === undefined) continue;
    const dy = was - el.offsetTop;
    if (Math.abs(dy) < 0.5) continue;
    el.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], {
      duration: 420,
      easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
    });
  }
}

function logColumns() {
  const [A, B] = pair();
  const known = [...new Set(log.flatMap((r) => [r.source, r.target]))];
  if (known.length < 2 || (known.includes(A.locale) && known.includes(B.locale))) return [A.locale, B.locale];
  // The log holds another pair (the 30-second demo): show its languages, and
  // keep a language it shares with the configured pair in its usual column.
  const shared = [A.locale, B.locale].find((l) => known.includes(l));
  if (!shared) return known.slice(0, 2);
  const other = known.find((l) => l !== shared);
  return shared === A.locale ? [shared, other] : [other, shared];
}

// Keep the newest row in view at the top; older rows fade out at the bottom.
function scrollLog() {
  const el = els.log;
  el.classList.toggle('overflowing', el.scrollHeight > el.clientHeight + 1);
  el.scrollTop = 0;
}

// The newest phrase owns the band above the hairline at one caption size;
// only a phrase too long for it shrinks. It is never clipped.
function fit() {
  if (!current) return;
  const base = Math.min(innerHeight * 0.059, innerWidth * 0.0335) * settings.scale;
  const min = Math.max(22, base * 0.5);
  const overflowing = () => els.current.scrollHeight > els.current.clientHeight + 1;
  let size = base;
  els.current.style.setProperty('--size', `${size}px`);
  while (overflowing() && size > min) {
    size = Math.max(min, size * 0.95);
    els.current.style.setProperty('--size', `${size}px`);
  }
}

function applyScale() {
  document.documentElement.style.setProperty('--scale', String(settings.scale));
  els.smaller.disabled = settings.scale <= SCALE_MIN + 1e-6;
  els.larger.disabled = settings.scale >= SCALE_MAX - 1e-6;
  const size = `Caption size ${Math.round(settings.scale * 100)}%`;
  setTip(els.smaller, els.smaller.disabled ? 'Smallest caption size' : 'Smaller captions', { detail: size });
  setTip(els.larger, els.larger.disabled ? 'Largest caption size' : 'Larger captions', { detail: size });
  fit();
  scrollLog();
}

function changeScale(delta) {
  const next = Math.round((settings.scale + delta) * 10) / 10;
  settings.scale = Math.min(SCALE_MAX, Math.max(SCALE_MIN, next));
  saveSettings();
  applyScale();
}

// ---------- Usage meter (approximate audio minutes, per calendar month) ----------

const monthKey = () => `usage.${new Date().toISOString().slice(0, 7)}`;
const usedSeconds = () => store.get(monthKey(), 0);
const USAGE_LIMIT_KEY = 'usage.limit';
const usageLimitMessage = (limit) => `Usage limit reached (${limit} min)`;
let usageLimitOverride = store.get(USAGE_LIMIT_KEY, null);
let usageTimer = 0;
let usageMark = 0;

function monthlyLimit() {
  return Number.isSafeInteger(usageLimitOverride) && usageLimitOverride > 0
    ? usageLimitOverride
    : server.maxActiveMinutes;
}

function startUsage() {
  if (DEMO) return;
  usageMark = performance.now();
  clearInterval(usageTimer);
  usageTimer = setInterval(tickUsage, 5000);
}

function stopUsage() {
  if (!usageTimer) return;
  clearInterval(usageTimer);
  usageTimer = 0;
  tickUsage();
}

function tickUsage() {
  const now = performance.now();
  const delta = (now - usageMark) / 1000;
  usageMark = now;
  store.set(monthKey(), usedSeconds() + delta);
  updateUsage();
}

function updateUsage() {
  const max = monthlyLimit();
  const used = usedSeconds() / 60;
  const ratio = Math.min(1, used / max);
  const text = `${Math.floor(used)} / ${max} min`;
  els.usageBar.style.width = `${ratio * 100}%`;
  if (els.usageText.textContent !== text) els.usageText.textContent = text;
  const level = ratio >= 1 ? 'max' : ratio >= 0.9 ? 'warn' : '';
  els.usage.dataset.level = level;

  if (DEMO || scene) return;
  if (level === 'max') {
    if (running) fail(usageLimitMessage(max), 'usage-limit');
    else if (status === 'usage-limit') showMessage(usageLimitMessage(max));
    return;
  }
  if (status === 'usage-limit') {
    clearMessage();
    setStatus('paused');
    updateChrome();
  }
  if (!running) return;
  if (level === 'warn' && stickyMessage?.kind !== 'err') {
    showMessage(`${text} used`, 'warn');
  } else if (!level && stickyMessage?.kind === 'warn') {
    clearMessage();
  }
}

function refreshUsage() {
  if (usageTimer) tickUsage();
  else updateUsage();
}

function showUsageEditor(open, { restoreFocus = true } = {}) {
  els.usageForm.hidden = !open;
  els.usageEdit.setAttribute('aria-expanded', String(open));
  if (open) {
    els.usageLimit.value = monthlyLimit();
    els.usageLimit.focus();
    els.usageLimit.select();
  } else if (restoreFocus) {
    els.usageEdit.focus();
  }
}

els.usageEdit.addEventListener('click', () => showUsageEditor(els.usageForm.hidden));
els.usageCancel.addEventListener('click', () => showUsageEditor(false));
els.usageForm.addEventListener('submit', (event) => {
  event.preventDefault();
  usageLimitOverride = els.usageLimit.valueAsNumber;
  store.set(USAGE_LIMIT_KEY, usageLimitOverride);
  refreshUsage();
  showUsageEditor(false);
});
els.usageForm.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  event.preventDefault();
  showUsageEditor(false);
});
addEventListener('storage', (event) => {
  if (event.storageArea !== localStorage || (event.key !== storageKey(USAGE_LIMIT_KEY) && event.key !== null)) return;
  usageLimitOverride = store.get(USAGE_LIMIT_KEY, null);
  refreshUsage();
});

// ---------- Speech recognition ----------

let running = false; // what the operator asked for
let gen = 0; // bumps on every stop/restart; stale callbacks compare against it
let recognizer = null;
let closeCapture = null;
let refreshTimer = 0;
let retryTimer = 0;
let retries = 0;
let hearingTimer = 0;
const seenResults = new Set();

class ApiError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

async function api(path, body, { revision, signal } = {}) {
  const headers = {};
  const audio = body instanceof Blob;
  if (revision) headers['X-Provider-Revision'] = revision;
  if (body !== undefined) headers['Content-Type'] = audio ? body.type : 'application/json';
  let res;
  try {
    res = await fetch(path, {
      method: body === undefined ? 'GET' : 'POST',
      headers,
      body: audio || body === undefined ? body : JSON.stringify(body),
      signal,
    });
  } catch {
    throw new ApiError('network', 'Network error');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data?.error?.code || 'upstream', data?.error?.message || `HTTP ${res.status}`);
  return data;
}

const getToken = () => api('/api/speech-token', {}, { revision: server.revision });

async function start() {
  if (running) return;
  if (!DEMO && !server.providers?.[server.active].ready) return;
  const limit = monthlyLimit();
  if (!DEMO && usedSeconds() / 60 >= limit) return fail(usageLimitMessage(limit), 'usage-limit');
  running = true;
  const my = ++gen;
  retries = 0;
  clearMessage();
  setStatus('starting');
  updateChrome();

  if (DEMO) return startDemo(my);

  if (server.active === 'azure') {
    if (!window.SpeechSDK) return block('Speech SDK missing. Run npm install.');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
    } catch (err) {
      if (my === gen) reportMicError(err);
      return;
    }
  }
  if (my !== gen) return;
  acquireWakeLock();
  await connect(my);
}

function pause() {
  if (scene) return endScene();
  if (!running) return;
  stopListening();
  setStatus('paused');
  if (stickyMessage?.kind === 'warn') clearMessage();
  updateChrome();
}

function block(message) {
  stopListening();
  els.body.classList.add('blocked');
  els.notice.textContent = message;
  if (current) showMessage(message);
  els.toggle.disabled = true;
  setStatus('error');
  updateChrome();
}

function reportMicError(err) {
  fail(err?.name === 'NotFoundError' ? 'No microphone found' : 'Microphone blocked');
}

// Stop on an error the app cannot recover from by itself.
function fail(message, nextStatus = 'error') {
  stopListening();
  setStatus(nextStatus);
  showMessage(message, 'err');
  updateChrome();
}

function stopListening() {
  running = false;
  gen++;
  teardown();
  stopUsage();
  releaseWakeLock();
}

function teardown() {
  clearInterval(refreshTimer);
  clearTimeout(retryTimer);
  clearTimeout(hearingTimer);
  clearInterval(demoTimer);
  closeCapture?.();
  closeCapture = null;
  const r = recognizer;
  recognizer = null;
  if (!r) return;
  const close = () => {
    try {
      r.close();
    } catch {
      /* already closed */
    }
  };
  try {
    r.stopContinuousRecognitionAsync(close, close);
  } catch {
    close();
  }
}

async function connect(my) {
  if (server.active !== 'azure') return connectCloud(my);
  let token;
  try {
    token = await getToken();
  } catch (err) {
    if (my !== gen) return;
    return handleSpeechFailure(err, my);
  }
  if (my !== gen) return;

  const SDK = window.SpeechSDK;
  const [A, B] = pair();
  const speechConfig = SDK.SpeechConfig.fromEndpoint(
    new URL(`wss://${token.region}.stt.speech.microsoft.com/speech/universal/v2`),
  );
  speechConfig.authorizationToken = token.token;
  // Detailed output carries a confidence score per phrase (see recognized).
  speechConfig.outputFormat = SDK.OutputFormat.Detailed;
  // Cut phrases at short pauses, and at the latest after 20 s of nonstop
  // speech, so captions keep coming while someone is still talking.
  speechConfig.setProperty(SDK.PropertyId.Speech_SegmentationSilenceTimeoutMs, String(SEGMENT_SILENCE_MS));
  speechConfig.setProperty(SDK.PropertyId.Speech_SegmentationMaximumTimeMs, String(SEGMENT_MAX_MS));
  const audio = SDK.AudioConfig.fromDefaultMicrophoneInput();

  let r;
  if (settings.mode === 'auto') {
    const auto = SDK.AutoDetectSourceLanguageConfig.fromLanguages([A.locale, B.locale]);
    auto.mode = SDK.LanguageIdMode.Continuous;
    r = SDK.SpeechRecognizer.FromConfig(speechConfig, auto, audio);
  } else {
    speechConfig.speechRecognitionLanguage = (settings.mode === 'ab' ? A : B).locale;
    r = new SDK.SpeechRecognizer(speechConfig, audio);
  }
  recognizer = r;

  r.sessionStarted = () => {
    if (my !== gen) return;
    retries = 0;
    setStatus('listening');
    if (stickyMessage?.kind === 'err') clearMessage();
    startUsage();
  };

  r.recognizing = () => {
    if (my !== gen) return;
    setStatus('hearing');
    clearTimeout(hearingTimer);
    hearingTimer = setTimeout(() => my === gen && setStatus('listening'), 1200);
  };

  r.recognized = (_, e) => {
    if (my !== gen) return;
    const result = e.result;
    if (result.reason !== SDK.ResultReason.RecognizedSpeech) return;
    const text = (result.text || '').trim();
    // resultId is the SDK's request id, shared by every phrase of a continuous
    // session; the audio offset is what makes a phrase unique.
    const key = `${result.resultId}:${result.offset}`;
    if (!text || seenResults.has(key)) return;
    seenResults.add(key);
    if (seenResults.size > 500) seenResults.delete(seenResults.values().next().value);

    const confidence = phraseConfidence(SDK, result);
    if (confidence !== null && confidence < MIN_CONFIDENCE) {
      console.warn('[live-translator] skipped (low confidence)', { text, confidence });
      return;
    }

    let source;
    if (settings.mode === 'auto') {
      const lid = SDK.AutoDetectSourceLanguageResult.fromResult(result);
      source = [A, B].find((l) => l.locale.toLowerCase() === String(lid.language).toLowerCase());
      console.info('[live-translator] heard', { text, detected: lid.language, confidence });
      if (!source) return; // neither configured language
    } else {
      source = settings.mode === 'ab' ? A : B;
      console.info('[live-translator] heard', { text, fixed: source.locale, confidence });
    }
    enqueue({ id: key, original: text, source, target: source === A ? B : A, offset: result.offset, duration: result.duration });
  };

  r.canceled = (_, e) => {
    if (my !== gen || e.reason !== SDK.CancellationReason.Error) return;
    const C = SDK.CancellationErrorCode;
    const details = String(e.errorDetails || '');
    if (e.errorCode === C.AuthenticationFailure) return fail('Azure Speech key rejected');
    if ((e.errorCode === C.Forbidden || e.errorCode === C.TooManyRequests) && /quota/i.test(details)) {
      return fail('Speech quota reached', 'quota');
    }
    if (e.errorCode === C.Forbidden) return fail('Azure Speech refused access');
    if (e.errorCode === C.BadRequestParameters) return fail('Language not supported by Azure Speech');
    scheduleReconnect(my);
  };

  r.sessionStopped = () => {
    if (my === gen && running && recognizer === r) scheduleReconnect(my);
  };

  r.startContinuousRecognitionAsync(
    () => {},
    () => my === gen && scheduleReconnect(my),
  );

  clearInterval(refreshTimer);
  refreshTimer = setInterval(async () => {
    try {
      const t = await getToken();
      if (my === gen && recognizer) recognizer.authorizationToken = t.token;
    } catch (err) {
      if (my === gen && ['auth', 'quota', 'config', 'settings_changed'].includes(err.code)) handleSpeechFailure(err, my);
      // transient: keep the current token; the next refresh or a reconnect will retry
    }
  }, TOKEN_REFRESH_MS);
}

// Recognition confidence (0–1) of the best hypothesis, from the detailed JSON.
function phraseConfidence(SDK, result) {
  try {
    const json = JSON.parse(result.properties.getProperty(SDK.PropertyId.SpeechServiceResponse_JsonResult) || '{}');
    const c = json?.NBest?.[0]?.Confidence;
    return typeof c === 'number' ? c : null;
  } catch {
    return null;
  }
}

function scheduleReconnect(my) {
  if (my !== gen || !running) return;
  teardown();
  stopUsage();
  if (my !== gen) return;
  if (retries >= MAX_RETRIES) return fail('Connection lost');
  const delay = Math.min(30000, 1000 * 2 ** retries) + Math.random() * 400;
  retries++;
  setStatus('reconnecting');
  retryTimer = setTimeout(() => my === gen && running && connect(my), delay);
}

function handleSpeechFailure(err, my) {
  if (err.code === 'settings_changed') return providerChanged();
  if (err.code === 'config') return block(err.message);
  if (err.code === 'auth') return fail('Azure Speech key rejected');
  if (err.code === 'quota') return fail('Speech quota reached', 'quota');
  scheduleReconnect(my);
}

async function connectCloud(my) {
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, autoGainControl: true, noiseSuppression: true } });
  } catch (err) {
    if (my === gen) reportMicError(err);
    return;
  }
  if (my !== gen) {
    stream.getTracks().forEach((track) => track.stop());
    return;
  }
  const [a, b] = pair();
  const path = '/api/caption?' + new URLSearchParams({ a: a.locale, b: b.locale, mode: settings.mode });
  const revision = server.revision;
  const abort = new AbortController();
  let pending = 0;
  let close;
  closeCapture = () => {
    abort.abort();
    if (close) close();
    else stream.getTracks().forEach((track) => track.stop());
  };
  try {
    close = await capturePhrases(stream, ({ speaking, wav, offset, duration }) => {
      if (my !== gen) return;
      setStatus(speaking ? 'hearing' : 'listening');
      if (!wav) return;
      if (pending >= 4) {
        showMessage('Provider is taking too long. A phrase was skipped.', 'warn', { transientMs: 5000 });
        return;
      }
      pending++;
      const task = api(path, wav, { signal: abort.signal, revision }).then(({ caption }) => {
        if (!caption || my !== gen) return null;
        const source = caption.source === a.locale ? a : b;
        return { ...caption, id: `clip-${my}-${offset}`, source, target: source === a ? b : a, offset, duration };
      }).finally(() => pending--);
      queueCaption(task, my, revision);
    }, () => {
      if (my === gen) fail('Microphone disconnected');
    });
  } catch {
    if (my === gen) fail('Could not start microphone capture');
    return;
  }
  if (my !== gen) return close();
  setStatus('listening');
  startUsage();
}

async function providerChanged() {
  fail('Provider settings changed. Start listening again.');
  try {
    applyServerConfig(await api('/api/config'));
  } catch {
    // The Settings popover can refresh again when the server is available.
  }
}

// ---------- Caption queue (source order preserved) ----------

let chain = Promise.resolve();

function enqueue(item) {
  const revision = server.revision;
  const task = translateWithRetry(item, revision).then((translation) => ({ ...item, translation }));
  queueCaption(task, gen, revision);
}

function queueCaption(task, my, revision) {
  const pending = task.then((item) => ({ item }), (error) => ({ error }));
  chain = chain.then(async () => {
    const { item, error } = await pending;
    if (revision !== server.revision) return;
    if (error) {
      if (my !== gen) return;
      if (error.code === 'settings_changed') return providerChanged();
      if (error.code === 'config') return block(error.message);
      if (error.code === 'auth') return fail(error.message);
      if (error.code === 'quota') return fail(error.message, 'quota');
      if (error.code !== 'cancelled') showMessage(error.message || 'Caption failed', 'err', { transientMs: 5000 });
      return;
    }
    if (!item || (server.active !== 'azure' && my !== gen)) return;
    const phrase = {
      id: item.id,
      sourceLanguage: item.source.locale,
      targetLanguage: item.target.locale,
      original: item.original,
      translation: item.translation,
      timestamp: Date.now(),
      offset: item.offset,
      duration: item.duration,
    };
    if (scene) keepForAfterScene(phrase);
    else addPhrase(phrase);
  }).catch((err) => console.error('[live-translator] could not show phrase', err));
}

async function translateWithRetry(item, revision) {
  const my = gen;
  for (let attempt = 0; ; attempt++) {
    try {
      const { translation } = await api('/api/translate', {
        text: item.original,
        from: item.source.translator,
        to: item.target.translator,
      }, { revision });
      return translation;
    } catch (err) {
      const retryable = ['network', 'throttled', 'upstream'].includes(err.code);
      if (!retryable || attempt >= 2) throw err;
      await new Promise((r) => setTimeout(r, 600 * 3 ** attempt));
      if (my !== gen) throw new ApiError('cancelled', 'Cancelled');
    }
  }
}

// ---------- Demo mode ----------

let demoTimer = 0;
let demoIndex = 0;

async function startDemo(my) {
  const { SAMPLES, SAMPLE_LANGUAGES } = await import('./demo.js');
  if (my !== gen) return;
  setStatus('listening');
  const next = () => {
    const s = SAMPLES[demoIndex++ % SAMPLES.length];
    const source = byLocale(s.source);
    const target = byLocale(SAMPLE_LANGUAGES.find((l) => l !== s.source));
    setStatus('hearing');
    setTimeout(() => {
      if (my !== gen) return;
      setStatus('listening');
      addPhrase({
        id: `demo-${demoIndex}`,
        sourceLanguage: source.locale,
        targetLanguage: target.locale,
        original: s.original,
        translation: s.translation,
        timestamp: Date.now(),
      });
    }, 700);
  };
  next();
  demoTimer = setInterval(next, Number(params.get('interval')) || 4500);
}

// ---------- 30-second demo (Settings) ----------
// A scripted conversation played on the real caption screen: no microphone, no
// API usage. "Demo" and a countdown stay in the status bar throughout,
// and whatever was on screen before comes back when it ends.

let scene = null; // { timers, clock, endsAt, saved }

async function playScene() {
  if (scene) return;
  els.settings.hidePopover();
  document.activeElement?.blur(); // Space stops the demo; the controls can fade
  if (running) pause(); // the demo takes the screen; a live session pauses first
  const { SCENE } = await import('./demo.js');
  if (scene || running) return;

  const blocked = els.body.classList.contains('blocked');
  const saved = { current, log, status, sticky: stickyMessage, blocked, revision: server.revision };
  const my = ++gen;
  scene = { timers: [], clock: 0, endsAt: performance.now() + SCENE.duration * 1000, saved };

  els.body.classList.remove('blocked');
  els.body.classList.add('scene');
  els.toggle.disabled = false;
  current = null;
  log = [];
  running = true;
  render();
  setStatus('listening');
  updateChrome();
  acquireWakeLock();

  const at = (seconds, fn) => scene.timers.push(setTimeout(() => my === gen && fn(), seconds * 1000));
  for (const [i, line] of SCENE.lines.entries()) {
    at(line.from, () => setStatus('hearing'));
    at(line.to, () => setStatus('listening'));
    at(line.to + SCENE.latency, () =>
      addPhrase({
        id: `scene-${i}`,
        sourceLanguage: line.source,
        targetLanguage: line.target,
        original: line.original,
        translation: line.translation,
        timestamp: Date.now(),
      }),
    );
  }
  at(SCENE.duration, endScene);

  tickScene();
  scene.clock = setInterval(tickScene, 250);
}

function tickScene() {
  const left = Math.max(0, Math.ceil((scene.endsAt - performance.now()) / 1000));
  const time = `0:${String(left).padStart(2, '0')}`;
  if (els.msg.textContent !== `Demo · ${time}`) showMessage(`Demo · ${time}`, 'info');
  els.demoLabel.textContent = 'Stop demo';
  els.demoTime.textContent = time;
  setTip(els.demo, 'Stop demo', { detail: 'Brings back your own captions' });
}

function endScene() {
  const s = scene;
  if (!s) return;
  scene = null;
  s.timers.forEach(clearTimeout);
  clearInterval(s.clock);
  running = false;
  gen++;
  releaseWakeLock();

  els.body.classList.remove('scene');
  els.demoLabel.textContent = 'Start 30-second demo';
  els.demoTime.textContent = '0:30';
  setTip(els.demo, 'Play sample captions', { detail: DEMO_DETAIL });
  ({ current, log } = s.saved);
  render();
  if (s.saved.blocked) {
    els.body.classList.add('blocked');
    els.toggle.disabled = true;
  }
  setStatus(s.saved.status);
  stickyMessage = s.saved.sticky;
  clearTimeout(messageTimer);
  restoreMessage();
  updateChrome();
  if (!DEMO && s.saved.revision !== server.revision) updateProviderAvailability();
  updateUsage();
}

function keepForAfterScene(phrase) {
  const s = scene.saved;
  if (s.current) appendToLog(s.log, s.current);
  s.current = phrase;
}

els.demo.addEventListener('click', () => (scene ? endScene() : playScene()));

// ---------- Wake lock (keep the laptop screen on during the event) ----------

let wakeLock = null;
async function acquireWakeLock() {
  try {
    wakeLock = await navigator.wakeLock?.request('screen');
  } catch {
    wakeLock = null;
  }
}
function releaseWakeLock() {
  wakeLock?.release().catch(() => {});
  wakeLock = null;
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && running && !wakeLock) acquireWakeLock();
});

// ---------- Chrome: controls auto-hide while listening ----------

let chromeTimer = 0;
function updateChrome() {
  els.body.classList.toggle('running', running);
  labelToggle();
  pokeChrome();
}

// The start/pause toggle says what it will do, and with which languages.
function labelToggle() {
  const [A, B] = pair();
  const languages =
    settings.mode === 'auto' ? `${A.name} ⇄ ${B.name}` : settings.mode === 'ab' ? `${A.name} → ${B.name}` : `${B.name} → ${A.name}`;
  const what = `Microphone → captions · ${languages}`;
  let label = 'Start live translation';
  let detail = what;
  if (scene) [label, detail] = ['Stop demo', 'Brings back your own captions'];
  else if (running) [label, detail] = ['Pause translation', 'Stops listening and keeps the captions'];
  else if (els.body.classList.contains('blocked')) detail = els.notice.textContent;
  else if (status === 'paused') label = 'Resume live translation';
  els.toggle.setAttribute('aria-label', label);
  els.toggle.setAttribute('aria-description', detail);
  setTip(els.toggle, label, { detail, key: 'Space' });
  els.start.setAttribute('aria-label', 'Start live translation');
  els.start.setAttribute('aria-description', what);
  setTip(els.start, 'Start live translation', { detail: what, key: 'Space' });
}

function pokeChrome() {
  els.body.classList.remove('chrome-hidden');
  clearTimeout(chromeTimer);
  if (running) chromeTimer = setTimeout(hideChrome, CHROME_HIDE_MS);
}

// Fade the controls only when nobody is using them: not while the pointer
// rests on them (reading a tooltip), settings are open, or a control has
// keyboard focus. Focus left behind by a mouse click doesn't count.
function hideChrome() {
  const inUse =
    els.settings.matches(':popover-open') ||
    els.controls.matches(':hover') ||
    Boolean(els.controls.querySelector(':focus-visible'));
  if (inUse) {
    chromeTimer = setTimeout(hideChrome, CHROME_HIDE_MS);
    return;
  }
  els.body.classList.add('chrome-hidden');
  if (tipState.target && els.controls.contains(tipState.target)) hideTip();
}

['pointermove', 'pointerdown', 'keydown'].forEach((type) => addEventListener(type, pokeChrome, { passive: true }));
els.body.addEventListener('focusin', pokeChrome);

// ---------- Settings popover ----------

const providerChanges = new BroadcastChannel('lt.providers');
const renderProviders = setupProviderControls(api, applyServerConfig);

function applyServerConfig(next, broadcast = false) {
  const changed = server.revision !== next.revision;
  Object.assign(server, next);
  renderProviders(next);
  if (changed && !DEMO && !scene) {
    if (running) pause();
    chain = Promise.resolve();
    updateProviderAvailability();
  }
  updateUsage();
  if (broadcast) providerChanges.postMessage(null);
}

function updateProviderAvailability() {
  if (!server.providers?.[server.active].ready) {
    return block(server.providers
      ? `Set up ${PROVIDERS[server.active].name} in Settings`
      : 'Could not load providers. Open Settings to retry.');
  }
  els.body.classList.remove('blocked');
  els.toggle.disabled = false;
  els.notice.textContent = '';
  clearMessage();
  if (status !== 'paused') setStatus('ready');
  updateChrome();
}

providerChanges.addEventListener('message', async () => {
  try {
    applyServerConfig(await api('/api/config'));
  } catch {
    // The Settings popover can refresh again when the server is available.
  }
});

function fillLanguageSelects() {
  for (const select of [els.langA, els.langB]) {
    select.replaceChildren(
      ...LANGUAGES.map((l) => {
        const o = document.createElement('option');
        o.value = l.locale;
        o.textContent = l.name;
        o.lang = l.translator;
        return o;
      }),
    );
  }
}

const SVG = 'http://www.w3.org/2000/svg';
function setDirection(button, from, to) {
  const arrow = document.createElementNS(SVG, 'svg');
  arrow.setAttribute('class', 'arrow');
  arrow.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(SVG, 'use');
  use.setAttribute('href', '#i-arrow');
  arrow.append(use);
  const a = document.createElement('span');
  a.textContent = from.code;
  const b = document.createElement('span');
  b.textContent = to.code;
  button.replaceChildren(a, arrow, b);
}

function syncSettingsUI() {
  const [A, B] = pair();
  els.langA.value = A.locale;
  els.langB.value = B.locale;
  for (const o of els.langA.options) o.disabled = o.value === B.locale;
  for (const o of els.langB.options) o.disabled = o.value === A.locale;
  setDirection(els.modeAB, A, B);
  setDirection(els.modeBA, B, A);
  els.modeAB.setAttribute('aria-label', `Only ${A.name} to ${B.name}`);
  els.modeBA.setAttribute('aria-label', `Only ${B.name} to ${A.name}`);
  setTip(els.modeAB, `Only ${A.name} → ${B.name}`, { detail: `Listens for ${A.name} only`, key: '1' });
  setTip(els.modeBA, `Only ${B.name} → ${A.name}`, { detail: `Listens for ${B.name} only`, key: '2' });
  setTip(els.modeButtons[0], 'Detect language automatically', {
    detail: `Listens for ${A.name} and ${B.name}`,
    key: '0',
  });
  setTip(els.swap, 'Swap languages', { detail: `${B.name} first, ${A.name} second` });
  labelToggle();
  for (const b of els.modeButtons) b.setAttribute('aria-checked', String(b.dataset.mode === settings.mode));
  updateUsage();
}

// Language or mode changed: restart the single recognizer, keep the captions.
function applyLanguageChange() {
  saveSettings();
  syncSettingsUI();
  renderLog(false);
  if (running && !DEMO && !scene) {
    const my = ++gen;
    teardown();
    stopUsage();
    if (my !== gen) return;
    retries = 0;
    setStatus('starting');
    connect(my);
  }
}

els.langA.addEventListener('change', () => {
  settings.a = els.langA.value;
  applyLanguageChange();
});
els.langB.addEventListener('change', () => {
  settings.b = els.langB.value;
  applyLanguageChange();
});
els.swap.addEventListener('click', () => {
  [settings.a, settings.b] = [settings.b, settings.a];
  if (settings.mode !== 'auto') settings.mode = settings.mode === 'ab' ? 'ba' : 'ab';
  applyLanguageChange();
});
els.modeButtons.forEach((b) =>
  b.addEventListener('click', () => {
    if (settings.mode === b.dataset.mode) return;
    settings.mode = b.dataset.mode;
    applyLanguageChange();
  }),
);
// Arrow keys move within the radio group.
els.modeButtons[0].parentElement.addEventListener('keydown', (e) => {
  if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  const i = els.modeButtons.indexOf(document.activeElement);
  if (i < 0) return;
  const next = els.modeButtons[(i + (e.key === 'ArrowRight' ? 1 : 2)) % 3];
  next.focus();
  next.click();
  e.preventDefault();
});

// Appearance: dark (white on black, for LED/OLED) or light (black on white,
// for projectors and bright rooms). theme.js applies the saved choice before
// first paint; this keeps it in step afterwards.
function applyTheme() {
  const light = settings.theme === 'light';
  if (light) document.documentElement.dataset.theme = 'light';
  else delete document.documentElement.dataset.theme;
  els.colorScheme.content = light ? 'light' : 'dark'; // native select lists and scrollbars follow
  for (const b of els.themeButtons) {
    const on = b.dataset.theme === settings.theme;
    b.setAttribute('aria-checked', String(on));
    b.tabIndex = on ? 0 : -1; // one tab stop; arrows move within
  }
}

function setTheme(theme) {
  if (settings.theme === theme) return;
  settings.theme = theme;
  saveSettings();
  // One cross-fade of the whole screen where supported; instant otherwise.
  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.startViewTransition(applyTheme);
  } else {
    applyTheme();
  }
}

els.themeButtons.forEach((b) => b.addEventListener('click', () => setTheme(b.dataset.theme)));
els.themeButtons[0].parentElement.addEventListener('keydown', (e) => {
  if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
  const i = els.themeButtons.indexOf(document.activeElement);
  if (i < 0) return;
  const next = els.themeButtons[1 - i];
  next.focus();
  next.click();
  e.preventDefault();
});

// Hang the popover from the settings button: its right edge meets the button's.
const placeSettings = () => {
  const r = els.settingsButton.getBoundingClientRect();
  els.settings.style.setProperty('--settings-right', `${Math.max(8, document.documentElement.clientWidth - r.right)}px`);
};
els.settings.addEventListener('beforetoggle', (e) => {
  if (e.newState === 'open') placeSettings();
  else showUsageEditor(false, { restoreFocus: false });
});
// A status message appearing or changing widens the status and shifts the controls.
new ResizeObserver(() => { if (els.settings.matches(':popover-open')) placeSettings(); }).observe(els.msg.parentElement);

els.settings.addEventListener('toggle', (e) => {
  els.body.classList.toggle('settings-open', e.newState === 'open');
  if (e.newState === 'open') updateUsage();
  pokeChrome();
});

// ---------- Controls ----------

const toggleRunning = () => (running ? pause() : start());
els.toggle.addEventListener('click', toggleRunning);
els.start.addEventListener('click', start);
els.smaller.addEventListener('click', () => changeScale(-SCALE_STEP));
els.larger.addEventListener('click', () => changeScale(SCALE_STEP));

// Clear needs a second click within 3 s: no dialog, no accidental wipe.
let clearArmTimer = 0;
function disarmClear() {
  clearTimeout(clearArmTimer);
  els.clear.classList.remove('armed');
  els.clear.setAttribute('aria-label', 'Clear captions');
  setTip(els.clear, 'Clear captions', { detail: 'Asks once more before it clears' });
}
els.clear.addEventListener('click', () => {
  if (els.clear.classList.contains('armed')) {
    disarmClear();
    clearCaptions();
    return;
  }
  els.clear.classList.add('armed');
  els.clear.setAttribute('aria-label', 'Confirm clear');
  setTip(els.clear, 'Click again to clear', { detail: 'Removes every caption on screen' });
  clearArmTimer = setTimeout(disarmClear, 3000);
});

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen?.();
  else document.documentElement.requestFullscreen?.().catch(() => {});
}
els.fullscreen.addEventListener('click', toggleFullscreen);
document.addEventListener('fullscreenchange', () => {
  const fs = Boolean(document.fullscreenElement);
  els.body.classList.toggle('fullscreen', fs);
  els.fullscreen.setAttribute('aria-label', fs ? 'Exit full screen' : 'Full screen');
  setTip(els.fullscreen, fs ? 'Exit full screen' : 'Full screen', { key: 'F' });
});

addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const tag = e.target?.tagName;
  if (tag === 'SELECT' || tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.closest?.('.provider-settings')) return;
  if (e.key === ' ' && tag !== 'BUTTON') {
    e.preventDefault();
    toggleRunning();
  } else if (e.key === 'f' || e.key === 'F') {
    toggleFullscreen();
  } else if (e.key === '+' || e.key === '=') {
    changeScale(SCALE_STEP);
  } else if (e.key === '-' || e.key === '_') {
    changeScale(-SCALE_STEP);
  } else if (['0', '1', '2'].includes(e.key)) {
    // Direction without opening the panel: 0 = detect, 1 = A → B, 2 = B → A.
    // Locking the direction during a one-language talk rules out misdetection.
    const mode = { 0: 'auto', 1: 'ab', 2: 'ba' }[e.key];
    if (settings.mode !== mode) {
      settings.mode = mode;
      applyLanguageChange();
    }
    const [A, B] = pair();
    const label = mode === 'auto' ? 'Auto-detect' : mode === 'ab' ? `${A.code} → ${B.code} only` : `${B.code} → ${A.code} only`;
    showMessage(label, 'info', { transientMs: 2000 });
  }
});

let resizeFrame = 0;
addEventListener('resize', () => {
  cancelAnimationFrame(resizeFrame);
  resizeFrame = requestAnimationFrame(() => {
    fit();
    scrollLog();
    if (els.settings.matches(':popover-open')) placeSettings();
  });
});

// ---------- Boot ----------

async function boot() {
  try {
    Object.assign(server, await api('/api/config'));
  } catch {
    /* fall back to built-in defaults */
  }
  const [defA, defB] = DEMO ? (await import('./demo.js')).SAMPLE_LANGUAGES : server.defaultLanguages;
  if (DEMO) {
    settings.a = defA;
    settings.b = defB;
  }
  if (!byLocale(settings.a) || !byLocale(settings.b) || settings.a === settings.b) {
    settings.a = defA;
    settings.b = defB;
  }
  if (!['auto', 'ab', 'ba'].includes(settings.mode)) settings.mode = 'auto';
  if (!(settings.scale >= SCALE_MIN && settings.scale <= SCALE_MAX)) settings.scale = SCALE_DEFAULT;
  if (!['dark', 'light'].includes(settings.theme)) settings.theme = 'dark';

  fillLanguageSelects();
  renderProviders(server);
  syncSettingsUI();
  applyScale();
  applyTheme();
  setStatus('ready');
  clearMessage();
  render();
  updateChrome();

  if (!DEMO) updateProviderAvailability();
  if (DEMO && params.has('autoplay')) start();
}

await document.fonts?.ready;
boot();
