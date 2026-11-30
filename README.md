# Sollunga · சொல்லுங்க

**Tell your story once.** A hands-free hospital visit for the patient who can't read the English form, in every scheduled language of India. The screen speaks, listens, and answers; nothing needs touching after the first tap.

Murugan, a construction worker from Madurai, walks into a Bengaluru OPD. He taps **தமிழ்** on the reception tablet and says who he is and what hurts. The app reads it back in Tamil, and only after he says *yes* does a token exist. The doctor reads his story in English before he walks in, asks questions that are spoken to him in Tamil, dictates the outcome, and confirms a prescription form. Murugan's phone then speaks the prescription in Tamil, one card per medicine, and the pharmacy sees the same prescription under his token.

Rahim from Malda gets the same visit in Bengali. Lakshmi from Jayanagar gets it in Kannada. The hospital puts its own state's languages first; the rest of the 22 scheduled languages are a tap away.

The doctor decides everything. The app never suggests a diagnosis or a medicine.

Built for the Scaler × Wispr Flow "India Runs on Voice" hackathon, Round 2. Theme: Healthcare access.

## Run it

```bash
git clone https://github.com/ganeshpartheeban/sollunga.git && cd sollunga
docker compose up
```

Open <http://localhost:3000>. No `.env` is needed (Docker Compose 2.24 or newer, for the optional env file). Without keys the app runs in **keyless mode**: sample stories are pre-filled, free speech is kept whole for the doctor, the dictated prescription is parsed by rules, and speech in and out in twelve languages still works. The pill at the top of every screen says *demo mode · no API key*; every screen still works.

- Patient on a phone: `/patient`. Reception tablet: `/patient?kiosk=1` (one touch arms the microphone for the shift, then the tablet greets each patient by itself). Loud hall: add `&touch=1` for hold-to-speak.
- Staff: `/doctor`, `/reception`, `/pharmacy`.
- Stop with `docker compose down`. After a code change, `docker compose up --build`.
- Local dev without Docker: `npm install && npm run dev` (Node 22).

**The microphone needs a secure origin.** Browsers allow it on `http://localhost` and on `https://` only. A phone opening `http://<laptop-ip>:3000` can type but not talk; put the app behind https (a Cloudflare or ngrok tunnel is enough) and set `SOLLUNGA_PUBLIC_URL` so the reception QR points there. Browser speech recognition is Chrome and Edge (desktop and Android); Safari and Firefox need `SARVAM_API_KEY`, which records the microphone and sends the audio to the server instead.

| Variable | Read by | Meaning |
|---|---|---|
| `ANTHROPIC_API_KEY` | `lib/llm.ts` | Claude for field extraction, translation and prescription parsing |
| `LLM_FAST_MODEL`, `LLM_STRONG_MODEL` | `lib/llm.ts` | override `claude-haiku-5-5` / `claude-opus-5-5` |
| `SARVAM_API_KEY` | `lib/stt.ts`, `lib/tts.ts` | Sarvam Saaras recognition in all 23 languages, Bulbul voices in 11 |
| `SARVAM_STT_MODEL`, `SARVAM_TTS_MODEL`, `SARVAM_TTS_SPEAKER` | `lib/stt.ts`, `lib/tts.ts` | defaults `saaras:v4`, `bulbul:v3`, provider default voice |
| `GOOGLE_TTS_API_KEY` | `lib/tts.ts` | Google Cloud voices in 11 languages (used when there is no Sarvam key) |
| `SOLLUNGA_LANGS` | `/api/status` | the hospital's languages first on the picker, e.g. `kn,ta,te,hi,en` |
| `SOLLUNGA_PUBLIC_URL` | `/api/status` | the https address phones use; printed under the reception QR |
| `SOLLUNGA_PORT` | `docker-compose.yml` | host port, default 3000 |

Copy `.env.example` to `.env` to set any of them. The container reads `.env` if it exists and runs without it.

## Try the flow in two minutes

1. **Patient** – open `/patient` in Chrome, tap a language, and talk when it says it is listening; it reads back and asks "correct?", and you answer with your voice. Or expand *Sample stories* and tap one (Tamil, Hindi, Kannada, Bengali, Telugu). On the tablet open `/patient?kiosk=1`, touch once, and say your language.
2. **Doctor** – open `/doctor` in another tab. Call the token in, ask a question (it is spoken to the patient in their language), dictate the outcome or use the sample dictation, edit the form, confirm.
3. **Patient** – listen. Repeat, or hear it slower one card at a time.
4. **Pharmacy** – open `/pharmacy`, tap *Dispensed* twice. The patient's phone says the medicines are ready.
5. **Reception** – open `/reception` for the token board. Say "chest pain" in an intake (any language) and watch the red banner.

## How it fits together

```
patient phone / reception tablet ──speech──▶ browser recogniser (keyless)  or  /api/stt → Sarvam
        │                                              │
        └── text ──▶ /api/intake (Claude, or rules) ──▶ read-back ──▶ /api/visits (token)
                                                                           │
   /reception  /doctor  /pharmacy  ◀── poll every 1.5 s ──  in-memory store (one record per visit)
                  │
   doctor dictates (Wispr Flow or mic) ──▶ /api/prescription ──▶ doctor edits + Confirm ──▶ visit.prescription
                                                                           │
   patient phone ◀── /api/tts (Sarvam → Google Cloud → free Google voice) ◀── spoken summary in the patient's language
```

| Feature | Keyless | With `ANTHROPIC_API_KEY` | With `SARVAM_API_KEY` |
|---|---|---|---|
| Intake extraction | sample stories filled; free speech kept whole as the complaint, follow-ups fill name, age, since… | Claude fills the ten fields from any language, romanized or mixed | – |
| Doctor's questions | shown in English with a note | translated and spoken in the patient's language | – |
| Prescription from dictation | rule-based parser, checked against fifty common generics | Claude (Opus) | – |
| Red flags | word lists in English and 12 Indian scripts, every mention checked, negation skipped | the English story is scanned too, so every language is covered | – |
| Voice in | 12 languages, browser recognition (Chrome/Edge) | – | all 23, Indian accents, Hinglish/Tanglish kept as spoken |
| Voice out | 12 languages, free Google voice (robotic) | – | 11 natural voices; the rest stay on the free voice or the device's own |

## Wispr Flow

Flow is a dictation tool outside the app: it types into our ordinary text boxes on the doctor's desktop and the reception tablet. Sollunga has no Flow integration or API, because Flow offers none; every screen works without it through the browser's recognition or Sarvam. Flow's Indian-language coverage is uneven (Hindi yes, Tamil unverified), which is why the patient side has its own voice path.

## Hands-free

The patient screen is a loop: speak, listen until the patient stops, act, speak again. The first touch (the language button on a phone, the start button on the tablet) is only there because browsers will not open a microphone without one. After that:

- the language is picked by voice ("Tamil", "ಕನ್ನಡ", "bangla"…) or by a tap; the app never guesses it from how the patient sounds;
- the read-back is confirmed with "yes" / "ஆம்" / "हाँ" or sent back with "no" / "இல்லை" / "नहीं"; "no" wins over "yes" ("ठीक नहीं" is a no);
- in the consulting room the phone speaks the doctor's question and listens for the answer;
- the prescription summary takes "again" and "slower" in every language;
- silence re-asks the question; six silences greet the next patient on the tablet and pause on a phone (tap to resume);
- the tablet shows the token for 30 seconds with a visible countdown, *more time* and *I have my token* buttons, then greets the next patient and forgets the previous one. A screen left mid-visit resets after two minutes.

A big *Call staff* button sits at the bottom of every patient screen, and the text box under the mic always works (staff can type for a patient). End of speech comes from the browser recogniser, or from a small energy detector on the recorded path. It is turn-taking, not always-on: the screen listens only after it has spoken and stops on silence. In a loud hall, `?touch=1` or the switch under the panel gives hold-to-speak instead.

## Code-mixing and accents

People say "mera naam Ramesh hai, teen din se bukhar" and "எனக்கு sugar இருக்கு". With `SARVAM_API_KEY`, recognition runs on Sarvam Saaras v4 in code-mix mode, which is trained on Indian accents and keeps English words in English and Indic words in their script; the Claude prompts accept romanized and mixed input and treat it as the same language. Without the key, the browser recogniser handles common English words inside Hindi and Tamil reasonably and everything is read back before it is stored.

## Languages

All 22 languages of the Eighth Schedule plus English. The app is named in each: Sollunga in Tamil, Boliye in Hindi, Cheppandi in Telugu, Heli in Kannada… the header, the tab title and the page's `lang`/`dir` change with the language. One row in `lib/langs.ts` and one string table in `lib/strings/` per language; nothing else in the app knows which language it is showing.

| | Keyless | With `SARVAM_API_KEY` |
|---|---|---|
| Voice in | 12: Hindi, Bengali, Marathi, Telugu, Tamil, Gujarati, Urdu, Kannada, Malayalam, Punjabi, Nepali, English (browser recognition) | all 23 (Saaras v4, Indian accents, code-mix) |
| Voice out | the same 12 (free Google voice, robotic) | 11 natural voices: Hindi, Bengali, Gujarati, Kannada, Marathi, Punjabi, Tamil, Telugu, Malayalam, Odia, English; Urdu and Nepali stay on the free voice |
| Text only | Odia, Assamese, Maithili, Santali, Kashmiri, Sindhi, Dogri, Konkani, Manipuri, Bodo, Sanskrit: native UI, type or staff types, browser voice if the device has one | the 10 without a server voice: native UI, voice in, browser voice out if present |

Dates come from the runtime's locale data (Node ships full ICU), so "5 December" is right in every script. Digits in any Indian script are read as numbers. Red-flag words (chest pain, breathlessness, heavy bleeding, fainting, fits) are matched in English and twelve Indian scripts, with negation skipped; the English story is scanned as well when a model key produces one, which covers every language. Urdu, Sindhi and Kashmiri render right-to-left. Ol Chiki and Meetei Mayek fonts are self-hosted (14 KB) so those scripts render on hospital wifi with no internet.

**Honest note.** Every patient-facing string was written by the language model. Tamil and Hindi have been read by the team. The other 21 tables await native-speaker review; Kashmiri, Bodo, Manipuri and Santali in particular should be checked before any real use. Corrections are one-line edits in `lib/strings/<code>.ts`.

## What is where

| Path | What |
|---|---|
| `app/patient` → `components/PatientFlow.tsx` | language pick, hands-free intake, at most three follow-up questions, read-back, token, call-in, in-room conversation, spoken prescription summary, kiosk reset |
| `app/doctor` → `components/DoctorScreen.tsx` | token list (red flags first), English card with the original underneath, call in, conversation with replay, dictation → form → review → confirm |
| `app/pharmacy`, `app/reception` | confirmed prescriptions and two-tap dispense; token board, red-flag banner, QR for the patient's phone |
| `app/api/intake` | speech → fixed fields (name, age, sex, phone, area, complaint, since, conditions, medicines, allergies) + read-back sentence |
| `app/api/prescription` | dictation → prescription form, checked against fifty common generics |
| `app/api/visits` | the one shared record all screens poll; recordings are served by link, not inlined |
| `app/api/tts` | spoken output in the patient's language (POST, so no patient text in URLs): Sarvam → Google Cloud → free Google voice (404 when none, so the browser voice is tried) |
| `app/api/stt` | browser recording → transcript via Sarvam Saaras v4, code-mix mode (503 without the key; the browser recogniser is used instead) |
| `lib/api.ts`, `lib/ratelimit.ts` | input validation (bad input is a 400, bodies are capped) and a per-client rate limit on every route that costs money or memory |
| `lib/voicewords.ts` | the words the hands-free loop listens for: language names, yes/no, again/slower/staff |
| `lib/langs.ts`, `lib/strings/` | the language registry and the 23 string tables |
| `lib/llm.ts` | Claude: fast model for live speech, stronger model for the prescription |
| `lib/fallback.ts` | keyless mode: sample stories, age and duration extraction, rule-based prescription parser |
| `lib/redflags.ts` | chest pain, breathlessness, heavy bleeding, fainting, fits: English and twelve Indian scripts |
| `lib/googlefree.ts` | the keyless voice: a direct call to the public Google Translate voice, no extra dependency |

## Dependencies and their risks

| Dependency | Used for | Cost | Risk |
|---|---|---|---|
| Browser speech recognition (Chrome, Edge) | patient and doctor voice in, keyless | free | twelve Indian languages; accents and a loud hall hurt; no Safari/Firefox; audio is processed by Google. Mitigated by read-back and the staff text box |
| Sarvam AI (Saaras v4, Bulbul v3) | Indian-accent recognition in 23 languages with code-mix; natural voices in 11 | ₹30 per hour of audio, about ₹3 per 1,000 characters (v3), ₹1,000 free credits | needs a key; Indian company, single vendor; patient audio leaves the hospital; keyless fallbacks exist for both directions |
| Wispr Flow | dictation into any text box on hospital devices | per seat | no public API; several Indian languages not officially listed |
| Anthropic Claude (Haiku 5.5 / Opus 5.5) | field extraction, translation, prescription parsing, all languages | a few paise to under a rupee per visit at list prices | needs a key; patient text leaves the hospital; keyless fallback exists |
| Public Google Translate voice (direct call) | keyless speech out in twelve languages | free | unofficial endpoint, robotic, can stop any day; the spoken sentences are sent to Google; Sarvam or Google Cloud TTS take over when a key is set |
| Next.js 16, Node 22, Docker | app | free | – |

## Honest limits

- Nothing here is medical advice. The doctor's confirm is the only thing that creates a prescription.
- **No logins.** Anyone who can reach `/doctor`, `/pharmacy`, `/reception` or `/api/visits` can read and change every visit. Run it on a hospital network or behind a login, and never enter real patient data on a public instance.
- **In memory.** All visits live in server memory: a restart or rebuild wipes them and token numbers start again at 1. Visits older than a day are dropped, and the store holds at most 2,000.
- **Where patient data goes.** Keyless: spoken sentences go to Google's free voice and the browser's recogniser; with keys, audio goes to Sarvam and text to Anthropic. The server writes no application logs and never puts patient text in a URL; the visit id lives in the phone's session only.
- Production also needs a database, role logins, audit logs and consent.
- Model-written translations, see above.

## Licence

MIT, see `LICENSE`.
