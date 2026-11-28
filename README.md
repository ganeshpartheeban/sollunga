# Sollunga · சொல்லுங்க

**Tell your story once.** A voice-first hospital visit for the patient who can't read the English form.

Murugan, a construction worker from Madurai, walks into a Bengaluru OPD. He taps **தமிழ்** on the reception tablet, holds a button and says who he is and what hurts. The app reads it back in Tamil, and only after he says *yes* does a token exist. The doctor reads his story in English before he walks in, asks questions that are spoken to him in Tamil, dictates the outcome, and confirms a prescription form. Murugan's phone then speaks the prescription in Tamil, one card per medicine, and the pharmacy sees the same prescription under his token.

The doctor decides everything. The app never suggests a diagnosis or a medicine.

Built for the Scaler × Wispr Flow "India Runs on Voice" hackathon, Round 2. Theme: Healthcare access.

## Run it

```bash
git clone <this repo> && cd sollunga
docker compose up
```

Open <http://localhost:3000>. No `.env` is needed. Without keys the app runs in **keyless mode**: sample stories are pre-filled, free speech is kept whole for the doctor, the dictated prescription is parsed by rules, and Tamil/Hindi speech output still works.

To enable the language model, copy `.env.example` to `.env` and set `ANTHROPIC_API_KEY`. The status pill at the top of every screen tells you which mode you are in.

Local dev without Docker: `npm install && npm run dev` (Node 22).

## Try the flow in two minutes

1. **Patient** – open `/patient` in Chrome, tap தமிழ், hold the button and speak. Or expand *Sample stories* and tap one.
2. **Doctor** – open `/doctor` in another tab. Call the token in, ask a question (it is spoken to the patient in Tamil), dictate the outcome or use the sample dictation, edit the form, confirm.
3. **Patient** – listen. Repeat, or hear it slower one card at a time.
4. **Pharmacy** – open `/pharmacy`, tap *Dispensed*. The patient's phone says the medicines are ready.
5. **Reception** – open `/reception` for the token board. Say "chest pain" in an intake and watch the red banner.

With **Wispr Flow** installed, put the cursor in any text box and dictate. Flow is the keyboard on the reception tablet and the doctor's desktop; the browser's own speech recognition is the fallback on the patient's phone.

## What is where

| Path | What |
|---|---|
| `app/patient` → `components/PatientFlow.tsx` | language pick, hold-to-speak intake, at most three follow-up questions, read-back, token, call-in, in-room conversation, spoken prescription summary |
| `app/doctor` → `components/DoctorScreen.tsx` | token list, English card with the original underneath, red-flag quote, call in, conversation with replay, dictation → form → confirm |
| `app/pharmacy`, `app/reception` | confirmed prescriptions and dispense; token board, red-flag banner, QR for the patient's phone |
| `app/api/intake` | speech → fixed fields (name, age, sex, phone, area, complaint, since, conditions, medicines, allergies) + read-back sentence |
| `app/api/prescription` | dictation → prescription form, checked against fifty common generics |
| `app/api/visits` | the one shared record all screens poll |
| `app/api/tts` | spoken Tamil / Hindi / English |
| `lib/llm.ts` | Claude: fast model for live speech, stronger model for the prescription |
| `lib/fallback.ts` | keyless mode: sample stories, rule-based prescription parser |
| `lib/redflags.ts` | chest pain, breathlessness, heavy bleeding, fainting, fits – in three languages |

## Dependencies and their risks

| Dependency | Used for | Cost | Risk |
|---|---|---|---|
| Browser speech recognition (Chrome) | patient and doctor voice in | free | Tamil accuracy in a loud hall is unproven; no Safari/Firefox. Mitigated by read-back and the staff text box |
| Wispr Flow | dictation into any text box on hospital devices | per seat | no public API; Tamil not officially listed |
| Anthropic Claude (Haiku 5.5 / Opus 5.5) | field extraction, translation, prescription parsing | ~₹0.05–0.5 per visit | needs a key; keyless fallback exists |
| Google Translate voice via `google-tts-api` | Tamil/Hindi speech out | free | unofficial endpoint, can stop any day; swap to Google Cloud TTS (key) or Bhashini/Sarvam |
| Next.js 16, Node 22 | app | free | – |

## Honest limits

- Nothing here is medical advice. The doctor's confirm is the only thing that creates a prescription.
- The record is in memory for the demo. Production needs a database, role logins, audit logs and consent.
- No patient data in URLs or logs. The visit id lives in the browser session only.

## Licence

MIT
