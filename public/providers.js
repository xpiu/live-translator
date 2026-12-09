export const PROVIDERS = {
  azure: {
    name: 'Microsoft Azure',
    keyPage: 'https://portal.azure.com/',
    fields: [
      { name: 'AZURE_SPEECH_KEY', label: 'Speech key', secret: true },
      { name: 'AZURE_SPEECH_REGION', label: 'Speech region', hint: 'e.g. westeurope' },
      { name: 'AZURE_TRANSLATOR_KEY', label: 'Translator key', secret: true },
      { name: 'AZURE_TRANSLATOR_REGION', label: 'Translator region (regional resources)', hint: 'Blank for global resources', optional: true },
    ],
  },
  openai: {
    name: 'OpenAI',
    keyPage: 'https://platform.openai.com/api-keys',
    fields: [{ name: 'OPENAI_API_KEY', label: 'API key', secret: true }],
  },
  gemini: {
    name: 'Google Gemini',
    keyPage: 'https://aistudio.google.com/apikey',
    fields: [{ name: 'GEMINI_API_KEY', label: 'API key', secret: true }],
  },
};
