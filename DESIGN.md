---
name: Live Translator
description: Plain white live captions on true black, readable from the back of the room.
colors:
  ground-black: "#000000"
  caption-white: "#ffffff"
  original-grey: "#a3a3a3"
  log-live: "#e0e0e0"
  log-old: "#8f8f8f"
  hairline: "#1f1f1f"
  icon-grey: "#8c8c8c"
  status-grey: "#bdbdbd"
  ring-grey: "#3a3a3a"
  icon-hover-bg: "#1a1a1a"
  icon-press-bg: "#242424"
  surface: "#121212"
  surface-raised: "#1c1c1c"
  surface-line: "#2a2a2a"
  surface-text: "#f2f2f2"
  signal-ok: "#30d158"
  signal-warn: "#ff9f0a"
  signal-err: "#ff453a"
  err-text: "#ff6b61"
  warn-text: "#ffb340"
typography:
  display:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Display\", \"Segoe UI Variable Display\", \"Segoe UI\", \"Noto Sans\", \"Helvetica Neue\", Arial, \"PingFang SC\", \"PingFang TC\", \"Hiragino Sans\", \"Microsoft YaHei\", \"Microsoft JhengHei\", \"Malgun Gothic\", \"Apple SD Gothic Neo\", \"Noto Sans CJK SC\", \"Noto Sans Thai\", \"Leelawadee UI\", sans-serif"
    fontSize: "calc(min(5.9vh, 3.35vw) * var(--scale))"
    fontWeight: 600
    lineHeight: 1.24
    letterSpacing: "-0.012em"
  headline:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Display\", \"Segoe UI Variable Display\", \"Segoe UI\", \"Noto Sans\", \"Helvetica Neue\", Arial, \"PingFang SC\", \"PingFang TC\", \"Hiragino Sans\", \"Microsoft YaHei\", \"Microsoft JhengHei\", \"Malgun Gothic\", \"Apple SD Gothic Neo\", \"Noto Sans CJK SC\", \"Noto Sans Thai\", \"Leelawadee UI\", sans-serif"
    fontSize: "calc(min(3.15vh, 1.8vw) * var(--scale))"
    fontWeight: 500
    lineHeight: 1.3
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Display\", \"Segoe UI Variable Display\", \"Segoe UI\", \"Noto Sans\", \"Helvetica Neue\", Arial, \"PingFang SC\", \"PingFang TC\", \"Hiragino Sans\", \"Microsoft YaHei\", \"Microsoft JhengHei\", \"Malgun Gothic\", \"Apple SD Gothic Neo\", \"Noto Sans CJK SC\", \"Noto Sans Thai\", \"Leelawadee UI\", sans-serif"
    fontSize: "calc(var(--size) * 0.44)"
    fontWeight: 400
    lineHeight: 1.38
  title:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Display\", \"Segoe UI Variable Display\", \"Segoe UI\", \"Noto Sans\", \"Helvetica Neue\", Arial, \"PingFang SC\", \"PingFang TC\", \"Hiragino Sans\", \"Microsoft YaHei\", \"Microsoft JhengHei\", \"Malgun Gothic\", \"Apple SD Gothic Neo\", \"Noto Sans CJK SC\", \"Noto Sans Thai\", \"Leelawadee UI\", sans-serif"
    fontSize: "15px"
    fontWeight: 500
    lineHeight: 1.2
  label:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Display\", \"Segoe UI Variable Display\", \"Segoe UI\", \"Noto Sans\", \"Helvetica Neue\", Arial, \"PingFang SC\", \"PingFang TC\", \"Hiragino Sans\", \"Microsoft YaHei\", \"Microsoft JhengHei\", \"Malgun Gothic\", \"Apple SD Gothic Neo\", \"Noto Sans CJK SC\", \"Noto Sans Thai\", \"Leelawadee UI\", sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "0.02em"
    fontFeature: "\"tnum\""
rounded:
  segment: "8px"
  control: "10px"
  track: "11px"
  popover: "14px"
  full: "50%"
spacing:
  pad-x: "7vw"
  stage-pad-x: "calc(var(--pad-x) - 1.5vw * var(--oversize))"
  stage-pad-b: "calc(5vh - 1vh * var(--oversize))"
  anchor: "13vh"
  rule-y: "calc(44vh + 6vh * var(--scale))"
  bar-h: "76px"
  log-column-gap: "4.5vw"
  log-row-gap: "1.1em"
  popover-pad: "14px"
components:
  icon-button:
    backgroundColor: "transparent"
    textColor: "{colors.icon-grey}"
    rounded: "{rounded.control}"
    size: "44px"
  icon-button-hover:
    backgroundColor: "{colors.icon-hover-bg}"
    textColor: "{colors.caption-white}"
  icon-button-active:
    backgroundColor: "{colors.icon-press-bg}"
    textColor: "{colors.caption-white}"
  icon-button-primary:
    backgroundColor: "transparent"
    textColor: "{colors.caption-white}"
    rounded: "{rounded.control}"
    size: "44px"
  icon-button-small:
    backgroundColor: "transparent"
    textColor: "{colors.icon-grey}"
    rounded: "{rounded.control}"
    size: "36px"
  start-button:
    backgroundColor: "transparent"
    textColor: "{colors.caption-white}"
    rounded: "{rounded.full}"
    size: "112px"
  settings-popover:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.surface-text}"
    typography: "{typography.title}"
    rounded: "{rounded.popover}"
    padding: "14px"
    width: "360px"
  select:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.surface-text}"
    typography: "{typography.title}"
    rounded: "{rounded.control}"
    padding: "0 30px 0 12px"
    height: "42px"
  segmented-option:
    backgroundColor: "transparent"
    textColor: "#9a9a9a"
    typography: "{typography.label}"
    rounded: "{rounded.segment}"
    height: "36px"
  segmented-option-selected:
    backgroundColor: "#353535"
    textColor: "{colors.caption-white}"
---

# Design System: Live Translator

## Overview

**Creative North Star: "The Caption Is the Interface"**

The category standard, played straight: plain white live captions on a true-black screen, in the lineage of Apple Live Captions, Keynote, and Google Meet or Teams captions. The newest translated phrase matters most; directly below it, a bilingual log keeps the whole conversation readable in both languages. Everything else either steps back in brightness or disappears. Nothing on the main screen is decoration: no chrome panels, no colour coding on captions, no labels, no branding.

Density is deliberately low and sizes are set for distance, not for a laptop. Caption sizes follow the viewport, so at the default 160% a 1080p TV gets a current phrase of about 103px and log rows of about 54px. Positions are fixed. The current phrase always starts at the same height, the hairline and the log always sit at the same height, and every caption shares one left edge. Content changes, the layout does not. The operator's controls are a row of thin-stroke icons that fade away while listening, and the language settings live in one small popover.

The hierarchy runs on brightness, not colour or size tricks. White for the current translation, greys for its original and for the log (the newest log row brighter than the rows above it), and colour only where a signal needs it: a single status dot, and red or amber text for problems.

**Key Characteristics:**
- True black ground, white current caption, greys stepping down for everything older or secondary.
- One system sans stack covering Latin with stacked diacritics, CJK and Thai.
- Viewport-scaled captions with one operator multiplier (`--scale`, 0.6 to 1.8 in 0.1 steps, 1.6 by default).
- Fixed anchors: current phrase at 13vh, hairline and bilingual log at `--rule-y`, one left edge at 7vw (narrowing to 4vw at the two largest sizes).
- A two-column bilingual log: one column per language of the pair, original and translation side by side, one row per paragraph.
- Icon-only controls (44px hit area, 22px inline SVG, 1.75 stroke), auto-hidden after 2.5s of listening.
- One motion: a 240ms handoff, with the log gliding up as it fills. Reduced motion removes it entirely.

## Colors

A neutral greyscale on black, with three system signal colours confined to status.

### Primary
- **Caption White** (caption-white): The current translation, the primary start-translation icon, the start button glyph, every hovered or focused icon, and every focus ring. White means "now" or "you are on this".

### Neutral
- **Ground Black** (ground-black): The whole screen. True black so LED and OLED panels stay dark around the text.
- **Original Grey** (original-grey): The original-language line under the current translation. Clearly readable, clearly secondary.
- **Log Live** (log-live): The newest row of the bilingual log, the phrase that was on top a moment ago.
- **Log Old** (log-old): Every earlier log row. One step dimmer, so the eye finds the newest row first.
- **Hairline** (hairline): The single 1px rule between the current phrase and the log. Barely there on black. It belongs to the top section, so the log's fade never erases it.
- **Icon Grey** (icon-grey): Resting icon buttons and the select chevron. Muted until hover.
- **Status Grey** (status-grey): Status-line text and the listening waveform while speech is heard.
- **Ring Grey** (ring-grey): The start button's outline and the select's hover border.
- **Icon Hover / Press** (icon-hover-bg, icon-press-bg): The soft fills behind an icon button on hover and press, and the open state of the settings button.
- **Surface, Surface Raised, Surface Line, Surface Text**: The settings popover and its fields: a near-black panel, a slightly lifted field fill, a 1px line, and off-white text.

### Tertiary (signals)
- **Signal Green** (signal-ok): Status dot only. 45% opacity while listening, full while speech is heard.
- **Signal Amber** (signal-warn): Status dot while starting or reconnecting; usage meter fill past 90%.
- **Signal Red** (signal-err): Status dot on error or quota; usage meter fill at the limit.
- **Error / Warning Text** (err-text, warn-text): Lighter tints of red and amber for text on black: status messages, the blocking notice, the usage readout, the armed clear button.

### Light appearance
An operator-chosen alternative (sun/moon switch in Settings), for projectors, which cannot show true black, and bright rooms. Dark stays the default. It is the same system inverted, set as `:root[data-theme="light"]` token overrides; nothing else changes. Ground #fafafa, current translation #0a0a0a, original #575757, log-live #262626, log-old #6e6e6e (4.9:1), hairline #e3e3e3, icons #7a7a7a. The popover is white (#ffffff) with an #e2e2e2 line and a softer shadow (`0 24px 60px rgb(0 0 0 / 0.14), 0 2px 8px rgb(0 0 0 / 0.08)`); selected segments become white chips with a hairline shadow instead of a #353535 fill. Signals take their light-ground variants: green #1f9d47, amber #f08c00, red #e5352b, error text #c81e1e, warning text #a14a00. `public/theme.js` applies the saved choice before first paint, so a light screen never flashes black; switching cross-fades the whole screen once (220ms view transition, none under reduced motion).

### Named Rules
**The Brightness Is Hierarchy Rule.** Newer and more important is brighter. The current translation is pure white; its original, the newest log row and the older log rows step down through fixed greys. Never use hue, italics or boxes to separate caption tiers.

**The Signal-Only Colour Rule.** Green, amber and red appear only in the status dot, the usage meter, and error or warning text. Captions are never coloured, not by language, speaker or direction.

## Typography

**Display Font:** System sans (SF Pro Display / Segoe UI Variable / Noto Sans / Helvetica Neue)
**Body Font:** The same stack
**CJK / Thai:** PingFang, Hiragino Sans, Microsoft YaHei / JhengHei, Malgun Gothic, Apple SD Gothic Neo, Noto Sans CJK SC, Noto Sans Thai, Leelawadee UI

**Character:** The platform's own caption voice: neutral, wide-coverage, instantly legible. Weight and brightness carry the hierarchy; there is no second family.

### Hierarchy
- **Display** (600, `min(5.9vh, 3.35vw) × --scale`, line-height 1.24, -0.012em): The current translation. About 103px on a 1080p screen at the default 160%. Balanced wrapping, measure capped at 22× its size. The line-height leaves room for stacked Vietnamese diacritics.
- **Body** (400, 0.44× the current size, line-height 1.38): The original-language line under the current translation, with 0.34× the size as the gap above it. It shares the translation's measure, so their right edges agree.
- **Headline** (500, `min(3.15vh, 1.8vw) × --scale`, line-height 1.3): The bilingual log. About 54px on a 1080p screen at the default 160%. Each column fills its half of the stage; rows are never clamped and sit 1.1em apart. Phrases in one row are joined with a space (no space for Chinese and Japanese).
- **Title** (500, 15px, line-height 1.2): The status message and the settings popover's text.
- **Label** (600, 14px, 0.02em, tabular numerals): Direction options in the segmented control (language codes and arrows). The usage readout uses 13px tabular numerals.

### Named Rules
**The One Size Rule.** A phrase that fits keeps the one display size. Only a phrase too long for the top section shrinks, in 5% steps, never below 50% of the base or 22px. The log never moves to make room. The latest translation is never clipped.

**The Words Are Captions Rule.** Text on the main screen is only captions (the current translation with its original, and the bilingual log) and error or warning messages. Controls are icons. The log has no column headers: the language of each column is evident from the text itself.

## Layout

A single full-viewport stage with fixed anchors, not a flowing document.

- **Left edge:** every caption and the hairline start at 7vw (`--stage-pad-x`, equal to `--pad-x` up to 160%; at 170% and 180% it narrows to 5.5vw and 4vw on both sides so the giant sizes get more measure). The whole top bar sits on the right: the control row, then 18px later (the same gap as between control groups) the status, whose dot ends 7vw (`--pad-x`) from the right edge at every size, so the controls never move under the pointer while resizing.
- **Top section:** starts at 13vh (`--anchor`) and runs to the hairline, with 3vh breathing room at the bottom.
- **Hairline:** at `--rule-y` = `44vh + 6vh × --scale`, so a larger scale moves the rule down to give the bigger caption room.
- **Bilingual log:** fills the rest of the stage under the hairline, 3vh below it. Two equal columns 4.5vw apart: language A on the left, language B on the right (in the demo, the demo's own pair). Each row is a paragraph: the original sits in its own language's column and the translation beside it in the other. A row continues while the same language keeps speaking with less than 4s of silence and stays under ~280 characters; a language switch or a longer pause starts a new row. Oldest at the top, newest at the bottom. Once full, the log scrolls so the newest row stays at the bottom, and the top 7vh fade out under a mask. The audience never scrolls it; it keeps the last 40 rows.
- **Bottom margin:** 5vh; 4vh at 170% and 3vh at 180%.
- **Top bar:** 76px tall, everything right-aligned (controls, then status), overlaid on the stage and never pushing it.
- **Empty states:** a 112px start button, or a 56px waveform cue while listening, centred on the stage. The log is hidden until it has a row.
- **Responsive:** sizes use `min(vh, vw)` so a 1366px laptop and a 1080p TV keep the same proportions. Designed for 16:9 landscape.

## Elevation & Depth

Flat. The caption stage has no shadows, no panels and no layered surfaces; depth is expressed only by brightness. The one exception is the settings popover, which floats over captions and needs separation from black.

### Shadow Vocabulary
- **Popover float** (`box-shadow: 0 24px 60px rgb(0 0 0 / 0.65), 0 2px 8px rgb(0 0 0 / 0.5)`): The settings popover only, together with its 1px surface line.

### Named Rules
**The Flat Stage Rule.** Nothing on the caption stage is raised, boxed or backed. Only the operator's popover gets a surface and a shadow.

## Shapes

Soft, small radii on operator controls; no shapes at all on captions. Icon buttons and selects use 10px corners, the segmented track 11px with 8px options inside, the popover 14px. The start button and the status dot are full circles. Lines are 1px (hairline, popover and field borders, control group dividers at #262626) or 1.5px (start button ring), and 1.75px for the paused dot ring, matching the icon strokes.

## Components

### Buttons (icon)
Quiet until touched; the glyph is the whole button.
- **Shape:** 44px square hit area, gently rounded (10px). Glyph is inline SVG, 22px, stroke 1.75, round caps and joins, `currentColor`.
- **Rest:** transparent fill, icon grey.
- **Hover / Press:** glyph turns white over a soft #1a1a1a fill; press deepens to #242424. 140ms colour and fill transition.
- **Focus:** 2px white outline, 2px offset.
- **Disabled:** 30% opacity (A− and A+ at the scale limits).
- **Primary (start translation / pause):** always white. Idle, it shows a microphone in the same 22px, 1.75 line as the other icons; its tooltip says "Start live translation" and names the languages. While running it shows a filled 20px pause glyph. A bare play triangle is not used for this: it reads as "play media", not "listen and translate".
- **Small (swap, in the popover):** 36px hit area, 18px glyph.
- **Armed (clear, confirm step):** error text colour over a dark red fill (#2a1210), glyph switches to a check.
- **Grouping:** controls sit in groups 18px apart with 2px between buttons, separated by a 1px #262626 divider inset 12px top and bottom. Order: start translation/pause | A−, A+ | clear, full screen, languages.

### Start button
The empty-state invitation: a 112px circle with a 1.5px ring-grey outline and a white 46px microphone glyph, stroke 1.5. Hover turns the ring white over #0e0e0e; focus is a 2px white outline at 4px offset.

### Tooltip
One shared tooltip for every control (all icon buttons, the start button, the swap and direction controls, the demo row, the usage row and the status dot), never the browser's native `title`. Raised-surface fill (#1c1c1c), 1px surface line, 8px corners, 13px/500 text, a soft shadow. It opens after 400ms of mouse hover, instantly when moving from one control to the next, and at once on keyboard focus; Esc, leaving the control or the controls fading out closes it. It sits 8px under its control, centred and kept inside the window (above the control if there is no room below), in the top layer so it also clears the settings popover and full screen. Content: what the control will do, as a short verb phrase ("Start live translation", "Click again to clear"); an optional shortcut keycap at the right; an optional grey second line with the specifics ("Microphone → captions · English ⇄ Tiếng Việt", "Caption size 120%"). It follows state: start becomes "Pause translation", "Resume live translation" or "Stop demo". The controls do not auto-hide while the pointer rests on them.

### Status dot
A 14px circle, sized to sit with the 22px line icons, beside the status message at the bar's right edge, outside the message. Grey (#4d4d4d) when ready; amber while starting or reconnecting; green at 45% while listening and 100% while speech is heard; a hollow 1.75px grey ring when paused; red on error or quota. It stays visible when the controls auto-hide.

### Settings popover
A 360px near-black panel (`surface`), 1px surface line, 14px corners, 14px padding, the popover shadow. It hangs from the top bar with its right edge under the settings button's. Contents, top to bottom: a title row (the app name in 13px muted grey on the left; on the right an info link and the appearance switch, a compact two-icon segmented control, sun for light and moon for dark, 34×28px options in a 2px-padded track with 9px/7px corners, 16px glyphs, one tab stop with arrow keys inside, tooltips "Light" / "Dark" with the screen each suits); language A select, swap icon, language B select; a three-way segmented direction control (auto-detect waveform icon, A → B, B → A); a usage row (clock icon, 4px meter, tabular readout); and a flush footer row under an edge-to-edge hairline, the 30-second demo (small play glyph, "Start 30-second demo", tabular 0:30 at the right; while playing it reads "Stop demo" with a square glyph and counts down). While the demo plays, the status message reads "Demo · 0:24" so sample captions are never mistaken for a real transcript.

### Inputs / Fields
- **Select:** 42px tall, raised surface fill, 1px surface line, 10px corners, 14px grey chevron at the right. Hover brightens the border to ring grey; focus is a 2px white outline at 1px offset.
- **Segmented control:** a raised-surface track with 3px padding and 2px gaps; options are 36px tall, grey text, white on hover; the selected option fills #353535 with white text.
- **Usage meter:** 4px track (#262626), grey fill, turning amber at the warning level and red at the limit.

### Captions (signature)
- **Current translation:** display style, white, rising into place on each new phrase.
- **Original:** body style, original grey, directly under the translation.
- **Bilingual log:** headline-style rows under the hairline, two columns, original and translation side by side, newest row in log-live, older rows in log-old.
- **Notice:** a blocking problem (for example missing keys) is written where the captions would be, at 0.44× display size, weight 500, in error text colour, max 30em.

### Motion
One handoff, 240ms, `cubic-bezier(0.16, 1, 0.3, 1)`. The new phrase fades in rising 0.22em; its original follows 40ms later; the phrase that just left fades into the bottom of the log over 320ms, and the log glides up (smooth scroll) when it is full. State changes use 140ms (controls), 200ms (dot, cue) and 260ms (controls auto-hide) ease-out fades. `prefers-reduced-motion` removes all animation and transition.

## Do's and Don'ts

### Do:
- **Do** keep the ground true black (#000000) and the current translation pure white in the default dark appearance; in light, near-white (#fafafa) and near-black (#0a0a0a), with every grey restated so the hierarchy holds.
- **Do** separate caption tiers by brightness only: white, then original grey, then log-live, then log-old (inverted in light: newest darkest).
- **Do** start every caption at the stage's left edge (7vw, or less only at 170% and 180%) and keep the current phrase at 13vh and the hairline at `--rule-y`, whatever the content.
- **Do** keep each phrase in its own language's column of the log, with its translation on the same row.
- **Do** size captions from the viewport (`min(vh, vw)`) times `--scale`; let the operator adjust `--scale` from 0.6 to 1.8, starting at 1.6.
- **Do** draw controls as 44px icon buttons with 22px inline SVG at 1.75 stroke, muted grey until hover, with a 2px white focus outline.
- **Do** add any new colour as a token in both `:root` and `:root[data-theme="light"]`; never hard-code a grey in a rule.
- **Do** keep colour to the status dot, the usage meter, and red or amber error and warning text.
- **Do** keep motion to the single 240ms handoff, and honour `prefers-reduced-motion` by removing it.

### Don't:
- **Don't** put text on the main screen other than captions and error or warning messages: no labels, no button text, no language or direction codes beside phrases.
- **Don't** label the log columns or add language codes; the text shows its language.
- **Don't** colour captions by language, speaker or direction.
- **Don't** move the anchors to fit content; the log scrolls and the current phrase shrinks instead.
- **Don't** box, back or shadow captions. Only the settings popover gets a surface and a shadow.
- **Don't** add branding, logos or decoration to the screen.
