# Voice Health Card

A doctor speaks for 20 seconds at the end of a visit. The patient hears the
plan back in their own language and confirms it by voice. At the next visit,
any doctor can read a one-screen summary in English or Hindi.

Built for the Scaler x Wispr Flow "India Runs on Voice" hackathon.
Work in progress.

## Run it

You need Docker. Then:

```bash
git clone https://github.com/Odinhunter/voice-health-card.git
cd voice-health-card
docker compose up --build
```

Open http://localhost:3000.

No API key is needed to start. Without one, the app runs a sample
consultation so you can see the whole flow.

To use live speech and AI (Sarvam):

```bash
cp .env.example .env
# put your key after SARVAM_API_KEY= in .env
docker compose up --build
```

## Develop

```bash
npm ci
npm run dev      # http://localhost:3000
npm run check    # lint, type check, tests
```

See [SECURITY.md](SECURITY.md) for how keys and patient data are handled.

This is a prototype. It repeats what was said in a consultation and does not
give medical advice.
