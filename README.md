# Sollunga · சொல்லுங்க

**Tell your story once.** A voice-first hospital visit for the patient who can't read the English form, in every scheduled language of India.

Murugan, a construction worker from Madurai, walks into a Bengaluru OPD. He taps **தமிழ்** on the reception tablet, holds a button and says who he is and what hurts. The app reads it back in Tamil, and only after he says *yes* does a token exist. The doctor reads his story in English before he walks in, asks questions that are spoken to him in Tamil, dictates the outcome, and confirms a prescription form. Murugan's phone then speaks the prescription in Tamil, one card per medicine, and the pharmacy sees the same prescription under his token.

Rahim from Malda gets the same visit in Bengali. Lakshmi from Jayanagar gets it in Kannada. The hospital puts its own state's languages first; the rest of the 22 scheduled languages are a tap away.

The doctor decides everything. The app never suggests a diagnosis or a medicine.

Built for the Scaler × Wispr Flow "India Runs on Voice" hackathon, Round 2. Theme: Healthcare access.

## Run it

```bash
git clone <this repo> && cd sollunga
docker compose up
```

Open <http://localhost:3000>. No `.env` is needed. Without keys the app runs in **keyless mode**: sample stories are pre-filled, free speech is kept whole for the doctor, the dictated prescription is parsed by rules, and speech output in twelve languages still works.

To enable the language model, copy `.env.example` to `.env` and set `ANTHROPIC_API_KEY`. The status pill at the top of every screen tells you which mode you are in. `SOLLUNGA_LANGS=kn,ta,te,hi,en` puts a hospital's own languages first on the picker; `SOLLUNGA_PORT=3100` changes the host port.

Local dev without Docker: `npm install && npm run dev` (Node 22).

## Try the flow in two minutes

1. **Patient** – open `/patient` in Chrome, tap a language, hold the button and speak. Or expand *Sample stories* and tap one (Tamil, Hindi, Kannada, Bengali, Telugu).
2. **Doctor** – open `/doctor` in another tab. Call the token in, ask a question (it is spoken to the patient in their language), dictate the outcome or use the sample dictation, edit the form, confirm.
3. **Patient** – listen. Repeat, or hear it slower one card at a time.
4. **Pharmacy** – open `/pharmacy`, tap *Dispensed*. The patient's phone says the medicines are ready.
5. **Reception** – open `/reception` for the token board. Say "chest pain" in an intake (any language) and watch the red banner.

With **Wispr Flow** installed, put the cursor in any text box and dictate. Flow is the keyboard on the reception tablet and the doctor's desktop; the browser's own speech recognition is the fallback on the patient's phone.

## Languages

All 22 languages of the Eighth Schedule plus English. One row in `lib/langs.ts` and one string table in `lib/strings/` per language; nothing else in the app knows which language it is showing.

| | Languages | Voice in (browser) | Voice out (keyless) |
|---|---|---|---|
| Voice both ways today | Hindi, Bengali, Marathi, Telugu, Tamil, Gujarati, Urdu, Kannada, Malayalam, Punjabi, Nepali, English | Chrome / Android recognition | Google Translate voice, no key |
| Written today | Odia, Assamese, Maithili, Santali, Kashmiri, Sindhi, Dogri, Konkani, Manipuri, Bodo, Sanskrit | type, or staff types; Flow where it supports the language | browser voice if the device has one, else the text is shown and staff read it |

Dates come from the runtime's locale data (Node ships full ICU), so "5 December" is right in every script. Digits in any Indian script are read as numbers. Red-flag words (chest pain, breathlessness, heavy bleeding, fainting, fits) are matched in the twelve voice languages plus Odia and Assamese, with negation skipped; with a model key the English story is also scanned, which covers every language. Urdu, Sindhi and Kashmiri render right-to-left. Ol Chiki and Meetei Mayek fonts load from Google Fonts only when those scripts are on screen.

**Honest note.** Every patient-facing string was written by the language model. Tamil and Hindi have been read by the team. The other 21 tables await native-speaker review; Kashmiri, Bodo, Manipuri and Santali in particular should be checked before any real use. Corrections are one-line edits in `lib/strings/<code>.ts`.

## What is where

| Path | What |
|---|---|
| `app/patient` → `components/PatientFlow.tsx` | language pick, hold-to-speak intake, at most three follow-up questions, read-back, token, call-in, in-room conversation, spoken prescription summary |
| `app/doctor` → `components/DoctorScreen.tsx` | token list, English card with the original underneath, red-flag quote, call in, conversation with replay, dictation → form → confirm |
| `app/pharmacy`, `app/reception` | confirmed prescriptions and dispense; token board, red-flag banner, QR for the patient's phone |
| `app/api/intake` | speech → fixed fields (name, age, sex, phone, area, complaint, since, conditions, medicines, allergies) + read-back sentence |
| `app/api/prescription` | dictation → prescription form, checked against fifty common generics |
| `app/api/visits` | the one shared record all screens poll |
| `app/api/tts` | spoken output in the patient's language (404 when no server voice exists, so the browser voice is tried) |
| `lib/langs.ts`, `lib/strings/` | the language registry and the 23 string tables |
| `lib/llm.ts` | Claude: fast model for live speech, stronger model for the prescription |
| `lib/fallback.ts` | keyless mode: sample stories, rule-based prescription parser |
| `lib/redflags.ts` | chest pain, breathlessness, heavy bleeding, fainting, fits – in fourteen languages |

## Dependencies and their risks

| Dependency | Used for | Cost | Risk |
|---|---|---|---|
| Browser speech recognition (Chrome) | patient and doctor voice in | free | twelve Indian languages; accuracy in a loud hall varies; no Safari/Firefox. Mitigated by read-back and the staff text box |
| Wispr Flow | dictation into any text box on hospital devices | per seat | no public API; several Indian languages not officially listed |
| Anthropic Claude (Haiku 5.5 / Opus 5.5) | field extraction, translation, prescription parsing, all languages | ~₹0.05–0.5 per visit | needs a key; keyless fallback exists |
| Google Translate voice via `google-tts-api` | speech out in twelve languages | free | unofficial endpoint, can stop any day; swap to Google Cloud TTS (key, same twelve) or Bhashini / Sarvam for Odia, Assamese and more |
| Google Fonts | Ol Chiki and Meetei Mayek glyphs | free | offline devices show boxes for those two scripts only |
| Next.js 16, Node 22 | app | free | – |

## Honest limits

- Nothing here is medical advice. The doctor's confirm is the only thing that creates a prescription.
- The record is in memory for the demo. Production needs a database, role logins, audit logs and consent.
- No patient data in URLs or logs. The visit id lives in the browser session only.
- Model-written translations, see above.

## Licence

MIT
