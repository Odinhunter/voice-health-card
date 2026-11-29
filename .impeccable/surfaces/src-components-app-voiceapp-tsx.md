---
version: 1
slug: "src-components-app-voiceapp-tsx"
primary_target: "src/components/app/VoiceApp.tsx"
related_targets: ["src/app/(phone)/start/page.tsx"]
---

# App surface: onboarding and the voice app (/start, /app)

Mode: operate. Audience: the phone holder (patient or family carer), often older, often reading little, on cheap Android phones; the doctor for 20 seconds; a later doctor reading the card. Task: record the doctor's plan for one family member, confirm it by voice, take medicines on time, show the next doctor. Constraints: strict CSP (no inline styles in server HTML), body text 18px or more, touch targets 56px or more, seven languages, reduced motion respected.

## Direction contract

THESIS: A calm, trustworthy health app played straight: in one glance the holder sees whose card is open, the next dose, and the big Speak button. It refuses decorative "Indian" theming and refuses cold hospital blue.

OWN-WORLD: White ground, slate ink #0F172A, teal #0E7C86 as the one brand colour (primary buttons, selection, mic), cool grey surfaces #F1F5F9, amber #B45309 on #FEF3C7 only for "please check", red only for errors. Rounded 16px cards with one soft shadow, 2px line icons, initial-circle avatars with one fixed tone per person, a bottom tab bar, Noto Sans across every script.

STORY: The holder picks who the visit is for, hands the phone over, the doctor speaks, the patient hears it back in their own language and says yes; at home the Medicines tab says what to take now; at the next visit the Doctor card tab shows everything in English.

FIRST VIEWPORT: Top: greeting and the family avatar row (selected person ringed in teal, plus Add). Then the Next dose card with a Taken button, an amber please-check note when one exists, the 180px teal Speak button centred with "Hand the phone to the doctor", and the tab bar: Home, Medicines, Visits, Doctor card. Primary action: Speak.

FORM: the category standard (canon), chosen by the user over the dealt hand; quality bar Apple Health, Medisafe, Google Fit. seed:5ad8bc9aa73ec3d6. Signature interaction: while listening, concentric teal rings breathe with the live voice level on a calm dark stage. Motion grammar: an opaque push slide going deeper and its mirror going back, a short cross-fade between tabs and into the dark stage, press feedback (scale 0.94 to 0.98, ease-out, 120ms) on every control, a drawn check when a dose is taken or a visit saved; everything rests under reduced motion.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Unresolved
- Landing page (/) is a separate Persuade surface built with the taste skill; it reuses these tokens.
