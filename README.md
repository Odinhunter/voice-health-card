# Voice Health Card

At the end of a visit, the doctor speaks the plan into the patient's phone for
about 20 seconds. The patient hears it read back in their own language and
confirms it by voice. Nothing is saved until they say yes. At the next visit,
any doctor can open a one-screen summary in English.

One phone holds the whole family: each person has their own card and hears
their plan in the language they understand.

Built for the Scaler x Wispr Flow "India Runs on Voice" hackathon.

## Run it

You need Docker. Then:

```bash
git clone https://github.com/Odinhunter/voice-health-card.git
cd voice-health-card
docker compose up --build
```

Open http://localhost:3000. No API key is needed.

## Try it

1. On the front page, press **Try with a sample family**. This opens the app
   with a made-up family (Sunita, her father-in-law Ramesh, her grandson
   Aarav) and one saved visit. Screens are in English; Sunita hears her
   read-backs in Hindi.
2. Press **Speak**. Without a key, a recorded sample consultation plays (a
   doctor speaking Hindi mixed with English).
3. Use the sample prescription photo. The app reads the plan back in Hindi.
   One medicine name is marked "please check" because it is illegible on the
   photo.
4. Say or tap yes. Then look at **Medicines** (reminders, mark a dose taken)
   and **Doctor card** (what the next doctor sees, in English).

To set up your own family instead, press **Set up my family**: pick a
language, enter your name (the only required field), and add family members.

To use live speech, recognition and photo reading through Sarvam:

```bash
cp .env.example .env
# put your key after SARVAM_API_KEY= in .env
docker compose up --build
```

## How it works

- **Speech in, speech out:** Sarvam speech-to-text and text-to-speech, called
  only from our server. The browser never talks to Sarvam directly.
- **No invented doses:** the AI must return the exact words each value came
  from; code checks those words and drops anything they do not support
  (`src/lib/evidence.ts`). Missing details are shown as "not said".
- **Medicine list:** each spoken name is matched, in code, to a list of about
  2,100 common Indian medicines (`src/lib/server/medicines.json`, built by
  `scripts/build-medicines.ts`). Names are compared by sound, so "Montac FX"
  becomes Montek FX, but the variant (LC, FX, 650) must match exactly. When
  it is not clear which product was meant, the family picks from up to three;
  names not in the list are kept as heard and marked "Please check". The
  list holds names and salts only, never doses. Source: the
  [Indian Medicine Dataset](https://github.com/junioralive/Indian-Medicine-Dataset)
  (MIT), collected from an online pharmacy and not checked by a pharmacist.
- **Prescription photo:** medicine names are read from the paper and matched
  against what the doctor said. Unclear names are flagged for checking.
- **Your data stays on the phone:** the family profile, visits, recordings and
  photos are stored in the browser (IndexedDB). There is no account and no
  server database.

## Develop

```bash
npm ci
npm run dev      # http://localhost:3000
npm run check    # lint, type check, unit tests
npm run e2e      # Playwright, phone-size, on a production build with no key
```

`npm run e2e` uses the Google Chrome installed on your machine. Elsewhere, run
`npx playwright install chromium` and set `E2E_BROWSER=chromium`.

More detail:

- [SECURITY.md](SECURITY.md): how keys and patient data are handled.
- [PRODUCT.md](PRODUCT.md) and [DESIGN.md](DESIGN.md): who it is for, and the
  design system.
- [src/i18n/README.md](src/i18n/README.md): translations.

## Limits

- The screen text in languages other than English was machine-translated and
  has not been checked by native speakers yet.
- The doctor card is always in English.
- This is a prototype. It repeats what was said in a consultation and does not
  give medical advice.
