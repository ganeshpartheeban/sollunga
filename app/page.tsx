import Link from "next/link";
import { StatusPill } from "@/components/ui";
import { LANGS } from "@/lib/langs";

const screens = [
  { href: "/patient", title: "Patient", sub: "Reception tablet or own phone · 22 scheduled languages + English", emoji: "🗣️" },
  { href: "/doctor", title: "Doctor", sub: "Reads the story first, dictates the outcome, confirms", emoji: "🩺" },
  { href: "/pharmacy", title: "Pharmacy", sub: "Sees the confirmed prescription under the token", emoji: "💊" },
  { href: "/reception", title: "Reception board", sub: "Tokens, red-flag banner, QR for phones", emoji: "📋" },
];

const steps = [
  ["Says their language", "The tablet greets the patient and listens. They say “Tamil”, and from then on it talks to them in Tamil: name, age, what's troubling them. They just talk; mixed English words are fine."],
  ["Hears it back", "One sentence: “Murugan, 34, stomach pain three days, sugar patient, correct?” Only after yes does a token exist."],
  ["Doctor reads first", "The card shows the fields in English, the patient's words in English, and the Tamil underneath. Chest pain or breathlessness puts a red banner on reception, quoting the patient."],
  ["Doctor dictates", "“Gastritis, pantoprazole 40 mg once a day before breakfast for seven days, review in a week.” It becomes a form. The doctor edits and confirms."],
  ["They hear the plan", "The patient's phone speaks the prescription in Tamil, one card per medicine with sun and moon icons, and a repeat button. The pharmacy sees the same prescription."],
];

export default function Home() {
  const voice = LANGS.filter((l) => l.voiceIn);
  const textOnly = LANGS.filter((l) => !l.voiceIn);
  return (
    <div className="flex-1">
      <header className="max-w-4xl mx-auto px-4 pt-10 pb-6">
        <div className="flex items-center justify-between">
          <p className="font-semibold tracking-tight">Sollunga <span className="text-stone-400 font-normal">· சொல்லுங்க</span></p>
          <StatusPill />
        </div>
        <h1 className="mt-8 text-4xl sm:text-5xl font-bold tracking-tight text-stone-900">Tell your story once.</h1>
        <p className="mt-4 text-lg text-stone-700 max-w-2xl">
          A hands-free hospital visit for the patient who can&apos;t read the English form. They speak their own language at reception,
          the doctor reads it in English before they walk in, and they leave hearing their prescription in that language.
          The doctor decides everything. The app never suggests a diagnosis or a medicine.
        </p>
        <p className="mt-3 inline-flex flex-wrap gap-2 text-sm">
          <span className="rounded-full bg-white border border-stone-200 px-3 py-1">Text in all 22 scheduled languages + English</span>
          <span className="rounded-full bg-white border border-stone-200 px-3 py-1">Voice in and out in {voice.length} of them with no key, all 23 with a Sarvam key</span>
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/patient" className="rounded-2xl bg-accent text-white px-5 py-3 font-semibold min-h-12 inline-flex items-center">Start as a patient</Link>
          <Link href="/doctor" className="rounded-2xl bg-stone-900 text-white px-5 py-3 font-semibold min-h-12 inline-flex items-center">Open the doctor screen</Link>
          <Link href="/reception" className="rounded-2xl bg-white border border-stone-300 text-stone-900 px-5 py-3 font-semibold min-h-12 inline-flex items-center">Reception board</Link>
          <Link href="/pharmacy" className="rounded-2xl bg-white border border-stone-300 text-stone-900 px-5 py-3 font-semibold min-h-12 inline-flex items-center">Pharmacy</Link>
        </div>
      </header>

      <section className="max-w-4xl mx-auto px-4 py-6 grid sm:grid-cols-2 gap-3">
        {screens.map((s) => (
          <Link key={s.href} href={s.href} className="rounded-2xl bg-white border border-stone-200/70 p-4 hover:border-accent transition">
            <p className="text-2xl">{s.emoji}</p>
            <p className="font-semibold mt-1">{s.title}</p>
            <p className="text-sm text-stone-600">{s.sub}</p>
          </Link>
        ))}
      </section>

      <section className="max-w-4xl mx-auto px-4 py-6">
        <h2 className="text-xl font-semibold">Every scheduled language of India</h2>
        <p className="mt-2 text-stone-700">
          The patient screen is written in all 22 languages of the Eighth Schedule and English. A hospital puts its own state&apos;s
          languages first with one setting; the rest stay a tap away, so a worker from Malda or Madurai is served in Bengaluru.
        </p>
        <p className="mt-4 text-sm text-stone-500">Voice in and out today, with no key, on any Android or Chrome:</p>
        <p className="mt-1 flex flex-wrap gap-2">
          {voice.map((l) => <span key={l.code} lang={l.bcp47} className="px-3 py-1 rounded-xl bg-white border border-stone-200/80">{l.label} <span className="text-xs text-stone-500">{l.english}</span></span>)}
        </p>
        <p className="mt-4 text-sm text-stone-500">Written language today; voice as the speech engines add them (Bhashini and Sarvam already cover several):</p>
        <p className="mt-1 flex flex-wrap gap-2">
          {textOnly.map((l) => <span key={l.code} lang={l.bcp47} className="px-3 py-1 rounded-xl bg-white border border-stone-200/80">{l.label} <span className="text-xs text-stone-500">{l.english}</span></span>)}
        </p>
      </section>

      <section className="max-w-4xl mx-auto px-4 py-6">
        <h2 className="text-xl font-semibold">One visit, three screens</h2>
        <ol className="mt-4 grid gap-3">
          {steps.map(([t, d], i) => (
            <li key={t} className="flex gap-4 rounded-2xl bg-white border border-stone-200/70 p-4">
              <span className="w-8 h-8 shrink-0 rounded-full bg-accent-soft text-stone-900 font-bold flex items-center justify-center">{i + 1}</span>
              <div><p className="font-semibold">{t}</p><p className="text-sm text-stone-600">{d}</p></div>
            </li>
          ))}
        </ol>
      </section>

      <section className="max-w-4xl mx-auto px-4 py-6">
        <h2 className="text-xl font-semibold">How to try it in two minutes</h2>
        <ul className="mt-3 text-stone-700 list-disc pl-5 space-y-1">
          <li>Open <Link href="/patient" className="underline">/patient</Link> in Chrome, tap a language and talk when it says it is listening. Or expand “Sample stories” and tap one (Tamil, Hindi, Kannada, Bengali, Telugu).</li>
          <li>Open <Link href="/doctor" className="underline">/doctor</Link> in another tab. Call the token in, ask a question, dictate the outcome (or use the sample dictation), confirm.</li>
          <li>Back on the patient tab, listen. Then open <Link href="/pharmacy" className="underline">/pharmacy</Link> and tap Dispensed.</li>
        </ul>
        <p className="mt-4 text-sm text-stone-600">
          With Wispr Flow installed, put the cursor in any text box and dictate. Without a language-model key the app still runs:
          sample stories are pre-filled, free speech is kept whole for the doctor, and the dictated prescription is parsed by rules.
          Speech output in the twelve voice languages needs no key. The screen is hands-free: it speaks, listens until you stop, and answers; the first touch only opens the microphone. In a loud hall, switch to hold-to-speak under the panel.
        </p>
      </section>

      <section className="max-w-4xl mx-auto px-4 py-6">
        <h2 className="text-xl font-semibold">Honest limits</h2>
        <ul className="mt-3 text-stone-700 list-disc pl-5 space-y-1">
          <li>Keyless, speech recognition is the browser&apos;s: twelve languages, and accents and a loud hall hurt. With a Sarvam key it runs on an Indian-accent engine in all 23, keeping Hinglish and Tanglish as spoken. Either way every step reads back before anything is stored.</li>
          <li>The free voice is Google Translate&apos;s and sounds robotic, Tamil especially. A Sarvam or Google Cloud key swaps in natural voices.</li>
          <li>The patient-screen text in each language was written by the language model and awaits native-speaker review. Tamil and Hindi have been read by the team.</li>
          <li>The record lives in memory for the demo and is wiped when the container restarts. There are no logins: anyone who can reach the staff screens can read them. A real deployment needs a database, logins per role and audit logs, so never enter real patient data on a public instance.</li>
          <li>Keyless, the spoken sentences go to Google&apos;s free translate voice and the browser&apos;s recogniser (Google) to be heard; with keys, audio goes to Sarvam and text to Anthropic. A hospital must decide whether that is acceptable or run its own engines.</li>
          <li>Nothing here is medical advice. The doctor&apos;s confirm is the only thing that creates a prescription.</li>
        </ul>
      </section>

      <footer className="max-w-4xl mx-auto px-4 py-10 text-sm text-stone-500">
        Built for the Scaler × Wispr Flow “India Runs on Voice” hackathon, Round 2. Healthcare access · Tamil Nadu · for all of India.
      </footer>
    </div>
  );
}
