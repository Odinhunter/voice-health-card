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

## Overview

**Creative North Star: "The Quiet Clinic Card"**

A clean phone health app, played straight, in the company of Apple Health and Medisafe. White ground, slate ink, one teal, and nothing that performs. Every screen answers three questions at a glance: whose card is open, what to take next, and where to press to speak. The system is built for older eyes and hands first: body text is 18px (the root is set to 18px so 1rem is 18px), every control is at least 48px and buttons 56px, and one font family, Noto Sans, carries all seven scripts at the same weight and voice.

Density is low and deliberate: one large title, a few soft cards, one primary action. Colour is spent on meaning, not mood: teal means "act here" or "this one is selected", amber means "please check", red means "something went wrong". The single dramatic moment is the listening screen, where the app drops to a calm dark teal stage and concentric rings breathe with the live voice level. The user chose this category-standard world over decorative regional theming and over cold hospital blue.

**Key Characteristics:**
- White ground, slate ink, one teal brand colour; amber only for doubt, red only for errors.
- Noto Sans in every script, 18px body, bold 700 titles with slight negative tracking.
- Soft rounded cards (24px) and buttons (16px), pills for choices and tags.
- Flat by default; cards are hairline-bordered with no shadow, and one soft two-layer shadow lifts only the primary button.
- 2px rounded line icons, initial-circle avatars with one fixed tone per person.
- A bottom tab bar of four; a dark stage only while the app listens.
- Every control presses in (scale 0.94 to 0.98, 120ms ease-out); screens push, pop and fade, and reduced motion keeps cross-fades only.

## Colors

A cool slate-and-white clinical palette with a single deep teal voice, plus amber and red reserved for meaning.

### Primary
- **Clinic Teal** (`clinic-teal`): primary buttons, the Speak button, the border of anything selected, active tabs, the selected person's ring, progress fills, solid "doctor said" dots, med and status icons. White text on it passes AA (4.95:1).
- **Clinic Teal Deep** (`clinic-teal-deep`): pressed and hovered primary, ghost and link text, labels on teal mist (6.5:1), the "saved / done" colour (done and saved deliberately use teal, not green).
- **Clinic Teal Mist** (`clinic-teal-mist`): the fill of anything selected, the Hear button, icon wells, the Speak halo, text selection.

### Semantic
- **Check Amber** (`check-amber`) with **Check Amber Ink** on **Check Amber Wash**: only for "please check": unclear names, missing doses or timings, and the patient-reported block on the Doctor card. Ink on wash reads 8.2:1.
- **Error Red** on **Error Red Wash**: only for errors and destructive actions (danger buttons, error notices).

### Neutral
- **Paper White** (`paper-white`): the ground of every light screen and card.
- **Cool Surface** (`cool-surface`): tinted cards (next dose, quotes, notes), pressed backgrounds, taken dose rows, info chips.
- **Cool Surface 2** (`cool-surface-2`): disabled buttons, empty progress tracks, onboarding step dots.
- **Hairline / Hairline Strong**: 1px dividers and card borders; 1.5px strokes on secondary buttons, chips and inputs.
- **Slate Ink / Ink 2 / Ink 3**: headings and body; secondary text and section labels; meta, captions, inactive tabs (Ink 3 is 4.76:1 on white, keep it off tinted surfaces for text).

### Listening stage
- **Night Stage / Night Stage 2** with **Stage Ink / Stage Ink 2**: the calm dark teal world shown only while recording. Stage 2 fills the "for" pill and timer track.

### Family tones
- **Teal, Blue, Rose, Leaf** (each with a soft wash): one fixed colour per family member, assigned by index, used only on their avatar (strong initial on soft wash).

### Named Rules
**The One Voice Rule.** Teal is the only brand colour. Any new action, selection or progress state uses teal or teal deep; no second accent.

**The One Selected Style Rule.** Anything selected (language chips and tiles, relation and sex chips, segments) is a teal border on teal mist with teal-deep text. Solid teal is kept for the primary action, so a selection never looks like a button to press.

**The Doubt Is Amber Rule.** Amber appears only where the app is unsure or the patient (not a doctor) said it. Never use it for decoration, warnings of other kinds, or emphasis.

**The Tones Are Faces Rule.** Family tones live on avatars only. They never colour buttons, cards or text outside the avatar.

**The Time Of Day Rule.** Each part of the day has one gentle colour, so a glance tells morning from night: a gold sun for morning, a sun on pale sky for afternoon, a violet sunset for evening, an indigo moon for night (`--time-*` in `src/styles/tokens.css`; morning ink is `#6f5c00`, a yellow-gold kept clear of the amber please-check). It appears only on the time icon (`TimeTile`, and the icon inside a time chip), on the heading of that part of the day's group in Medicines, and as the tint and border of the next-dose card. Buttons stay teal. The palette has no orange or red, so it is never mistaken for "please check" (amber) or an error (red), and the time's name always sits beside its colour.

## Typography

**Font:** Noto Sans, with Noto Sans Devanagari, Bengali, Tamil, Telugu and Oriya behind it (self-hosted, weights 400, 600, 700), falling back to system-ui.

**Character:** One humanist sans for everything, so Hindi and English on the same screen share a voice. Hierarchy comes from size and weight, never from a second family.

### Hierarchy
- **Display** (700, `clamp(2.25rem, 1.4rem + 3.6vw, 4rem)`, 1.2): shared token for the marketing page only; the phone app does not use it.
- **Headline** (700, 36px, 1.1, -0.01em to -0.02em): the dose name on the Medicines card, the welcome hero, the recording timer (tabular figures).
- **Title Large** (700, 28px, 1.2, -0.01em): large tab titles at the top left, the greeting, the Speak label, the Doctor card name, onboarding step titles, the saved moment's "Saved for X".
- **Title** (700, 22px, 1.25): medicine names, gists, native-language big labels, inputs (22px text), centred status titles.
- **Body** (400, 18px, 1.45): all running text; muted copy in Ink 2, kept to 26 to 30ch when centred.
- **Label** (600, 16px): section labels, chips, tags, secondary meta.
- **Caption** (500 to 600, 14px): tab labels, the small English line under a native label (72% opacity), foot notes.

### Named Rules
**The One Language Per Screen Rule.** Every screen is in exactly one language, with no caption in a second language. Home, Settings and onboarding use the language chosen at set-up; screens the doctor holds (listening, sample, photo, processing, retry, problem) and the Doctor card are English; from the read-back on (read-back, a saved visit, their visits and medicines) the person's language, title bar and tab bar included. Medicine names stay in English everywhere. Whatever language the doctor speaks, the plan is translated into the person's language (and kept in English for someone set to English). Controls also carry their English name for screen readers and test tools, never shown.

**The Room For Scripts Rule.** Indic-language text gets line-height 1.6; headings balance, paragraphs wrap pretty. Inputs never drop below 16px.

**The Doctor Card Is English Rule.** The Doctor card is always English. Its section headings are the one place small uppercase tracked text (14px, 700, 0.04em) appears; do not carry that style to other surfaces.

## Layout

A single phone column. The shell is a vertical flex: a header, the current screen as a scrolling body, an optional footer pinned above the home indicator, and the tab bar. Layout tokens live in `src/styles/tokens.css`: `--gutter` 20px sides, `--screen-top` 16px above the first block, `--section-gap` 32px between major parts, `--box-pad` 16px inside boxes, rows `--row-min` 72px with `--row-py`/`--row-px` 12/16px padding, `--line-w` 1px for containers and dividers, `--control-w` 1.5px for control outlines. Spacing follows a 4px step (`s-1` to `s-10`).

**The Body Owns The Rhythm Rule.** Each screen body (`.body` in `src/components/app/app.module.css`) is a flex column with `--block-gap` (24px) between its blocks; `.section` keeps a heading and what it heads `--group-gap` (12px) apart. No block sets its own outer margin.

Tab screens open with a large left-aligned title; pushed screens use a centred 56px-tall bar with a 56px back button on each side's grid column. The title bar carries the PersonChip: whose card is open, as a small avatar and first name; tapped, it unfolds the family row just below (no pop-up), and with one person it is a plain label. The family row scrolls horizontally, bleeding to the screen edge with snap. Safe-area insets are respected top and bottom. On a pointer device hover styles appear only under `(hover: hover) and (pointer: fine)`.

**The Thumb Floor Rule.** Buttons are 56px tall (`--touch`) and full width; pills, icon buttons and every other tap are at least 48px (`--touch-sm`); list rows at least 72px.

## Elevation & Depth

Mostly flat, with tonal layering (white on cool surface) doing most of the work. One soft, two-layer slate shadow lifts the primary button, the one thing that must read as pressable; cards and the plan card are flat with a hairline. The Speak button alone carries a teal-tinted glow. The dark stage is depth by inversion, not by shadow.

### Shadow Vocabulary
- **Soft lift** (`0 1px 2px rgb(15 23 42 / 0.06), 0 4px 12px rgb(15 23 42 / 0.06)`): primary buttons only.
- **Raised** (`0 2px 6px rgb(15 23 42 / 0.06), 0 12px 32px rgb(15 23 42 / 0.12)`): the listening stage's core circle.
- **Teal glow** (`0 6px 16px rgb(14 124 134 / 0.28), 0 18px 40px rgb(14 124 134 / 0.18)`): the Speak button only.

**The Flat-By-Default Rule.** Tinted cards (cool surface, teal mist, amber wash) carry no shadow. Nor do cards: a shadow means "this is the action".

## Shapes

Gently rounded throughout. Inputs, notes and small icon wells use 10px; buttons, language tiles and photo frames 16px; cards, dose cards, the camera target and the Doctor card header 24px. Choices, chips, tags, the take button and progress tracks are full pills; avatars, icon buttons, status icons and the Speak button are circles. Borders are 1px hairlines on cards and dividers and 1.5px strokes on outlined controls; dashed strokes (teal or hairline-strong) mean "add something here". Icons are 24px line drawings, 2px stroke, round caps and joins.

## Components

### Buttons
Big, calm, full-width and certain.
- **Shape:** 16px corners, 56px tall everywhere (onboarding shares the same buttons), 18px bold label.
- **Primary:** teal with white text and the soft lift; pressed or hovered turns teal deep and scales to 0.98.
- **Secondary:** white with a 1.5px hairline-strong border and ink text; hover border turns teal; pressed fills cool surface.
- **Ghost / Link:** teal-deep text, no fill; link buttons are underlined.
- **Danger:** white with a red-wash border and red text.
- **Disabled primary:** cool surface 2 with Ink 3 text, no shadow.
- **Take:** a 48px white pill with a 1.5px teal border and teal-deep text, beside each dose row.
- **Hear:** a 48px teal-mist pill with an icon and teal-deep words. While playing it keeps the soft fill and a teal ring grows out of it; only the primary is solid teal.
- **Remove medicine:** a 48px round x on the medicine's name row on the read-back, Ink 2, cool surface when pressed.
- **Undo bar:** after a removal, a slate-ink bar (16px corners) saying what happened, with a 48px teal-mist-text Undo.

### Speak button (signature)
A 176px teal circle with the mic icon, a 28px "Speak" and the native caption, sitting in a teal-mist halo that breathes (3.2s). Pressing scales to 0.95 and deepens. Below it, "Hand the phone to the doctor" in bold ink and "For [name]" in Ink 2.

### Listening stage (signature)
The screen cross-fades to the night stage. A pill states whose visit it is. Three concentric teal rings (150, 190, 236px) scale and brighten with the live voice level around a 112px stage-ink core; in sample mode they breathe on a stagger. The Speak circle on Home is the same element as the listening core: it flies and resizes into it (`orb-morph`, 440ms ease-arrive). A 36px tabular timer, a 6px progress track and a 56px stage-ink "Done" button finish the screen. Under reduced motion the rings only brighten.

### Chips and tags
- **Choice chips** (language, relation, sex): 48px pills, white with a 1.5px hairline-strong border; selected is the one selected style (teal border, teal-mist fill, teal-deep text).
- **Info chips** (timing, food): 32px pills on cool surface.
- **Please-check tag:** a 32px amber-wash pill with amber ink and a 1.5px amber border.
- **Doubt block:** one amber-wash block (10px corners, 12px padding, 16px amber ink) per medicine on the read-back, saying everything uncertain about it once: heard-as, which one, looks like another, with 48px teal-outlined pick pills.
- **Segmented control:** cool-surface track; the selected segment takes the one selected style.

### Cards / Containers
- **Plan card:** white, 1px hairline, 24px corners, no shadow, rows divided by hairlines. Removing a medicine fades its row out while the others slide to close the gap (`row-out`, `row-shift`); Undo fades it back (`row-in`).
- **Next-dose card:** cool surface, 24px corners, a white 52px icon tile with soft lift, teal-deep time label over a 22px medicine name.
- **Dose card:** teal mist, 20px padding, a 36px dose name and two side-by-side actions.
- **Grouped list:** 1px hairline, 24px corners, rows of at least 72px separated by hairlines; taken rows fall back to cool surface with a teal check that pops in and draws itself.
- **Saved moment:** after Yes, a centred 88px teal-deep check that draws its circle then its tick, "Saved for X" at 28px, and the way to hear it again; it rises in (380ms ease-arrive).

### Inputs / Fields
56px tall, 1.5px hairline-strong border, 10px corners, 22px text, 16px label above in Ink 2. Focus turns the border teal and adds a 4px teal-mist ring.

### Navigation
- **Tab bar:** four equal tabs (Home, Medicines, Visits, Doctor card), 60px items, 24px icons over 14px semibold labels; inactive Ink 3, active teal with the icon lifted 1px and scaled 1.06. A hairline on top, near-opaque white ground.
- **Screen motion** (`src/app/globals.css`, view transitions clipped to the phone screen): push fades the new screen in from 28px right (240ms) as the old drifts 12px left and fades (160ms); pop mirrors it (in 220ms, out 160ms). Tabs and the stage fade (out 160ms, in 220ms). Switching person cross-fades the card in place. Exits are quicker than entrances. Under reduced motion nothing moves; screens only cross-fade.

### Avatars and the family row
Initial circles (32, 48, 64px) in the person's fixed tone. On Home they sit in a contact-style row of 70px rings with names below; the selected person gets a 3px teal inset ring and teal-deep name; "Add" is a dashed hairline circle. Elsewhere the row shrinks to 48px pills with a small avatar; selected is teal border on teal mist.

### Onboarding
Three screens, Hello, You, Family, with a back button, step count and dots on all but Hello. **Hello** welcomes and offers language tiles (60px, 16px corners, native name; selected in the one selected style); tapping a tile plays a greeting in that language while a small three-bar teal sound wave pulses on it. **You** asks for the person's own details. **Family** shows the family as a growing row of 64px avatars with names (each arrives with a small rise, a 48px remove on its corner), a dashed 64px Add tile, and an inline add form in a hairline card that slides open below; no pop-up.

### Doctor card
Always English. A slate-ink header block (24px corners, white name at 28px, an outlined white Edit pill), then white bordered sections with small uppercase headings. Solid teal dot means the doctor said it; hollow Ink 3 ring means someone else did. The patient-reported block is the only tinted section, in amber wash.

## Do's and Don'ts

### Do:
- **Do** use teal for the one primary action on a screen and for selection; teal deep for its pressed state and for teal text on light grounds.
- **Do** keep body text at 18px and controls at 48px or more (56px for buttons).
- **Do** keep each screen in one language; only medicine names stay in English.
- **Do** give every control press feedback (scale 0.94 to 0.98, `--dur-feedback` 120ms, `--ease-out`); use `--dur-state` 200ms for state changes, `--dur-screen-in`/`-out` 240/160ms for screens, `--dur-focal` 440ms with `--ease-arrive` for the one focal moment; under reduced motion keep cross-fades only.
- **Do** let `.body` and `.section` space a screen; never add outer margins to blocks.
- **Do** draw icons as 24px, 2px-stroke rounded line SVGs, and mark taken or saved with a drawn teal check.
- **Do** build only from the tokens in `src/styles/tokens.css`.

### Don't:
- **Don't** add decorative regional theming (patterns, motifs, saffron-and-green palettes) or cold hospital blue.
- **Don't** use amber for anything but "please check" and patient-reported content, or red for anything but errors and destructive actions.
- **Don't** introduce a second font family, a second accent colour, or green for success.
- **Don't** put shadows on tinted cards, or use the teal glow anywhere but the Speak button.
- **Don't** use the dark stage outside recording.
- **Don't** fill a selected choice, or a playing Hear button, with solid teal; only the primary action is solid teal.
- Ink 3 (#5a6578) passes AA on both white and the cool surface (5.2:1 or better).
