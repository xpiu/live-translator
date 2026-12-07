// Apply the saved light/dark appearance before the first paint, so a light
// screen never flashes black on load. Classic script, loaded in <head>.
// app.js owns the setting after boot (lt.settings.theme).
try {
  const theme = JSON.parse(localStorage.getItem('lt.settings') || '{}').theme;
  if (theme === 'light') {
    document.documentElement.dataset.theme = 'light';
    document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', 'light');
  }
} catch {
  /* storage blocked or corrupt: stay dark */
}
