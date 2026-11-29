# Translations

`en.ts` holds every string the app shows or says, in English. The other six
languages (Hindi, Bengali, Marathi, Tamil, Telugu, Odia) live in `locales/`
and are **machine-translated** by Sarvam's `sarvam-105b`. None has been
reviewed by a native speaker yet; each file says so in `_meta`.

- Keys starting with `say.` are spoken aloud, in short fragments joined by
  `src/lib/readback.ts`. Words in `{braces}` are filled in by the app.
- Medicine names always stay in English letters.
- `index.ts` layers hand corrections over the machine output where it was
  plainly wrong (only Hindi so far). These were written by a non-native
  speaker and need review too.

To translate new or changed strings (needs `SARVAM_API_KEY` in `.env`):

```bash
npx tsx scripts/translate-strings.ts            # only what is missing
npx tsx scripts/translate-strings.ts --all hi-IN  # redo one language
```

The sample consultation's spoken audio is generated separately by
`scripts/generate-sample.ts` and looked up by its exact text, so a change to a
`say.` string the sample uses needs that script run again.
