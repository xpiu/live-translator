// Supported languages, shared by the browser (app.js) and the server (server.js).
// Each entry must be supported by both Azure Speech language identification
// (`locale`) and Azure Translator (`translator`). Adding a language = adding one entry.
//
//   locale      Speech recognition locale used for language identification
//   translator  Azure Translator language code
//   name        The language's own name, shown in the settings panel
//   code        Short label shown in the mode switch

export const LANGUAGES = [
  { locale: 'en-US', translator: 'en', name: 'English', code: 'EN' },
  { locale: 'vi-VN', translator: 'vi', name: 'Tiếng Việt', code: 'VI' },
  { locale: 'fr-FR', translator: 'fr', name: 'Français', code: 'FR' },
  { locale: 'de-DE', translator: 'de', name: 'Deutsch', code: 'DE' },
  { locale: 'es-ES', translator: 'es', name: 'Español', code: 'ES' },
  { locale: 'nl-NL', translator: 'nl', name: 'Nederlands', code: 'NL' },
  { locale: 'it-IT', translator: 'it', name: 'Italiano', code: 'IT' },
  { locale: 'pt-BR', translator: 'pt', name: 'Português', code: 'PT' },
  { locale: 'zh-CN', translator: 'zh-Hans', name: '中文（简体）', code: 'ZH' },
  { locale: 'zh-TW', translator: 'zh-Hant', name: '中文（繁體）', code: 'ZH-TW' },
  { locale: 'ja-JP', translator: 'ja', name: '日本語', code: 'JA' },
  { locale: 'ko-KR', translator: 'ko', name: '한국어', code: 'KO' },
  { locale: 'th-TH', translator: 'th', name: 'ไทย', code: 'TH' },
  { locale: 'id-ID', translator: 'id', name: 'Bahasa Indonesia', code: 'ID' },
];

export const byLocale = (locale) =>
  LANGUAGES.find((l) => l.locale.toLowerCase() === String(locale).toLowerCase());

export const TRANSLATOR_CODES = new Set(LANGUAGES.map((l) => l.translator));
