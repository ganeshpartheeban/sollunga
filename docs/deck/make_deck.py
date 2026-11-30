#!/usr/bin/env python3
"""Builds the Round 2 pitch deck as a text-only PDF (reportlab, no images).
   python3 make_deck.py  →  Sollunga-Round2-Deck.pdf next to this file."""
from pathlib import Path
from reportlab.lib.pagesizes import landscape, A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak, Table, TableStyle, KeepTogether
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

HERE = Path(__file__).parent
OUT = HERE / "Sollunga-Round2-Deck.pdf"
FONT = "/System/Library/Fonts/Supplemental/Arial Unicode.ttf"  # Latin + Tamil in one face
pdfmetrics.registerFont(TTFont("Uni", FONT))
F = "Uni"

INK, MUTED, ACCENT, SOFT = colors.HexColor("#1c1917"), colors.HexColor("#57534e"), colors.HexColor("#b45309"), colors.HexColor("#fbf7f1")
H1 = ParagraphStyle("h1", fontName=F, fontSize=30, leading=36, textColor=INK, spaceAfter=10)
H2 = ParagraphStyle("h2", fontName=F, fontSize=15, leading=20, textColor=ACCENT, spaceAfter=6)
P = ParagraphStyle("p", fontName=F, fontSize=12.5, leading=18, textColor=INK, spaceAfter=5)
B = ParagraphStyle("b", parent=P, leftIndent=14, bulletIndent=2, spaceAfter=3)
SM = ParagraphStyle("sm", parent=P, fontSize=10.5, leading=14, textColor=MUTED)
TITLE = ParagraphStyle("t", fontName=F, fontSize=44, leading=52, textColor=INK, spaceAfter=14)
SUB = ParagraphStyle("s", fontName=F, fontSize=18, leading=24, textColor=MUTED, spaceAfter=8)
CELL = ParagraphStyle("c", fontName=F, fontSize=10.5, leading=13.5, textColor=INK)
CELLH = ParagraphStyle("ch", parent=CELL, textColor=colors.white)

REPO = "https://github.com/ganeshpartheeban/sollunga"
ANTHROPIC_PRICE = "Haiku 5.5: $0.10 in, $0.50 out per million tokens (prompts under 100k tokens); Opus 5.5: $4 in, $20 out. Anthropic list prices, platform.claude.com, 30 Nov 2026"
story = []
page_no = [0]

def slide(title, *blocks, kicker=None):
    """One page: heading, then paragraphs (str), bullets (list), tables (tuple('table', rows, widths))."""
    page_no[0] += 1
    if page_no[0] > 1:
        story.append(PageBreak())
    if kicker:
        story.append(Paragraph(kicker, H2))
    story.append(Paragraph(title, H1))
    for b in blocks:
        if isinstance(b, str):
            story.append(Paragraph(b, P))
        elif isinstance(b, list):
            for item in b:
                story.append(Paragraph(item, B, bulletText="•"))
            story.append(Spacer(1, 4))
        elif isinstance(b, tuple) and b[0] == "table":
            rows, widths = b[1], b[2]
            data = [[Paragraph(c, CELLH if i == 0 else CELL) for c in r] for i, r in enumerate(rows)]
            t = Table(data, colWidths=widths, repeatRows=1)
            t.setStyle(TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), INK),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, SOFT]),
                ("LINEBELOW", (0, 0), (-1, -1), 0.3, colors.HexColor("#d6d3d1")),
                ("LEFTPADDING", (0, 0), (-1, -1), 6), ("RIGHTPADDING", (0, 0), (-1, -1), 6),
                ("TOPPADDING", (0, 0), (-1, -1), 4), ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ]))
            story.append(t)
            story.append(Spacer(1, 6))
        elif isinstance(b, tuple) and b[0] == "small":
            story.append(Paragraph(b[1], SM))

def footer(canvas, doc):
    canvas.saveState()
    canvas.setFont(F, 9)
    canvas.setFillColor(MUTED)
    canvas.drawString(18 * mm, 10 * mm, "Sollunga · Scaler × Wispr Flow “India Runs on Voice” · Round 2 · Healthcare access · Tamil Nadu")
    canvas.drawRightString(279 * mm, 10 * mm, f"{doc.page}")
    canvas.restoreState()

# ---------------------------------------------------------------- 1. title
page_no[0] += 1
story += [
    Spacer(1, 40 * mm),
    Paragraph("Sollunga · சொல்லுங்க", TITLE),
    Paragraph("Tell your story once.", SUB),
    Paragraph("A hands-free hospital visit for the patient who cannot read the English form, in all 22 scheduled languages of India and English. The doctor decides everything.", P),
    Spacer(1, 10 * mm),
    Paragraph("Team: Ganesh Partheeban and Swetha Krishnaswamy · Theme: Healthcare access · State: Tamil Nadu · An extension of our Round 1 idea", SM),
    Paragraph(f"Code: {REPO} (public, boots with docker compose up, no keys)", SM),
]

# ---------------------------------------------------------------- 2. problem
slide("Murugan cannot read the form",
      "Murugan, 34, a construction worker from Madurai, walks into a Bengaluru OPD. The registration form is in English and Kannada. He speaks Tamil. He waits for someone to translate, a few words get through, his sugar history is missed, and he leaves with a prescription he cannot read aloud to his family.",
      ["Census 2011 counted about 450 million internal migrants in India; roughly 12% of that movement crosses a state line, and the Economic Survey 2016-17 put the inter-state migrant stock near 60 million, growing by 5 to 6 million a year.",
       "In a destination city the patient's language and the staff's language differ at the first desk, and that is where the medical history is lost.",
       "Low literacy compounds it: a form in any language is a wall; a kind voice in your own language is not.",
       "Hospitals cope with ad-hoc interpreters, relatives, or gestures. None of it is recorded, none of it reaches the doctor in time."],
      kicker="The problem")

# ---------------------------------------------------------------- 3. solution
slide("One voice-first visit, from reception to pharmacy",
      "Sollunga is a web app a hospital runs on its own network. A patient speaks in their language; the staff read and work in English; one shared record follows the patient through the visit.",
      ["<b>Reception.</b> The tablet greets the patient and listens. They say their language, tell their story in their own words (English words mixed in are fine), hear it read back, and say yes. Only then does a token exist.",
       "<b>Doctor.</b> Reads the story in English before the patient walks in, with the original underneath and any red-flag words quoted. Calls the patient in; the patient's phone speaks the room number.",
       "<b>Consultation.</b> The doctor's questions are spoken to the patient in their language; the answers come back in English with the recording.",
       "<b>Outcome.</b> The doctor dictates (Wispr Flow or the microphone), it becomes a form, the doctor edits and confirms. Nothing exists until that confirm.",
       "<b>Pharmacy and home.</b> The patient's screen speaks the prescription in their language, one card per medicine with sun and moon icons, slower on request. The pharmacy sees the same prescription under the token."],
      kicker="The solution")

# ---------------------------------------------------------------- 4. why voice
slide("Why voice, and why hands-free",
      ["A spoken story carries what a form drops: the order of events, the words the patient uses, the worry. Doctors read it in thirty seconds.",
       "Many patients cannot read well in any script. Speaking needs no literacy; hearing the plan back needs none either.",
       "A reception tablet with a wall of buttons fails under stress. Sollunga asks one thing at a time, in the patient's language, and listens for the answer. One touch opens the microphone; after that nothing needs touching.",
       "It is turn-taking, not always-on: the screen listens only after it has spoken and stops on silence. In a loud hall a hold-to-speak switch takes over.",
       "Every step reads back before anything is stored, and a Call staff button sits at the bottom of every screen."],
      kicker="Design principle")

# ---------------------------------------------------------------- 5. users
slide("Who uses it",
      ("table", [
          ["User", "Device", "What they do", "What they get"],
          ["Patient (migrant worker, elderly, low literacy)", "Reception tablet or own phone (QR)", "Speaks their language, confirms the read-back, hears the plan", "Understood at the first desk; a prescription they can hear again at home"],
          ["Reception", "Tablet and token board", "Starts the shift with one touch, watches the board, acts on red-flag banners", "Fewer repeat questions, faster registration, no interpreter hunt"],
          ["Doctor", "Desktop with Wispr Flow", "Reads the English story, asks through the phone, dictates and confirms", "History before the patient sits down; a structured record in one dictation"],
          ["Pharmacy", "Desktop", "Sees confirmed prescriptions under the token, taps twice to dispense", "No handwriting, no guessing"],
      ], [60 * mm, 48 * mm, 70 * mm, 70 * mm]),
      "Personas we built the sample stories around: Murugan (Tamil, stomach pain, diabetic), Rahim from Malda (Bengali), Lakshmi from Jayanagar (Kannada), Padma (Telugu, breathless: the red-flag case).",
      kicker="Users")

# ---------------------------------------------------------------- 6. safety
slide("Safety by design",
      ["<b>The app never suggests a diagnosis or a medicine.</b> It transcribes, translates, structures and reads back. Clinical judgement stays with the doctor.",
       "<b>Two gates.</b> The patient's yes creates the token; the doctor's confirm creates the prescription. Nothing is stored before either.",
       "<b>Red flags are quotes, not verdicts.</b> Chest pain, breathlessness, heavy bleeding, fainting and fits in the patient's words put a red banner on reception that says “Not a diagnosis, please look at the patient now”. Negations are skipped, every mention is checked, and the English version of the story is scanned too.",
       "<b>Honest about recognition.</b> Accents and loud halls hurt browser recognition; the read-back catches it, the staff text box is always there, and with a Sarvam key an Indian-accent engine takes over.",
       "<b>Review before confirm.</b> The doctor sees exactly what the patient will hear, and is warned when a medicine has no dose or duration."],
      kicker="Clinical safety")

# ---------------------------------------------------------------- 7. languages
slide("Every scheduled language, keyless by default",
      "All 22 languages of the Eighth Schedule plus English, named in each (Boliye in Hindi, Cheppandi in Telugu, Heli in Kannada, Sollunga in Tamil). A hospital puts its own state's languages first with one setting.",
      ("table", [
          ["", "Keyless (what the judges run)", "With a Sarvam key", "With a Claude key"],
          ["Voice in", "12 languages, browser recognition (Chrome, Edge)", "All 23, Indian accents, Hinglish and Tanglish kept as spoken", "–"],
          ["Voice out", "12 languages, free Google voice (robotic)", "11 natural voices; the rest fall back", "–"],
          ["Intake", "Sample stories filled; free speech kept whole; follow-up questions fill name, age, since", "–", "Ten fields filled from any language, romanized or mixed"],
          ["Doctor's questions", "Shown in English with a note", "–", "Translated and spoken in the patient's language"],
          ["Prescription", "Rule-based parser, fifty common generics", "–", "Opus-class model parses the dictation"],
          ["Text-only languages", "Odia, Assamese, Maithili, Santali, Kashmiri, Sindhi, Dogri, Konkani, Manipuri, Bodo, Sanskrit: native UI, typed or staff types", "Voice in for all of them", "–"],
      ], [34 * mm, 84 * mm, 66 * mm, 64 * mm]),
      ("small", "Every patient-facing string was written by the language model; Tamil and Hindi were read by the team, the other 21 tables await native-speaker review. Urdu, Sindhi and Kashmiri render right-to-left; dates come from ICU locale data; digits in any Indian script are read as numbers."),
      kicker="Pan-India")

# ---------------------------------------------------------------- 8. architecture
slide("How it fits together",
      "<font face='Uni' size='10'>"
      "patient phone / reception tablet ──speech──▶ browser recogniser (keyless) or /api/stt → Sarvam Saaras<br/>"
      "&nbsp;&nbsp;&nbsp;&nbsp;└── text ──▶ /api/intake (Claude, or rules) ──▶ read-back ──▶ /api/visits (token)<br/>"
      "&nbsp;&nbsp;&nbsp;&nbsp;/reception &nbsp;/doctor &nbsp;/pharmacy ◀── poll every 1.5 s ── in-memory store (one record per visit)<br/>"
      "&nbsp;&nbsp;&nbsp;&nbsp;doctor dictates (Wispr Flow or mic) ──▶ /api/prescription ──▶ doctor edits + Confirm ──▶ visit.prescription<br/>"
      "&nbsp;&nbsp;&nbsp;&nbsp;patient phone ◀── /api/tts (Sarvam → Google Cloud → free Google voice) ◀── spoken summary in the patient's language"
      "</font>",
      ["Next.js 16 on Node 22, one container, starts with docker compose up and no .env; every key is optional and the app says which mode it is in.",
       "Hands-free loop on the patient screen: speak, listen until the patient stops (the recogniser's end-of-speech, or a small energy detector on the recorded path), act, speak again.",
       "Every API route validates input, caps sizes and is rate-limited per device; spoken text travels by POST so no patient words sit in URLs or logs; recordings are served by link; security headers and a content-security policy are on.",
       "The record is in memory for the demo and is wiped on restart; a real deployment swaps in Postgres without touching the screens."],
      kicker="Architecture")

# ---------------------------------------------------------------- 9. dependencies
slide("Third-party dependencies: cost and availability risk",
      ("table", [
          ["Dependency", "Used for", "Cost (list prices, checked 30 Nov 2026)", "Availability risk and mitigation"],
          ["Browser speech recognition (Chrome, Edge)", "Patient and doctor voice in, keyless", "Free", "12 Indian languages; accents and noise hurt; no Safari or Firefox; audio processed by Google. Mitigated by read-back, the staff text box and the Sarvam path."],
          ["Sarvam AI: Saaras v4 (speech to text), Bulbul v3 (text to speech)", "Indian-accent recognition in 23 languages with code-mix; natural voices in 11", "₹30 per hour of audio; ₹30 per 10,000 characters (₹3 per 1,000); ₹1,000 free credit", "Single Indian vendor; patient audio leaves the hospital; needs a key. Keyless fallbacks exist for both directions."],
          ["Anthropic Claude (Haiku-class for live speech, Opus-class for the prescription)", "Field extraction, translation, prescription parsing, all languages", ANTHROPIC_PRICE, "Needs a key; patient text leaves the hospital; a rule-based fallback runs the whole flow without it."],
          ["Wispr Flow", "Dictation into any text box on the doctor's desktop and the reception tablet", "Pro $15 per user per month, or $12 on annual billing", "No public API, so Flow is an input layer, not an integration; several Indian languages not officially listed. Every screen works without it."],
          ["Public Google Translate voice (direct call)", "Keyless speech out in 12 languages", "Free", "Unofficial endpoint, robotic, can stop any day; spoken sentences are sent to Google. Sarvam or Google Cloud TTS take over when a key is set."],
          ["Google Cloud Text-to-Speech (optional)", "Natural voices in 11 languages when there is no Sarvam key", "About $4 per million characters (standard voices)", "Needs a key and billing; optional."],
          ["Next.js, Node, Docker; Noto fonts (self-hosted)", "The app", "Free, open source", "None material; the two rare-script fonts ship inside the container."],
      ], [50 * mm, 50 * mm, 62 * mm, 86 * mm]),
      kicker="Dependencies")

# ---------------------------------------------------------------- 10. unit economics
slide("What a visit costs",
      ["<b>Keyless:</b> ₹0 per visit. Browser recognition and the free voice; sample stories for evaluators; rule-based parsing.",
       "<b>With Sarvam:</b> about 3 minutes of patient audio (₹1.50) plus about 1,500 spoken characters of prompts, read-back and summary (₹4.50): roughly ₹6 per visit.",
       "<b>With Claude:</b> one intake call, up to three follow-ups, a few translations and one prescription parse: about 6,000 tokens on Haiku 5.5 (under $0.005) and one 2,000-token call on Opus 5.5 (about $0.02): roughly ₹2 per visit at list prices, mostly the prescription parse.",
       "<b>Wispr Flow:</b> one seat per doctor and one per reception desk, $12 to $15 a month each, independent of patient volume.",
       "<b>Hosting:</b> one small server or a laptop on the hospital network; no database licence in the pilot.",
       "So a 300-visit-a-day OPD runs the full stack for roughly ₹2,000 a day in speech and model calls, or for nothing in keyless mode. That is the difference between a product a district hospital can try tomorrow and one it has to budget for."],
      kicker="Unit economics")

# ---------------------------------------------------------------- 11. market
slide("Market: every OPD where the patient's language is not the desk's",
      ["<b>Addressable (TAM).</b> Outpatient visits in Indian hospitals run into the hundreds of millions a year: government AYUSH facilities alone reported 22 crore OPD visits in 2016-17 (Rajya Sabha), and the new AIIMS network alone saw 1.45 crore OPD consultations in 2025-26. Any visit where the patient and the desk do not share a language, or the patient cannot read the form, is addressable.",
       "<b>Serviceable (SAM).</b> Hospitals in the large migrant-destination cities and industrial belts (Bengaluru, Chennai, Hyderabad, Pune, Mumbai, Surat, the NCR, Kochi, Coimbatore, Tiruppur) and in border districts, where a meaningful share of patients speak another state's language. Our working assumption, to be validated in the pilot, is 15 to 25 percent of OPD visits in these cities.",
       "<b>Obtainable first (SOM).</b> 20 hospitals and clinics in Tamil Nadu and Bengaluru in year one, starting with facilities that already see Hindi-, Odia- and Bengali-speaking workers, then the state health department for district hospitals.",
       "The numbers above are from Census 2011, the Economic Survey 2016-17, a Rajya Sabha reply and a Health Ministry release; the percentage splits are our assumptions and are the first thing the pilot will measure."],
      kicker="Market")

# ---------------------------------------------------------------- 12. business model
slide("Business model",
      ["<b>Free to start.</b> Keyless mode is open source (MIT) and costs nothing; a hospital can run it on a laptop today.",
       "<b>Per-desk subscription.</b> ₹2,000 to ₹5,000 per registration desk per month for the hosted version with Sarvam voices, Indian-accent recognition, the language model, logins, audit log and support.",
       "<b>Speech and model usage at cost plus a margin</b> for high-volume hospitals, so the price scales with visits, not seats.",
       "<b>Enterprise and government.</b> State health departments and hospital chains: on-premise deployment, integration with their hospital information system and ABDM records, priced per facility.",
       "<b>Wispr Flow seats</b> stay the hospital's own subscription; we recommend them for doctors and desks, we do not resell them."],
      kicker="Business model")

# ---------------------------------------------------------------- 13. go to market
slide("Go-to-market",
      ["<b>Pilot first (months 1 to 3).</b> Two hospitals in Bengaluru with a large Tamil- and Hindi-speaking worker population and one in Chennai; one registration desk, one doctor, one pharmacy counter each. We staff the desk ourselves for the first two weeks.",
       "<b>Measure what matters.</b> Registration under three minutes; eight in ten patients can answer the four exit questions (what to take, when, for how long, when to return); red flags acknowledged within two minutes; staff time saved per patient.",
       "<b>Then the channels that already have the hospitals' trust:</b> hospital information system vendors (as an add-on), worker welfare boards and unions, the state health departments' district hospital programmes, and NGOs running clinics for migrant workers.",
       "<b>Language by language.</b> Native-speaker review of each string table with the communities that use them, starting with Odia, Bengali, Hindi and Kannada in Tamil Nadu and Bengaluru.",
       "<b>What we need:</b> two pilot partners, two native reviewers per language, and ₹2 to 3 lakh of speech and model credit for a 3-month pilot."],
      kicker="Go-to-market")

# ---------------------------------------------------------------- 14. wispr flow
slide("Where Wispr Flow fits",
      ["Flow is the keyboard for staff. The doctor puts the cursor in the dictation box and says the outcome; Flow types it, Sollunga turns it into the form, the doctor confirms. Reception can type for a patient the same way.",
       "Flow has no public API, so we treat it as an input layer: everything Flow types could also be typed by hand or spoken into the microphone button beside the box, and the app does not depend on it.",
       "The patient side has its own voice path because it has to work on a shared tablet in a hall, in 23 languages, with no account to sign in to.",
       "What we would ask Wispr for: Tamil, Kannada and Bengali in Flow's language list, and a way for a kiosk to use Flow's recognition without a personal account."],
      kicker="Wispr Flow")

# ---------------------------------------------------------------- 15. what works today
slide("What works today, verified",
      ["The whole visit end to end, keyless, in a browser: Tamil patient to doctor to pharmacy to spoken summary. An automated browser test covers it, plus unit tests for the yes/no words, red flags, age and duration extraction and the dictation parser (63 checks).",
       "Hands-free patient screen with one-touch arming, a kiosk mode that greets the next patient by itself, a visible countdown, idle reset, and a Call staff button on every screen.",
       "23 language tables, voice in and out in 12 of them with no key, right-to-left for three, self-hosted fonts for two rare scripts.",
       "Every API route validates input and is rate-limited; security headers and a content-security policy; the container boots from a clean clone with docker compose up and no .env; a health check is built in.",
       "Not yet verified: a real microphone run on a phone in a hospital hall, the Sarvam and Claude paths against live keys, iOS Safari."],
      kicker="Status")

# ---------------------------------------------------------------- 16. roadmap
slide("Next 90 days",
      ["<b>Weeks 1 to 2:</b> native-speaker review of Tamil, Hindi, Kannada, Bengali and Odia; real-microphone testing in a hall; Sarvam and Claude paths on live keys; iOS Safari.",
       "<b>Weeks 3 to 6:</b> logins per role and an audit log; Postgres instead of memory; recordings on disk with retention; https deployment with the QR pointing at it; a daily spend cap on paid calls.",
       "<b>Weeks 7 to 12:</b> pilot in two hospitals; Bhashini as a second speech engine; printing the token and the prescription summary; a reception view of waiting times; export to the hospital's own system.",
       "<b>Later:</b> ABDM health-record linkage, offline-first tablet, pharmacy stock checks, a home follow-up call in the patient's language."],
      kicker="Roadmap")

# ---------------------------------------------------------------- 17. risks
slide("Risks and how we handle them",
      ("table", [
          ["Risk", "Mitigation"],
          ["A wrong word in a medical instruction (recognition or translation error)", "Read-back before anything is stored; the doctor confirms a visible form; the spoken summary is generated from the confirmed form, not from free text; staff can type."],
          ["Recognition fails in a loud hall or for an accent", "Hold-to-speak switch, staff text box, Sarvam's Indian-accent engine with a key, Call staff on every screen."],
          ["Model-written translations have mistakes", "Native-speaker review per language before any real use; corrections are one-line edits; Tamil and Hindi already read by the team."],
          ["Patient data leaving the hospital (speech and model vendors)", "Keyless mode keeps recognition in the browser; the hospital chooses which vendors to enable; on-premise engines (Bhashini, self-hosted models) on the roadmap; no patient text in URLs or logs."],
          ["No logins in the prototype", "Runs on the hospital network only; role logins and audit log are the first production items."],
          ["A free voice endpoint disappears", "Sarvam and Google Cloud voices take over with a key; the device's own voice is the last fallback."],
          ["Wispr Flow lacks a language", "Flow is an input layer, not a dependency; the microphone button and typing always work."],
      ], [100 * mm, 148 * mm]),
      kicker="Risks")

# ---------------------------------------------------------------- 18. team
slide("Team",
      ["<b>Ganesh Partheeban</b>: product and engineering. Built the app, the language registry, the hands-free loop and the keyless fallbacks.",
       "<b>Swetha Krishnaswamy</b>: patient experience, Tamil review, demo and pilot design.",
       "Both based in Tamil Nadu. We have watched family members sit through exactly the visit Murugan has, and we built the thing we wished the desk had."],
      kicker="Team")

# ---------------------------------------------------------------- 19. honest limits
slide("Honest limits",
      ["Nothing here is medical advice. The doctor's confirm is the only thing that creates a prescription.",
       "No logins yet: anyone on the network who reaches the staff screens can read and change visits. Never enter real patient data on a public instance.",
       "The record is in memory: a restart wipes it and tokens start again at 1. Visits older than a day are dropped.",
       "Keyless, spoken sentences go to Google's free voice and the browser's recogniser; with keys, audio goes to Sarvam and text to Anthropic. A hospital must decide whether that is acceptable or run its own engines.",
       "Model-written strings in 21 languages await native review; the free voice is robotic, especially in Tamil.",
       "Tested with sample stories, unit tests and an automated browser run; not yet in a hospital hall with a real microphone."],
      kicker="Limits")

# ---------------------------------------------------------------- 20. links
slide("Links",
      [f"Code (public, MIT): {REPO}",
       "Run: git clone, docker compose up, open http://localhost:3000. No .env needed; .env.example lists every optional key.",
       "Demo video: YouTube link in the submission form.",
       "Round 1 idea: the same visit, now hands-free and in every scheduled language.",
       "Contact: ganeshpartheeban@gmail.com"],
      kicker="Where to look")

doc = SimpleDocTemplate(str(OUT), pagesize=landscape(A4), leftMargin=18 * mm, rightMargin=18 * mm, topMargin=16 * mm, bottomMargin=16 * mm,
                        title="Sollunga · Round 2 deck", author="Ganesh Partheeban, Swetha Krishnaswamy", subject="Scaler × Wispr Flow hackathon")
doc.build(story, onFirstPage=footer, onLaterPages=footer)
print(f"wrote {OUT} ({OUT.stat().st_size // 1024} KB)")
