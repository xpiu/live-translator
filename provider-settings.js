import { randomUUID } from 'node:crypto';
import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import { parseEnv } from 'node:util';
import { PROVIDERS } from './public/providers.js';

const providerName = 'TRANSLATION_PROVIDER';
const fields = Object.values(PROVIDERS).flatMap((provider) => provider.fields);
const keyPattern = /^[\x21-\x7e]{1,2048}$/;
const regionPattern = /^[a-z0-9]{1,40}$/i;

export async function loadProviderSettings(path) {
  async function readEnv() {
    try {
      return await readFile(path, 'utf8');
    } catch (err) {
      if (err.code === 'ENOENT') return '';
      throw err;
    }
  }

  const file = parseEnv(await readEnv());
  const env = (name) => (file[name] ?? process.env[name] ?? '').trim();
  const savedProvider = env(providerName).toLowerCase();
  let active = Object.hasOwn(PROVIDERS, savedProvider) ? savedProvider : 'azure';
  let values = Object.fromEntries(fields.map(({ name }) => [name, env(name)]));
  // Only a valid region identifier can become part of the Azure Speech hostname.
  for (const { name, secret } of fields) {
    if (!secret && !regionPattern.test(values[name])) values[name] = '';
  }
  let revision = randomUUID();
  let writes = Promise.resolve();

  const isReady = (id) => PROVIDERS[id].fields.every(({ name, optional }) => optional || Boolean(values[name]));

  function summary() {
    const providers = {};
    for (const [id, { fields }] of Object.entries(PROVIDERS)) {
      providers[id] = {
        ready: isReady(id),
        hasKeys: fields.some(({ name, secret }) => secret && Boolean(values[name])),
        fields: Object.fromEntries(fields.map(({ name, secret }) =>
          [name, secret ? Boolean(values[name]) : values[name]])),
      };
    }
    return { active, revision, providers };
  }

  async function update({ provider, action, fields: proposed } = {}) {
    if (typeof provider !== 'string' || !Object.hasOwn(PROVIDERS, provider) || !['select', 'save', 'remove'].includes(action)) {
      throw settingsError('Choose a supported provider and action.');
    }
    const changes = {};
    if (action === 'select') {
      if (provider === active) return;
      changes[providerName] = provider;
    } else {
      if (action === 'save' && (!proposed || typeof proposed !== 'object' || Array.isArray(proposed))) {
        throw settingsError('Enter the provider credentials.');
      }
      for (const { name, label, secret } of PROVIDERS[provider].fields) {
        if (action === 'remove') {
          changes[name] = '';
          continue;
        }
        if (!Object.hasOwn(proposed, name)) continue;
        const raw = proposed[name];
        const value = typeof raw === 'string' ? raw.trim() : null;
        const pattern = secret ? keyPattern : regionPattern;
        if (value === null || (raw && !pattern.test(value)) || (secret && /['"`]/.test(value))) {
          throw settingsError(`Check the ${label} and try again.`);
        }
        if (!secret || value) changes[name] = value;
      }
      if (action === 'save') {
        const missing = PROVIDERS[provider].fields.find(({ name, optional }) => !optional && !(changes[name] ?? values[name]));
        if (missing) throw settingsError(`Enter the ${missing.label}.`);
      }
    }
    if (!Object.keys(changes).length) return;

    await writeEnv(path, await readEnv(), changes);
    if (action === 'select') active = provider;
    else values = { ...values, ...changes };
    if (provider === active) revision = randomUUID();
  }

  return {
    summary,
    current: () => ({ active, revision, values, ready: isReady(active) }),
    update(body) {
      const next = writes.then(() => update(body ?? {}));
      writes = next.catch(() => {});
      return next;
    },
  };
}

function settingsError(message) {
  return Object.assign(new Error(message), { status: 400 });
}

async function writeEnv(path, existing, changes) {
  const newline = existing.includes('\r\n') ? '\r\n' : '\n';
  const remaining = { ...changes };
  // Consume whole assignments, including quoted multiline values, so lines
  // inside an unrelated value are never treated as provider settings.
  const assignment = /^([ \t]*(?:export[ \t]+)?)([A-Za-z_][A-Za-z0-9_]*)[ \t]*=[ \t]*(?:"[^"]*"|'[^']*'|`[^`]*`)?[^\r\n]*/gm;
  const updated = existing.replace(assignment, (line, prefix, name) => {
    if (!Object.hasOwn(changes, name)) return line;
    delete remaining[name];
    return `${prefix}${name}='${changes[name]}'`;
  });
  const extra = Object.entries(remaining).map(([name, value]) => `${name}='${value}'`).join(newline);
  const contents = extra ? `${updated && !updated.endsWith('\n') ? updated + newline : updated}${extra}${newline}` : updated;
  const temporary = `${path}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporary, contents, { mode: 0o600, flag: 'wx' });
    await rename(temporary, path);
  } catch (err) {
    await rm(temporary, { force: true }).catch(() => {});
    throw err;
  }
}
