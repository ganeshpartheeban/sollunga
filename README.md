# Sollunga · சொல்லுங்க

**Tell your story once.** A hands-free hospital visit for the patient who can't read the English form, in every scheduled language of India. The screen speaks, listens, and answers; nothing needs touching after the first tap.

Murugan, a construction worker from Madurai, walks into a Bengaluru OPD. He taps **தமிழ்** on the reception tablet, holds a button and says who he is and what hurts. The app reads it back in Tamil, and only after he says *yes* does a token exist. The doctor reads his story in English before he walks in, asks questions that are spoken to him in Tamil, dictates the outcome, and confirms a prescription form. Murugan's phone then speaks the prescription in Tamil, one card per medicine, and the pharmacy sees the same prescription under his token.

Rahim from Malda gets the same visit in Bengali. Lakshmi from Jayanagar gets it in Kannada. The hospital puts its own state's languages first; the rest of the 22 scheduled languages are a tap away.

The doctor decides everything. The app never suggests a diagnosis or a medicine.

Built for the Scaler × Wispr Flow "India Runs on Voice" hackathon, Round 2. Theme: Healthcare access.

## Run it

```bash
git clone <this repo> && cd sollunga
docker compose up
```

Open <http://localhost:3000>. No `.env` is needed. The reception tablet runs `/patient?kiosk=1`: one touch arms the microphone for the shift, then the tablet greets each patient, hears their language, takes their story and reads it back, all by voice. Without keys the app runs in **keyless mode**: sample stories are pre-filled, free speech is kept whole for the doctor, the dictated prescription is parsed by rules, and speech output in twelve languages still works.

To enable the language model, copy `.env.example` to `.env` and set `ANTHROPIC_API_KEY`. Set `SARVAM_API_KEY` as well for Indian-accent speech recognition in all 23 languages with Hinglish and Tanglish kept as spoken, and natural voices in 11 languages (the free Google voice is robotic, especially in Tamil). The status pill at the top of every screen tells you which mode you are in. `SOLLUNGA_LANGS=kn,ta,te,hi,en` puts a hospital's own languages first on the picker; `SOLLUNGA_PORT=3100` changes the host port.

Local dev without Docker: `npm install && npm run dev` (Node 22).

## Try the flow in two minutes

1. **Patient** – open `/patient` in Chrome, tap a language, and talk when it says it is listening; it reads back and asks "correct?", and you answer with your voice. Or expand *Sample stories* and tap one (Tamil, Hindi, Kannada, Bengali, Telugu). On the tablet open `/patient?kiosk=1`, touch once, and say your language.
2. **Doctor** – open `/doctor` in another tab. Call the token in, ask a question (it is spoken to the patient in their language), dictate the outcome or use the sample dictation, edit the form, confirm.
3. **Patient** – listen. Repeat, or hear it slower one card at a time.
4. **Pharmacy** – open `/pharmacy`, tap *Dispensed*. The patient's phone says the medicines are ready.
5. **Reception** – open `/reception` for the token board. Say "chest pain" in an intake (any language) and watch the red banner.

With **Wispr Flow** installed, put the cursor in any text box and dictate. Flow is the keyboard on the reception tablet and the doctor's desktop; the browser's own speech recognition is the fallback on the patient's phone.

## Hands-free

The patient screen is a loop: speak, listen until the patient stops, act, speak again. The first touch (the language button on a phone, the start button on the tablet) is only there because browsers will not open a microphone without one. After that:

- the language is picked by voice ("Tamil", "ಕನ್ನಡ", "bangla"…) or by a tap; the app never guesses it from how the patient sounds;
- the read-back is confirmed with "yes" / "ஆம்" / "हाँ" or sent back with "no" / "இல்லை" / "नहीं";
- in the consulting room the phone speaks the doctor's question and listens for the answer;
- the prescription summary takes "again" and "slower" in every language;
- silence re-asks the question, a long silence calls staff on the tablet and pauses on a phone; the tablet greets the next patient by itself after a token.

Buttons and the text box stay on screen, so a touch or Wispr Flow always works too. End of speech comes from the browser recogniser, or from a small energy detector on the recorded path. It is turn-taking, not always-on: the screen listens only after it has spoken and stops on silence. In a loud hall, `?touch=1` or the switch under the panel gives hold-to-speak instead.

## Code-mixing and accents

People say "mera naam Ramesh hai, teen din se bukhar" and "எனக்கு sugar இருக்கு". With `SARVAM_API_KEY`, recognition runs on Sarvam Saaras v4 in code-mix mode, which is trained on Indian accents and keeps English words in English and Indic words in their script; the Claude prompts accept romanized and mixed input and treat it as the same language. Without the key, the browser recogniser handles common English words inside Hindi and Tamil reasonably and everything is read back before it is stored.

## Languages

All 22 languages of the Eighth Schedule plus English. The app is named in each: Sollunga in Tamil, Boliye in Hindi, Cheppandi in Telugu, Heli in Kannada… the header and the tab title change with the language. One row in `lib/langs.ts` and one string table in `lib/strings/` per language; nothing else in the app knows which language it is showing.

| | Keyless | With `SARVAM_API_KEY` |
|---|---|---|
| Voice in | 12: Hindi, Bengali, Marathi, Telugu, Tamil, Gujarati, Urdu, Kannada, Malayalam, Punjabi, Nepali, English (browser recognition) | all 23 (Saaras v4, Indian accents, code-mix) |
| Voice out | the same 12 (free Google voice, robotic) | 11 natural voices: Hindi, Bengali, Gujarati, Kannada, Marathi, Punjabi, Tamil, Telugu, Malayalam, Odia, English; Urdu and Nepali stay on the free voice |
| Text only | Odia, Assamese, Maithili, Santali, Kashmiri, Sindhi, Dogri, Konkani, Manipuri, Bodo, Sanskrit: native UI, type or staff types, browser voice if the device has one | the 10 without a server voice: native UI, voice in, browser voice out if present |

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
| `app/api/tts` | spoken output in the patient's language: Sarvam → Google Cloud → free Google voice, whichever is configured (404 when none, so the browser voice is tried) |
| `app/api/stt` | browser recording → transcript via Sarvam Saaras v4, code-mix mode (503 without the key; the browser recogniser is used instead) |
| `lib/voicewords.ts` | the words the hands-free loop listens for: language names, yes/no, again/slower/staff |
| `lib/langs.ts`, `lib/strings/` | the language registry and the 23 string tables |
| `lib/llm.ts` | Claude: fast model for live speech, stronger model for the prescription |
| `lib/fallback.ts` | keyless mode: sample stories, rule-based prescription parser |
| `lib/redflags.ts` | chest pain, breathlessness, heavy bleeding, fainting, fits – in fourteen languages |

## Dependencies and their risks

| Dependency | Used for | Cost | Risk |
|---|---|---|---|
| Browser speech recognition (Chrome) | patient and doctor voice in, keyless | free | twelve Indian languages; accents and a loud hall hurt; no Safari/Firefox. Mitigated by read-back and the staff text box |
| Sarvam AI (Saaras v4, Bulbul v3) | Indian-accent recognition in 23 languages with code-mix; natural voices in 11 | ₹30 per hour of audio, ₹1–3 per 1,000 characters, ₹1,000 free credits | needs a key; Indian company, single vendor; keyless fallbacks exist for both directions |
| Wispr Flow | dictation into any text box on hospital devices | per seat | no public API; several Indian languages not officially listed |
| Anthropic Claude (Haiku 5.5 / Opus 5.5) | field extraction, translation, prescription parsing, all languages | ~₹0.05–0.5 per visit | needs a key; keyless fallback exists |
| Google Translate voice via `google-tts-api` | keyless speech out in twelve languages | free | unofficial endpoint, robotic, can stop any day; Sarvam or Google Cloud TTS take over when a key is set |
| Google Fonts | Ol Chiki and Meetei Mayek glyphs | free | offline devices show boxes for those two scripts only |
| Next.js 16, Node 22 | app | free | – |

## Honest limits

- Nothing here is medical advice. The doctor's confirm is the only thing that creates a prescription.
- The record is in memory for the demo. Production needs a database, role logins, audit logs and consent.
- No patient data in URLs or logs. The visit id lives in the browser session only.
- Model-written translations, see above.

## Licence

MIT
