import { PROVIDERS } from './providers.js';

export function setupProviderControls(api, onConfig) {
  const select = document.getElementById('provider');
  const edit = document.getElementById('provider-edit');
  const form = document.getElementById('provider-form');
  const fields = document.getElementById('provider-fields');
  const remove = document.getElementById('provider-remove');
  const save = form.querySelector('[type=submit]');
  const link = document.getElementById('provider-key-link');
  const feedback = document.getElementById('provider-feedback');
  const settings = document.getElementById('settings');
  let config;
  let busy = false;
  let confirmRemoval = false;
  select.replaceChildren(...Object.entries(PROVIDERS).map(([id, { name }]) => new Option(name, id)));

  function message(text = '', error = false) {
    feedback.textContent = text;
    feedback.toggleAttribute('data-error', error);
  }

  function enableControls() {
    select.disabled = edit.disabled = busy || !config;
    fields.disabled = save.disabled = remove.disabled = busy;
  }

  function setRemovalConfirmation(armed) {
    confirmRemoval = armed;
    remove.textContent = armed ? 'Confirm removal' : 'Remove';
  }

  function renderFields() {
    if (!config || form.hidden) return;
    const { active, providers } = config;
    const provider = PROVIDERS[active];
    const current = providers[active];
    const wasFocused = form.contains(document.activeElement);
    link.href = provider.keyPage;
    setRemovalConfirmation(false);
    remove.hidden = !current.hasKeys;
    fields.replaceChildren(...provider.fields.map(({ name, label, secret, hint, optional }) => {
      const wrapper = document.createElement('label');
      const input = document.createElement('input');
      const saved = current.fields[name];
      input.name = name;
      input.type = secret ? 'password' : 'text';
      input.maxLength = secret ? 2048 : 40;
      input.required = !optional && (!secret || !saved);
      input.placeholder = secret && saved ? 'Saved · enter to replace' : hint || '';
      if (!secret) input.value = saved;
      wrapper.append(label, input);
      return wrapper;
    }));
    if (wasFocused && document.activeElement === document.body) edit.focus();
  }

  function showForm(open) {
    form.hidden = !open;
    edit.setAttribute('aria-expanded', String(open));
    if (open) renderFields();
    else {
      fields.replaceChildren();
      setRemovalConfirmation(false);
    }
  }

  function apply(next) {
    if (!next?.providers) return;
    const changed = config?.revision !== next.revision;
    config = next;
    for (const option of select.options) {
      const provider = config.providers[option.value];
      option.textContent = PROVIDERS[option.value].name + (provider.ready ? '' : ' · Setup needed');
    }
    select.value = config.active;
    enableControls();
    if (changed) renderFields();
  }

  async function mutate(action, data = {}) {
    if (busy) return;
    const provider = select.value;
    const focused = document.activeElement;
    busy = true;
    enableControls();
    message('Saving…');
    try {
      const next = await api('/api/providers', { provider, action, ...data });
      onConfig(next, true);
      if (action === 'select' && form.hidden && !config.providers[provider].ready) showForm(true);
      message(action === 'save' ? 'Saved on this computer.' : action === 'remove' ? 'Keys removed.' : '');
    } catch (err) {
      select.value = config.active;
      message(err.message, true);
    } finally {
      busy = false;
      enableControls();
      if (settings.matches(':popover-open') && document.activeElement === document.body) {
        if (focused && !focused.hidden && focused.isConnected) focused.focus();
        else edit.focus();
      }
    }
  }

  select.addEventListener('change', () => mutate('select'));
  edit.addEventListener('click', () => {
    message();
    showForm(form.hidden);
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    mutate('save', { fields: Object.fromEntries(new FormData(form)) });
  });
  remove.addEventListener('click', () => {
    if (confirmRemoval) {
      setRemovalConfirmation(false);
      mutate('remove');
    } else {
      setRemovalConfirmation(true);
      message(`Remove the saved ${PROVIDERS[config.active].name} keys?`);
    }
  });
  form.addEventListener('input', () => {
    if (!confirmRemoval) return;
    setRemovalConfirmation(false);
    message();
  });
  settings.addEventListener('toggle', async ({ newState }) => {
    if (newState === 'closed') {
      showForm(false);
      message();
      return;
    }
    if (busy) return;
    const revision = config?.revision;
    try {
      const next = await api('/api/config');
      if (busy || revision !== config?.revision || !settings.matches(':popover-open')) return;
      onConfig(next);
    } catch (err) {
      message(err.message, true);
    }
  });
  return apply;
}
