# Minimal Live Translator

[![License: MIT](https://img.shields.io/github/license/xpiu/live-translator)](LICENSE)
[![Node.js >= 22](https://img.shields.io/badge/node-%3E%3D22-339933?logo=node.js&logoColor=white)](package.json)
[![Dependencies: 1](https://img.shields.io/badge/dependencies-1-brightgreen)](package.json)
[![Last commit](https://img.shields.io/github/last-commit/xpiu/live-translator)](https://github.com/xpiu/live-translator/commits/main)

Live two-way translated captions for any conversation between people who speak two different languages.

The app listens to the microphone, works out which of the two languages is being spoken, and shows the translation into the other one within a few seconds. The newest phrase appears large at the top; a two-column bilingual log underneath keeps everything said earlier, each original next to its translation.

It works wherever two languages meet:

- **Events and talks:** plug a laptop into the room's TV or projector so everyone can read along.
- **Personal meetings:** put the laptop on the table between you, at a family dinner, a doctor's visit or a meeting with a new neighbour.
- **Calls:** play a phone or video call through the laptop's speakers and both sides get captioned.
- **Parties and gatherings:** leave it running on a TV so guests who don't share a language can still talk.

> **Free to use.** All you need is two free Azure API keys, one for Azure Speech and one for Azure Translator. Their free (F0) tiers include 5 hours of speech recognition and 2 million translated characters a month, and never bill you: once the quota is used up, Azure simply stops answering until the next month. See [Setup](#setup). (Limits as of 2026-12-07.)

![Animated GIF of the built-in 30-second demo: the settings panel with the English/Spanish pair, then an English speaker and a Spanish speaker talk about how AI helps people understand each other. Each phrase appears large in translation with its original underneath, and earlier phrases build up a two-column bilingual log](docs/demo.gif)

*The built-in 30-second demo: an English speaker and a Spanish speaker talk about how AI helps people understand each other. Shown in light mode; a sun/moon switch in settings flips to dark mode for LED and OLED screens.*

- **Two-way, hands-free:** detects the language phrase by phrase, so people can take turns without anyone switching modes.
- **Readable from across the room:** large type, adjustable text size, full-screen mode, and dark or light captions.
- **Any two of 14 languages:** English, French, German, Spanish, Dutch, Italian, Portuguese, Chinese (Simplified and Traditional), Japanese, Korean, Thai, Vietnamese and Indonesian. Adding another takes one line.
- **Minimal:** one small Node.js server and vanilla HTML/CSS/JS, with the Azure Speech SDK as the only dependency. No build step, framework, database, account or hosting.
- **Records nothing:** captions live in browser memory and disappear when you close the page.

![Caption screen at 1920×1080 near the end of the 30-second demo: the newest phrase in Spanish with its English original, above a two-column English/Spanish log of the conversation so far](docs/screenshot.png)

## Try the demo (no Azure needed)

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
- A free [Azure account](https://azure.microsoft.com/free/) with two F0 resources, **Azure Speech** and **Azure Translator**. Azure may ask for a card at sign-up to verify your identity; F0 resources never charge it.

Prefer OpenAI? Switching to OpenAI mini transcribe and text translation is a small change: ask your AI assistant, or send a pull request.

## Setup

### 1. Create the Azure resources

In the [Azure Portal](https://portal.azure.com/):

1. Create a [Speech resource](https://portal.azure.com/#create/Microsoft.CognitiveServicesSpeechServices) on the **Free F0** tier.
2. Create a [Translator resource](https://portal.azure.com/#create/Microsoft.CognitiveServicesTextTranslation) on the **Free F0** tier, in a specific region (for example the same as Speech) rather than *Global*.
3. For each, open **Keys and Endpoint** and copy **Key 1** and the **Location/Region** (for example `westeurope`).

Azure allows one F0 resource of each type per subscription.

### 2. Configure and start

```sh
cp .env.example .env    # then paste in your keys and regions
npm start
```

Open <http://localhost:3000> and allow microphone access. `.env` is git-ignored; never commit it.

## Using it

1. Open the app in Chrome or Edge (on the big screen, for an event).
2. Choose the two languages in the settings panel (gear icon). The app remembers them.
3. Press **F** for full screen and **Space** to start. The controls hide while listening; move the mouse or press a key to bring them back.
4. Press **Space** to pause. This releases the microphone and saves quota.
5. Let people know their speech is sent to Microsoft Azure for recognition and translation.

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

The settings panel also shows this month's speech minutes and a sun/moon switch for light or dark captions. Dark suits LED and OLED screens; light suits projectors and bright rooms.

### The status dot

| Colour | Meaning |
| --- | --- |
| Grey | Ready or paused |
| Green | Listening |
| Amber | Reconnecting after a network problem |
| Red | An error or the quota has been reached (a short message appears next to it) |

## Configuration

All settings live in `.env` (see [`.env.example`](.env.example)):

| Variable | Default | Description |
| --- | --- | --- |
| `AZURE_SPEECH_KEY` | none | Key of your Azure Speech resource |
| `AZURE_SPEECH_REGION` | `westeurope` | Region of the Speech resource |
| `AZURE_TRANSLATOR_KEY` | none | Key of your Azure Translator resource |
| `AZURE_TRANSLATOR_REGION` | `westeurope` | Region of the Translator resource |
| `DEFAULT_LANGUAGES` | `en-US,es-ES` | Starting language pair: two locales from [`public/languages.js`](public/languages.js). A pair chosen in the app overrides it. |
| `PORT` | `3000` | Local port |
| `MAX_ACTIVE_MINUTES` | `300` | Local monthly limit on speech minutes. The app warns at 90% and stops at the limit. |

### Adding a language

Add one entry to [`public/languages.js`](public/languages.js):

```js
{ locale: 'pl-PL', translator: 'pl', name: 'Polski', code: 'PL' },
```

- `locale` must support [Speech language identification](https://learn.microsoft.com/azure/ai-services/speech-service/language-support?tabs=language-identification).
- `translator` is the [Translator language code](https://learn.microsoft.com/azure/ai-services/translator/language-support), which isn't always the locale prefix (for example `zh-CN` → `zh-Hans`).
- `name` is the language's own name; `code` is the short label in the direction switch.

## Cost and quotas

Speech minutes are the real limit: a typical session uses only a fraction of the 2 million translated characters.

- The app counts listening minutes (across pauses and reloads), warns at 90% of `MAX_ACTIVE_MINUTES` and stops at the limit. This is a local estimate; Azure's quota is what actually applies.
- Language switches can bill a little overlapping audio, so the quota may run out before 5 full hours. Rehearsals count too.
- On F0, Azure stops serving requests at the limit rather than charging, and the app never switches to a paid tier.

## Privacy and security

- **What leaves the laptop:** microphone audio goes to Azure Speech while listening, and each finished phrase goes to Azure Translator. Nothing else, no telemetry. See Microsoft's data handling for [Speech](https://learn.microsoft.com/legal/cognitive-services/speech-service/speech-to-text/data-privacy-security) and [Translator](https://learn.microsoft.com/legal/cognitive-services/translator/data-privacy-security).
- **Nothing is recorded:** no audio is saved and captions are never written to disk. Only settings and the usage counter go in `localStorage`. Recognised phrases are printed to the browser console for debugging, which clears when the page closes.
- **Keys stay on the server:** the browser only gets short-lived (10-minute) Speech tokens, never your Azure keys.
- **Local only:** the server listens on `127.0.0.1`, serves a fixed list of files and rejects cross-origin and DNS-rebinding requests. Don't expose it to a network.

## Troubleshooting

| Message | What to do |
| --- | --- |
| `Azure keys missing in .env` | Create `.env` from `.env.example`, fill in all four Azure values and restart. |
| `Azure Speech key rejected` / `Azure Translator key rejected` | Check the key belongs to that resource and the region matches its **Location/Region**. |
| `Microphone blocked` / `No microphone found` | Allow microphone access for `localhost` in the browser's site settings and check the system's input device. |
| `Speech quota reached` / `Translator quota reached` | The free monthly quota is used up. It resets next month. |
| `Usage limit reached` | The local `MAX_ACTIVE_MINUTES` limit was hit. Raise it only if your Azure quota has room. |
| `Connection lost` | Reconnecting failed. Check the network and press Space. |
| `Port 3000 is already in use` | Set another `PORT` in `.env`. |
| Odd or missing phrases | The app drops very low-confidence phrases (usually speech run through the wrong language's model). Move the microphone closer, or lock a direction with **1** / **2** while only one language is spoken. |

## How it works

```text
microphone ──► Azure Speech (continuous language ID over the two languages)
                 │  finished phrase + detected language
                 ▼
           local server /api/translate ──► Azure Translator
                 │  translation
                 ▼
           caption screen (newest phrase + bilingual log)
```

- **[`server.js`](server.js):** dependency-free Node.js server. Serves the page, swaps the Speech key for short-lived tokens and forwards text to Translator.
- **[`public/app.js`](public/app.js):** runs the Speech SDK, queues phrases in order, groups them into paragraphs and renders the captions.
- **[`public/languages.js`](public/languages.js):** the supported languages, shared by browser and server.
- **[`public/demo.js`](public/demo.js):** sample phrases and the 30-second demo scene.

Two Azure services are needed because the JavaScript SDK supports continuous language identification for speech recognition but not for its built-in speech translation.

## Docs

- [`DESIGN.md`](DESIGN.md): the visual design system.
- [`PRODUCT.md`](PRODUCT.md): users, context and product principles.

## Contributing

Issues and pull requests are welcome. The project is deliberately small (no framework, no build step, one runtime dependency); please keep changes in that spirit.

## License

[MIT](LICENSE)
