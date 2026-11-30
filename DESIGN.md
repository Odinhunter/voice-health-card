---
name: Voice Health Card
description: A calm, clean health app played straight, for older hands, seven scripts and cheap phones.
colors:
  clinic-teal: "#0e7c86"
  clinic-teal-deep: "#0a5f67"
  clinic-teal-mist: "#e3f3f4"
  on-teal: "#ffffff"
  check-amber: "#b45309"
  check-amber-ink: "#78350f"
  check-amber-wash: "#fef3c7"
  error-red: "#b91c1c"
  error-red-wash: "#fee2e2"
  paper-white: "#ffffff"
  cool-surface: "#f1f5f9"
  cool-surface-2: "#e2e8f0"
  hairline: "#e2e8f0"
  hairline-strong: "#cbd5e1"
  slate-ink: "#0f172a"
  slate-ink-2: "#475569"
  slate-ink-3: "#5a6578"
  night-stage: "#0b2a30"
  night-stage-2: "#123b42"
  stage-ink: "#e3f3f4"
  stage-ink-2: "#a7c9cc"
  tone-teal: "#0e7c86"
  tone-teal-soft: "#e3f3f4"
  tone-blue: "#1d4ed8"
  tone-blue-soft: "#e0e9fd"
  tone-rose: "#be185d"
  tone-rose-soft: "#fce7f1"
  tone-leaf: "#4d7c0f"
  tone-leaf-soft: "#ecf5dd"
typography:
  display:
    fontFamily: "Noto Sans, Noto Sans Devanagari, Noto Sans Bengali, Noto Sans Tamil, Noto Sans Telugu, Noto Sans Oriya, system-ui, sans-serif"
    fontSize: "clamp(2.25rem, 1.4rem + 3.6vw, 4rem)"
    fontWeight: 700
    lineHeight: 1.2
  headline:
    fontFamily: "Noto Sans, system-ui, sans-serif"
    fontSize: "36px"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.01em"
  title-large:
    fontFamily: "Noto Sans, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Noto Sans, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 700
    lineHeight: 1.25
  body:
    fontFamily: "Noto Sans, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.45
  body-strong:
    fontFamily: "Noto Sans, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: 1.45
  label:
    fontFamily: "Noto Sans, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.45
  caption:
    fontFamily: "Noto Sans, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.2
rounded:
  sm: "10px"
  md: "16px"
  lg: "24px"
  pill: "999px"
spacing:
  s-1: "4px"
  s-2: "8px"
  s-3: "12px"
  s-4: "16px"
  s-5: "20px"
  s-6: "24px"
  s-7: "32px"
  s-8: "40px"
  s-9: "56px"
  s-10: "80px"
  gutter: "20px"
  screen-top: "16px"
  block-gap: "24px"
  group-gap: "12px"
  section-gap: "32px"
  box-pad: "16px"
components:
  button-primary:
    backgroundColor: "{colors.clinic-teal}"
    textColor: "{colors.on-teal}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.md}"
    padding: "8px 20px"
    height: "56px"
    width: "100%"
  button-primary-pressed:
    backgroundColor: "{colors.clinic-teal-deep}"
  button-primary-disabled:
    backgroundColor: "{colors.cool-surface-2}"
    textColor: "{colors.slate-ink-3}"
  button-secondary:
    backgroundColor: "{colors.paper-white}"
    textColor: "{colors.slate-ink}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.md}"
    height: "56px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.clinic-teal-deep}"
    rounded: "{rounded.md}"
    height: "56px"
  button-danger:
    backgroundColor: "{colors.paper-white}"
    textColor: "{colors.error-red}"
    rounded: "{rounded.md}"
    height: "56px"
  button-take:
    backgroundColor: "{colors.paper-white}"
    textColor: "{colors.clinic-teal-deep}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "48px"
  mic-button:
    backgroundColor: "{colors.clinic-teal}"
    textColor: "{colors.on-teal}"
    typography: "{typography.title-large}"
    rounded: "{rounded.pill}"
    size: "176px"
  chip-choice:
    backgroundColor: "{colors.paper-white}"
    textColor: "{colors.slate-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "48px"
  chip-choice-selected:
    backgroundColor: "{colors.clinic-teal-mist}"
    textColor: "{colors.clinic-teal-deep}"
  chip-info:
    backgroundColor: "{colors.cool-surface}"
    textColor: "{colors.slate-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "2px 12px"
    height: "32px"
  tag-please-check:
    backgroundColor: "{colors.check-amber-wash}"
    textColor: "{colors.check-amber-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "2px 12px"
    height: "32px"
  input:
    backgroundColor: "{colors.paper-white}"
    textColor: "{colors.slate-ink}"
    typography: "{typography.title}"
    rounded: "{rounded.sm}"
    padding: "0 16px"
    height: "56px"
  card:
    backgroundColor: "{colors.paper-white}"
    rounded: "{rounded.lg}"
    padding: "16px 20px"
  card-tinted:
    backgroundColor: "{colors.cool-surface}"
    rounded: "{rounded.lg}"
    padding: "16px"
  dose-card:
    backgroundColor: "{colors.clinic-teal-mist}"
    rounded: "{rounded.lg}"
    padding: "20px"
  list-row:
    backgroundColor: "{colors.paper-white}"
    padding: "12px 16px"
    height: "72px"
  tab-bar-item:
    textColor: "{colors.slate-ink-3}"
    typography: "{typography.caption}"
    height: "60px"
  tab-bar-item-active:
    textColor: "{colors.clinic-teal}"
  avatar:
    rounded: "{rounded.pill}"
    typography: "{typography.title}"
    size: "48px"
  button-hear:
    backgroundColor: "{colors.clinic-teal-mist}"
    textColor: "{colors.clinic-teal-deep}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "48px"
  doubt-block:
    backgroundColor: "{colors.check-amber-wash}"
    textColor: "{colors.check-amber-ink}"
    rounded: "{rounded.sm}"
    padding: "12px"
  undo-bar:
    backgroundColor: "{colors.slate-ink}"
    textColor: "{colors.paper-white}"
    rounded: "{rounded.md}"
    padding: "8px 8px 8px 16px"
  stage-done-button:
    backgroundColor: "{colors.stage-ink}"
    textColor: "{colors.night-stage}"
    rounded: "{rounded.md}"
    height: "56px"
---

# Design System: Voice Health Card

<!-- impeccable:design-map -->
Name: Voice Health Card
Colors: primary: clinic-teal #0e7c86; neutral: paper-white #ffffff; semantic: check-amber #b45309; stage: night-stage #0b2a30; tone: tone-teal #0e7c86; primary: clinic-teal-deep #0a5f67 (+23 more in the sidecar)
Fonts: Noto Sans (display, headline, title-large, title, body, body-strong, label, caption)
Spacing: s-1 4px, s-2 8px, s-3 12px, s-4 16px, s-5 20px, s-6 24px, s-7 32px, s-8 40px, s-9 56px, s-10 80px
Layout: gutter 20px, screen-top 16px, block-gap 24px, group-gap 12px, section-gap 32px, row-min 72px (row 12/16px), box-pad 16px, line-w 1px, control-w 1.5px; touch 56px, touch-sm 48px
Motion: ease-out cubic-bezier(0.22,1,0.36,1), ease-arrive cubic-bezier(0.16,1,0.3,1); feedback 120ms, state 200ms, screen in 240ms / out 160ms, focal 440ms
Radius: sm 10px, md 16px, lg 24px, pill 999px
North Star: "The Quiet Clinic Card"
Rules:
- The One Voice Rule. Teal is the only brand colour.
- The Doubt Is Amber Rule. Amber appears only where the app is unsure or the patient (not a doctor) said it.
- The Tones Are Faces Rule. Family tones live on avatars only.
- The Time Of Day Rule. Each part of the day has one gentle colour, so a glance tells morning from night: a gold sun for morning, a sun on pale sky for afternoon, a violet sunset for evening, an indigo moon for night (`--time-*` in `src/styles/tokens.css`).
- The One Language Per Screen Rule. Every screen is in exactly one language, with no caption in a second language. Home, Settings and onboarding use the language chosen at set-up; screens the doctor holds (listening, sample, photo, processing, retry, problem) and the Doctor card are English; from the read-back on (read-back, a saved visit, their visits and medicines) the person's language, title bar and tab bar included. Medicine names stay in English everywhere. Whatever language the doctor speaks, the plan is translated into the person's language (and kept in English for someone set to English). Controls also carry their English name for screen readers and test tools, never shown.
- The Room For Scripts Rule. Indic-language text gets line-height 1.6; headings balance, paragraphs wrap pretty.
- The Doctor Card Is English Rule. The Doctor card is always English.
- The One Selected Style Rule. Selected is always a teal border on teal mist with teal-deep text; solid teal is kept for the primary action.
- The Body Owns The Rhythm Rule. Each screen body is a flex column with --block-gap (24px) between blocks; .section groups a heading with its content at --group-gap (12px); no block sets its own outer margin.
- (+2 more)
Elevation:
- Soft lift (primary buttons only): 0 1px 2px rgb(15 23 42 / 0.06), 0 4px 12px rgb(15 23 42 / 0.06)
- Raised (listening core): 0 2px 6px rgb(15 23 42 / 0.06), 0 12px 32px rgb(15 23 42 / 0.12)
- Teal glow: 0 6px 16px rgb(14 124 134 / 0.28), 0 18px 40px rgb(14 124 134 / 0.18)
Don't:
- Don't add decorative regional theming (patterns, motifs, saffron-and-green palettes) or cold hospital blue.
- Don't use amber for anything but "please check" and patient-reported content, or red for anything but errors and destructive actions.
- Don't introduce a second font family, a second accent colour, or green for success.
- Don't put shadows on tinted cards, or use the teal glow anywhere but the Speak button.
- Don't use the dark stage outside recording.
- Don't fill a selected choice with solid teal, or a playing Hear button; only the primary action is solid teal.
- Ink 3 (#5a6578) passes AA on both white and the cool surface (5.2:1 or better).
Map: src/styles/tokens.css
Full: .impeccable/design-full.md (read a section when you need its detail)
