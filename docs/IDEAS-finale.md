# Finale ideas (13 Dec 2026)

Ideas only. Nothing here is built yet. Act on these later.

## About the finale

- Official page: https://hackos.scaler.com/wispr/
- Round 3 is on campus on 13 Dec. Shortlisted teams build and demo in person, in front of Wispr leadership, AI founders and investors.
- Theme: "Build voice-first tools for India," built hands-free with Wispr Flow.
- Not published: judging criteria and weights, how long the build session is, or whether prepared code is allowed. Ask on Discord or by email before starting.
- Prizes: 1st ₹7 L, 2nd ₹5 L, 3rd ₹3 L. Also a pitch to investors, a Singapore trip and a Wispr interview.

## The gap these ideas fill

Our headline stat is about patients who bring no records. But Parchi only starts recording from the first visit where it's used, so on day one the record is empty. These ideas fill the record on day one and get it to the people who need it.

**Pitch line:** "Parchi builds Amma's whole health record by voice on day one, and keeps the family in the loop."

## Ideas

### 1. "No records? Just talk": spoken health-history interview
- Parchi interviews the patient by voice in their language about long-term illnesses, current medicines, surgeries, allergies, hospital stays and family history.
- It follows up when an answer is vague. "Sugar ki bimari hai" (I have sugar/diabetes) gets "Since when? Tablets or insulin?"
- It reads the answers back and the patient confirms. The doctor gets a one-page English history, with each line tagged "patient says."
- **Stage moment:** a judge answers in Hinglish, and the English history appears a minute later.
- **Reuses:** speech-to-text, voice output, sarvam-105b, and read-back with confirm.
- **Risks:** a few seconds' wait per answer; a noisy hall.

### 2. Lab reports become trends you can ask about by voice
- Photograph old and new reports. Parchi pulls out the test rows and draws a chart per test, using each lab's own normal range.
- Ask "Meri sugar kam hui?" ("Has my sugar gone down?"). The answer is numbers only, never what they mean: "HbA1c 8.2 in Aug, 7.1 in Dec. Lab says under 5.7 is normal."
- The next doctor's card shows a trend strip.
- **Reuses:** the prescription-photo pipeline (gemma4).
- **Demo scope:** 3 sample reports and about 15 common tests. Misread numbers get a "Please check" flag.
- **Later:** a standard test list (LOINC codes) and unit conversion.

### 3. Family link: Amma in Madurai, daughter in Bangalore
- The doctor speaks, Amma hears the plan in Tamil, and the daughter's phone gets an English update.
- If Amma misses a dose, the daughter sees it.
- The daughter's voice note in English plays to Amma in Tamil.
- **Stage moment:** two phones and two languages, live. It also turns Parchi into a network, which investors will notice.
- **New work:** a small server that passes messages between phones (could live on Render, like the Shutterspeed race server). Demo-grade: an invite link and phones checking for updates every few seconds.
- **Later:** E2E encryption, device keys and DPDP consent, per the earlier advisor notes.
- Get an advisor review of the design before coding.

### 4. Same medicine, different brand name
- Point the camera at the chemist's strip. Parchi says "Same as the doctor wrote: metformin 500, different company" or "Please check: not what the doctor wrote."
- It also checks across doctors: "Glycomet from Dr Rao and Gluconorm from Dr Iyer are both metformin."
- **Reuses:** `src/lib/server/medicines.json` (brands mapped to ingredients) and the existing duplicate flag in `medicine-resolve.ts`.

### 5. Ambient visit: Parchi listens to the whole consultation
- The doctor doesn't dictate. Parchi picks out what the patient said (symptoms) and what the doctor decided (the plan).
- It removes the biggest adoption barrier: getting doctors to change how they work. "AI scribe" is a category investors know.
- **Risk:** not yet checked whether Sarvam can tell two speakers apart. Show it as an option, not the default.

### 6. Parchi phones people who don't have a smartphone
- At dose time, a real phone call in their language: "Press 1 if you took it."
- It's the strongest scale story, but phone-call services in India need account approvals and have to follow calling rules.
- Put it on the launch-plan slide. Don't build it on the day.

### Cheap extras
- Export the record in FHIR, the health-data format India's ABHA health ID uses, to show the record could plug into it.
- Emergency card: allergies, medicines and a family contact, readable by anyone.

## Suggested plan
| Order | Feature | Why |
|---|---|---|
| 1 | History interview | Biggest voice moment, mostly existing parts |
| 2 | Lab reports | Reuses the photo reader |
| 3 | Family link | Most new work, best stage moment |
| If time | Same-medicine check | Cheap, India-specific |

## Rules for every feature
- **Sample mode:** pre-recorded audio and pre-made reports, so `docker compose up` with no key still shows everything.
- **Fallback:** a way to show it if live voice or Wi-Fi fails on stage.
- **No medical advice:** only repeat or quote, and flag anything we're unsure of.
- **Native review:** any new non-English copy is machine-translated, so label it as needing native review.
