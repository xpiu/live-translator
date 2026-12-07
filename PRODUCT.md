# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Vanilla HTML, CSS and JavaScript in Chrome or Edge; a small Node.js 22+ localhost server; the official Azure Speech JavaScript SDK. No framework, no build step.

## Users

- **Audience:** attendees of a live meetup or workshop (for example English and Spanish speakers) who read translated captions on a large TV or LED screen from several metres away, while also watching the speaker.
- **Operator:** the organiser, who knows the app. They run a laptop connected to the screen and start, pause and configure it.

## Product Purpose

The app captures the room microphone, detects which of two configured languages is being spoken, and shows the translation into the other language within seconds. It lets two language groups follow one conversation without an interpreter. It succeeds when attendees can read the latest phrase at a glance from the back of the room and catch up on everything said before it, in either language.

## Positioning

A local, single-screen captioning tool for two languages at once. It works without accounts or cloud hosting, stays within the free Azure tiers, and records nothing.

## Operating Context

- An event of about five hours with breaks. The operator pauses during breaks to save quota.
- The display is a 16:9 TV/LED screen, usually 1920×1080, running full screen, with the laptop near the operator.
- The room is noisy. Speakers alternate languages between phrases, not within one.
- There is no event branding on the screen.

## Capabilities and Constraints

- Two configurable languages chosen from a curated list. The default is en-US / es-ES.
- Auto-detects the language, with a manual fallback (A → B or B → A).
- Shows the newest phrase large, above a two-column bilingual log (one column per language, original and translation side by side, grouped into paragraphs). Captions are kept in memory only.
- Skips phrases with very low recognition confidence (speech transcribed with the wrong language's model).
- Controls are icon buttons only. Text appears on screen only for captions (the newest phrase with its original, and the bilingual log) and for error or warning messages.
- Language settings live behind a settings button and are not on the main screen.
- Free Azure F0 tiers only. A local usage meter warns at 90% of `MAX_ACTIVE_MINUTES`.

## Brand Commitments

None. The screen carries no event name or logo.

## Product Principles

1. The caption is the interface. Everything else recedes until it is needed.
2. Show words only when they carry meaning; use icons, colour and position for the rest.
3. Never lose or fake a caption: a failure keeps the last good translation visible.
4. Fail closed on cost. Stopping is better than spending.

## Accessibility & Inclusion

- Readable from several metres away on a TV: high contrast, large type, and correct diacritics for every supported script.
- Controls are keyboard reachable and have accessible names.
