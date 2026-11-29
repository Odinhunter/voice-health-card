---
version: 1
slug: "src-components-app-voiceapp-tsx"
primary_target: "src/components/app/VoiceApp.tsx"
related_targets: ["src/app/(phone)/start/page.tsx"]
---

# App surface: onboarding and the voice app (/start, /app)

Mode: operate. Audience: the phone holder (patient or family carer), often older, often reading little, on cheap Android phones; the doctor for 20 seconds; a later doctor reading the card. Task: record the doctor's plan for one family member, confirm it by voice, take medicines on time, show the next doctor. Constraints: strict CSP (no inline styles in server HTML, no runtime-injected style tags), body text 18px or more, touch targets 48px or more (primary buttons 56px), eight languages, reduced motion respected.

## Direction contract

THESIS: "Whose card, what now." Every screen answers two questions at a glance: whose card is open (a person chip in the title bar on Medicines, Visits and the Doctor card; the big avatar row on Home; a plain "For X" label once a visit has started) and the one thing to do now (one primary action). Nothing is said twice on a screen; hints that restate a title are removed; patients never see developer words (sample mode is a small "Demo" tag).

OWN-WORLD: White ground, slate ink #0F172A, teal #0E7C86 as the one brand colour (primary buttons, selection, mic), cool grey surfaces #F1F5F9, amber #B45309 on #FEF3C7 only for "please check", red only for errors and destructive actions, time-of-day colours only on time icons, group headings and the due-now tint. One rhythm (content stacks on --block-gap 24 / --group-gap 12 / --section-gap 32 from a fixed --screen-top), one component vocabulary (Button 56, Pill 48, IconButton 48, SectionHeading in sentence case, Tag, one container, one list row), one selected style (teal border on teal mist). Noto Sans across every script, 2px line icons, initial-circle avatars with one fixed tone per person, a bottom tab bar.

LANGUAGE: one language per screen, following the reader. Set-up language for Home, Settings and onboarding; English on the screens the doctor holds (listening, photo, processing, retry) and on the Doctor card; the person's language from the read-back onwards. Medicine names always English.

STORY: Onboarding speaks first: the opening screen is welcome and language together, and each language tile plays a greeting in that language and switches the screen into it. Then your name, then the family as a growing avatar row. In the app, the holder picks who the visit is for, presses Speak (the orb flies into the dark listening stage), the doctor speaks and photographs the prescription, the patient hears the plan in their language and says yes, a short saved moment offers "Hear it again", Medicines shows today's doses by time of day, and the Doctor card shows everything in English.

FIRST VIEWPORT: Greeting with a small Demo tag in sample mode, the family avatar row ("Who is this visit for?"), the next dose as one compact time-tinted row with a Taken pill, the 180px teal Speak orb with "Hand the phone to the doctor" fully above the fold, and the tab bar: Home, Medicines, Visits, Doctor card.

FORM: the category standard (canon); quality bar Apple Health, Medisafe, Google Fit. Signature interaction, the hand-over: the Speak orb is a shared element that flies to the listening ring core while the stage darkens, then the rings bloom with the live voice level. Motion grammar: one easing family (arrive cubic-bezier(0.16,1,0.3,1)); feedback 120 ms, state 200 ms, screen 240 ms in / 160 ms out as a fade with a small shift, focal 440 ms; nothing over 450 ms. State motion only where it explains: a drawn tick for a dose taken now (never replayed), the next dose fading in, read-back rows collapsing with Undo, a cross-fade when switching person, notices sliding in flow and staying until dismissed, pending states on save and mic. Reduced motion keeps opacity fades and state changes, drops movement.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the motion review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Unresolved
- Landing page (/) is a separate Persuade surface built with the taste skill; it reuses these tokens and some app components (src/components/landing/Previews.tsx), so system changes must be checked there too.
