# Changelog

## [0.3.1] - 2026-12-09

- Captions start at 160%, the largest size until now. Two larger sizes, 170% and 180%, narrow the side and bottom margins so the extra-large text has room. A size you already chose is kept.
- The status dot now also pulses while listening, and the pulse is slower and subtler than before. It stays still with reduced motion enabled.

## [0.3.0] - 2026-12-09

- The status dot slowly shifts between amber shades while connecting or reconnecting. On an empty caption screen, the center waveform ripples with a grayscale gradient. Both indicators stay still with reduced motion enabled.
- Edit the monthly listening limit from the minutes readout in Settings. The limit applies immediately and is saved in that browser across providers. The default is 1,000 minutes.

## [0.2.0] - 2026-12-09

- Choose Microsoft Azure, OpenAI or Google Gemini for speech recognition and translation from the navbar’s Settings menu.
- Add, replace or remove API keys in Settings. The active provider and each provider’s credentials are saved in the local `.env` file.
- Start the app before creating an `.env` file and configure your provider from Settings. Existing Azure credentials load automatically.
- Keep Settings and the microphone control accessible in narrow browser windows.
- Follow the [provider setup guide](https://github.com/xpiu/live-translator/blob/v0.2.0/README.md#choose-or-switch-providers) for a screenshot of the dropdown and a list of the credentials each provider needs.

## [0.1.0] - 2026-12-07

- Live two-way captions with Azure Speech and Azure Translator.
- Adjustable caption size, light and dark themes, and a bilingual transcript history.
- A built-in 30-second demo that runs without credentials or a microphone.

[0.3.1]: https://github.com/xpiu/live-translator/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/xpiu/live-translator/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/xpiu/live-translator/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/xpiu/live-translator/tree/v0.1.0
