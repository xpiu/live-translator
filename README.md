# Minimal Live Translator

[![License: MIT](https://img.shields.io/github/license/xpiu/live-translator)](LICENSE)
[![Node.js >= 22](https://img.shields.io/badge/node-%3E%3D22-339933?logo=node.js&logoColor=white)](package.json)
[![Dependencies: 1](https://img.shields.io/badge/dependencies-1-brightgreen)](package.json)

Live two-way translated captions for any conversation between people who speak two different languages.

The app listens to the microphone, works out which of the two languages is being spoken, and shows the translation into the other one within a few seconds. The newest phrase appears large at the top; a two-column bilingual log underneath keeps everything said earlier, each original next to its translation.

It works wherever two languages meet:

- **Events and talks:** plug a laptop into the room's TV or projector so everyone can read along.
- **Personal meetings:** put the laptop on the table between you, at a family dinner, a doctor's visit or a meeting with a new neighbour.
- **Calls:** play a phone or video call through the laptop's speakers and both sides get captioned.
- **Parties and gatherings:** leave it running on a TV so guests who don't share a language can still talk.

![Animated GIF of a session: the cursor opens Settings and checks the English/Spanish pair, automatic language detection, the provider and this month's usage, switches from the dark to the light theme, then starts listening with the microphone button. An English speaker and a Spanish speaker take turns; each phrase appears large in translation with its original underneath, and earlier phrases build up a two-column bilingual log](docs/demo.gif)

*A session from start to finish (staged with scripted phrases): check the languages and provider in Settings, switch to light for a bright room, then start listening. An English speaker and a Spanish speaker take turns, and each phrase appears in the other language.*

- **Two-way, hands-free:** detects the language phrase by phrase, so people can take turns without anyone switching modes.
- **Your choice of provider:** Microsoft Azure, OpenAI or Google Gemini handles speech recognition and translation. Switch any time in Settings; see [how to switch providers](#choose-or-switch-providers).
- **Readable from across the room:** large type, adjustable text size, full-screen mode, and dark or light captions.
- **Any two of 14 languages:** English, French, German, Spanish, Dutch, Italian, Portuguese, Chinese (Simplified and Traditional), Japanese, Korean, Thai, Vietnamese and Indonesian. Adding another takes one line.
- **Minimal:** one small Node.js server and vanilla HTML/CSS/JS, with the Azure Speech SDK as the only dependency. No build step, framework, database or hosting.
- **Records nothing:** captions live in browser memory and disappear when you close the page.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshot-dark.png">
  <img src="docs/screenshot.png" alt="Caption screen at 1920×1080 during a live session at the default caption size: the newest phrase in English with its Spanish original, above a two-column English/Spanish log of the conversation so far">
</picture>

## Try the demo

```sh
git clone https://github.com/xpiu/live-translator.git
cd live-translator
npm install
npm run demo
```

Open <http://localhost:3000/?demo> in Chrome or Edge and press **Space** to play sample English/Spanish phrases on the real caption screen. No microphone or keys needed. Add `&autoplay` to start right away, or `&interval=3000` to change the pace (in milliseconds).

For the scripted **30-second demo** shown above, open the settings panel (gear icon, top right) and choose **Start 30-second demo**.

## Requirements

- [Node.js](https://nodejs.org/) 22 or newer
- Chrome or Edge (the app uses the Popover API and screen wake lock)
- A microphone; for events, ideally the room's own audio feed
- Credentials for one provider for live captions

## Setup

```sh
npm install
npm start
```

### Choose or switch providers

1. Open <http://localhost:3000> and click the **Settings** gear in the top-right corner.
2. Open the provider dropdown below the language controls and select **Microsoft Azure**, **OpenAI** or **Google Gemini**. The selected provider handles both speech recognition and translation.
3. If the provider shows **Setup needed**, enter its credentials in **Keys** and click **Save**. Switching providers pauses listening. Press **Space** to start with the selected provider.

![Settings after choosing Google Gemini, marked Setup needed: the Keys form is open with an API key being entered, and the caption screen asks to set up Google Gemini in Settings](docs/provider-settings.png)

### Get credentials

| Provider | Credentials |
| --- | --- |
| Microsoft Azure | Create [Speech](https://portal.azure.com/#create/Microsoft.CognitiveServicesSpeechServices) and [Translator](https://portal.azure.com/#create/Microsoft.CognitiveServicesTextTranslation) resources. Copy **Key 1** from each resource and enter the Speech region. Enter the Translator region if that resource is regional. For F0 quotas, select the **Free F0** tier on both resources. |
| OpenAI | Create one [OpenAI project API key](https://platform.openai.com/api-keys) that can call Audio Transcriptions and Responses. The project needs access to [GPT-Transcribe](https://developers.openai.com/api/docs/models/gpt-transcribe) and [GPT-5.4 mini](https://developers.openai.com/api/docs/models/gpt-5.4-mini). |
| Google Gemini | Create one [Gemini API key in Google AI Studio](https://aistudio.google.com/apikey) for a project that can call [Gemini 3.5 Flash-Lite](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite). |

The app saves your selection and one set of credentials per provider in the local, git-ignored `.env` file. To replace a saved key, enter the new value under **Keys** and click **Save**. Blank key fields keep their saved values. To clear a provider's credentials, choose **Remove** and confirm. Changes apply immediately. Updating or removing the active provider's credentials pauses listening.

You can also configure the app by copying [`.env.example`](.env.example) to `.env` and editing it before starting. An existing Azure setup loads automatically.

## Using it

1. Open the app in Chrome or Edge (on the big screen, for an event).
2. Choose the two languages in the settings panel (gear icon). The app remembers them.
3. Press **F** for full screen and **Space** to start. The controls hide while listening; move the mouse or press a key to bring them back.
4. Press **Space** to pause. This releases the microphone and saves quota.
5. Let people know their speech is sent to the selected provider for recognition and translation.

Microphone placement and background noise matter far more than any setting. For an event, rehearse with the real microphone in the real room; at a table or party, keep the laptop close to whoever is speaking.

### Keyboard shortcuts

| Key | Action |
| --- | --- |
| Space | Start / pause |
| F | Full screen |
| + / − | Larger / smaller text |
| 0 | Detect the language automatically (default) |
| 1 / 2 | Translate in one direction only: A → B or B → A |
| Esc | Close the settings panel |

Click the minutes readout in Settings to edit your monthly listening limit. Enter a positive whole number and choose **Save**. The limit applies immediately and is remembered in that browser across providers.

The sun/moon switch changes the caption theme. Dark suits LED and OLED screens, and light suits projectors and bright rooms.

### The status dot

| Colour | Meaning |
| --- | --- |
| Grey | Ready or paused |
| Green | Listening (brighter while someone is speaking) |
| Amber | Connecting, or reconnecting after a network problem |
| Red | An error or the quota has been reached (a short message appears next to it) |

## Configuration

Server and provider settings live in [`.env`](.env.example).

| Variable | Default | Description |
| --- | --- | --- |
| `TRANSLATION_PROVIDER` | `azure` | Active provider (`azure`, `openai`, or `gemini`) |
| `AZURE_SPEECH_KEY` | none | Key of your Azure Speech resource |
| `AZURE_SPEECH_REGION` | none | Region of the Speech resource |
| `AZURE_TRANSLATOR_KEY` | none | Key of your Azure Translator resource |
| `AZURE_TRANSLATOR_REGION` | none | Region of the Translator resource, blank for global resources |
| `OPENAI_API_KEY` | none | OpenAI project API key |
| `GEMINI_API_KEY` | none | Google AI Studio API key |
| `DEFAULT_LANGUAGES` | `en-US,es-ES` | Starting language pair: two locales from [`public/languages.js`](public/languages.js). A pair chosen in the app overrides it. |
| `PORT` | `3000` | Local port |
| `MAX_ACTIVE_MINUTES` | `1000` | Default monthly listening limit in minutes. A limit saved in Settings overrides this value for that browser. |

### Adding a language

Add one entry to [`public/languages.js`](public/languages.js):

```js
{ locale: 'pl-PL', translator: 'pl', name: 'Polski', code: 'PL' },
```

- `locale` must support [Speech language identification](https://learn.microsoft.com/azure/ai-services/speech-service/language-support?tabs=language-identification).
- `translator` is the [Translator language code](https://learn.microsoft.com/azure/ai-services/translator/language-support), which isn't always the locale prefix (for example `zh-CN` → `zh-Hans`).
- `name` is the language's own name; `code` is the short label in the direction switch.

## Cost and quotas

- The app counts listening minutes per browser across providers, warns at 90% of the monthly limit and stops at the limit.
- Azure F0 stops serving requests at its quota. OpenAI and Gemini use your project's API limits and billing settings. The listening timer measures time and cannot enforce a spending limit.

## Privacy and security

- **What leaves the laptop:** Azure receives the microphone stream for Speech and each completed phrase for Translator. OpenAI and Gemini receive short microphone clips through the local server. OpenAI also receives the transcript for translation.
- **Nothing is recorded:** no audio is saved and captions are never written to disk. Only settings and the usage counter go in `localStorage`. Recognised phrases are printed to the browser console for debugging, which clears when the page closes.
- **Saved keys stay in `.env`:** Settings shows whether a key is saved and accepts a replacement. The server sends short-lived Speech tokens to the browser when using Azure.
- **Local only:** the server listens on `127.0.0.1`, serves a fixed list of files and rejects cross-origin and DNS-rebinding requests. Don't expose it to a network.

## Troubleshooting

| Message | What to do |
| --- | --- |
| `Set up … in Settings` | Open **Settings → Keys** and enter the credentials for the selected provider. |
| `Azure Speech key rejected` / `Azure Translator key rejected` | Check the key belongs to that resource and the region matches its **Location/Region**. |
| `Microphone blocked` / `No microphone found` | Allow microphone access for `localhost` in the browser's site settings and check the system's input device. |
| `Speech quota reached` / `Translator quota reached` | The free monthly quota is used up. It resets next month. |
| `Usage limit reached` | The local monthly limit was reached. Click the minutes readout in Settings to adjust it. |
| `Connection lost` | Reconnecting failed. Check the network and press Space. |
| `Port 3000 is already in use` | Set another `PORT` in `.env`. |
| Odd or missing phrases | Move the microphone closer, or lock a direction with **1** / **2** while only one language is spoken. |

## How it works

- **Azure** streams the microphone to the Speech SDK and sends each final transcript to Translator through the local server.
- **OpenAI and Gemini** split the microphone audio at pauses or after eight seconds of speech. OpenAI transcribes each clip and translates the transcript in a second request. Gemini transcribes and translates the clip in one request. These providers show a caption once the clip has been processed.
- **[`public/app.js`](public/app.js):** displays the latest phrase above a bilingual log and keeps captions in speech order.
- **[`public/languages.js`](public/languages.js):** the supported languages, shared by browser and server.
- **[`public/demo.js`](public/demo.js):** sample phrases and the 30-second demo scene.

## Commercial alternatives

- [Maestra](https://live.maestra.ai/) — Automatic bilingual captions in your browser
- [LiveVoice](https://livevoice.io/en/help/article/subtitle-screens) — Full-screen captions for alternating speakers
- [Wordly](https://www.wordly.ai/ai-captioning) — Multilingual captions on shared event screens
- [BOTNOI Group](https://botnoi.live/) — Stage subtitles and bilingual browser conversations
- [FingersCrossed S.L.](https://oye.live/) — Browser captions for projectors and phones
- [SCAPTION](https://scaption.app/) — Side-by-side captions for venue screens
- [Event Translate](https://eventranslate.com/) — Translated captions over presentation slides
- [Interprefy](https://www.interprefy.com/solutions) — Enterprise speech translation and venue captions
- [Soniox](https://soniox.com/soniox-app/for/travelers-two-way-translation) — Live text translation for bilingual conversations

## Docs

- [`CHANGELOG.md`](CHANGELOG.md): what changed in each release.
- [`DESIGN.md`](DESIGN.md): the visual design system.
- [`PRODUCT.md`](PRODUCT.md): users, context and product principles.

## Contributing

We’re looking for collaborators to help improve Minimal Live Translator. If you have an idea, spot a bug, or want to improve the docs, we’d love to hear from you. Open an issue or send us a pull request. Small changes are welcome, too!

Please keep changes in the spirit of this deliberately small project, with no framework, no build step and one runtime dependency.

## License

[MIT](LICENSE)
