// Records the demo visit in a real browser (keyless) and writes the cut list for assemble.sh.
//   node tools/demo-video/record.mjs http://127.0.0.1:3210 out-dir
// The patient "speaks" through the text box (no microphone in a recording); every sentence the
// app speaks is logged with its time so assemble.sh can put the app's own Tamil voice into the
// final video at the right moment.
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const BASE = process.argv[2] ?? "http://127.0.0.1:3210";
const OUT = resolve(process.argv[3] ?? "tools/demo-video/out");
mkdirSync(OUT, { recursive: true });
const SIZE = { width: 1280, height: 800 };
const STORY = "என் பேரு முருகன், வயசு முப்பத்தி நாலு. மூணு நாளா வயிறு வலிக்குது, சாப்பிட்டதும் எரியுது. எனக்கு சுகர் இருக்கு, மெட்ஃபார்மின் சாப்பிடறேன். மதுரைல இருந்து வந்து ஹெப்பாள்ல இருக்கேன். ஃபோன் நம்பர் 98400 12345."; // the Murugan sample story, word for word, so the keyless intake fills every field
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const now = () => Date.now();

// PW_CHANNEL=chrome records with the installed Google Chrome (see playwright.config.ts).
const browser = await chromium.launch({
  ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}),
  args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required", "--disable-features=MacAppCodeSignClone"],
});
const mkCtx = () => browser.newContext({ viewport: SIZE, recordVideo: { dir: OUT, size: SIZE }, permissions: ["microphone"] });

const pages = {}; // name → { page, t0 }
const segments = []; // { id, page, start, end, speech: [{ t, text, lang }] }
const speech = []; // every sentence the app showed in its status card, with the time
let seg = null;
const open = async (name, ctx, url) => { const page = await ctx.newPage(); const t0 = now(); await page.goto(url); pages[name] = { page, t0 }; return page; };
const begin = (id, page) => { seg = { id, page, start: now(), end: 0, speech: [] }; };
// The phone spoke while the camera was on a staff screen (confirm, dispense): hear it on the patient cut instead.
const carry = (pred) => { const prev = segments[segments.length - 1]; const i = prev.speech.findIndex((e) => pred(e.text)); if (i >= 0) { const [e] = prev.speech.splice(i, 1); e.t = seg.start; seg.speech.unshift(e); } };
const finish = async (holdMs = 0) => { await sleep(holdMs); seg.end = now(); segments.push(seg); seg = null; };
// Watch the patient's status card: each new text is something the app spoke.
const watchSpeech = (page, lang) => {
  let last = "";
  return setInterval(async () => {
    try {
      const t = (await page.locator('[role="status"] p.text-2xl').first().innerText({ timeout: 200 })).trim();
      if (t && t !== last) { last = t; const e = { t: now(), text: t, lang }; speech.push(e); if (seg) seg.speech.push(e); }
    } catch { /* no card yet */ }
  }, 250);
};
const type = async (page, text) => {
  const box = page.getByRole("textbox").first();
  await box.click();
  await box.pressSequentially(text, { delay: 35 });
  await sleep(600);
  await box.press("Enter");
};

try {
  const patientCtx = await mkCtx();
  const staffCtx = await mkCtx();

  // ---- 1. patient: language, story, read-back, token ----------------------------------
  const patient = await open("patient", patientCtx, `${BASE}/patient`);
  await patient.getByRole("button", { name: /தமிழ்/ }).waitFor();
  await sleep(1500);
  begin("intake", "patient");
  await sleep(1500);
  await patient.getByRole("button", { name: /தமிழ்/ }).click();
  const watcher = watchSpeech(patient, "ta");
  await sleep(4500); // the Tamil intro is spoken
  await type(patient, STORY);
  await patient.locator('div[role="status"]').filter({ hasText: "சரியா" }).waitFor({ timeout: 30000 });
  await sleep(6500); // the read-back is spoken
  await patient.locator("button", { hasText: "✓" }).first().click();
  await patient.locator("p.text-8xl").waitFor({ timeout: 30000 });
  await finish(6000);

  // ---- 2. doctor: card, call in, question --------------------------------------------
  const doctor = await open("doctor", staffCtx, `${BASE}/doctor`);
  const token = (await patient.locator("p.text-8xl").innerText()).trim();
  const row = doctor.locator("aside button", { hasText: new RegExp(`^${token}\\b`) }).first();
  await row.waitFor({ timeout: 20000 });
  begin("doctor", "doctor");
  await sleep(1500);
  await row.click();
  await sleep(5000); // reading the card
  await doctor.getByRole("button", { name: "Call in" }).click();
  await sleep(2500);
  // the patient, off camera, taps "I am with the doctor"
  await patient.getByRole("button", { name: /டாக்டர/ }).click({ timeout: 20000 });
  await sleep(1500);
  const ask = doctor.getByRole("textbox").first();
  await ask.click();
  await ask.pressSequentially("Since when do you have the pain?", { delay: 40 });
  await ask.press("Enter");
  await sleep(2500);
  await type(patient, "மூணு நாளா");
  await doctor.locator("main").filter({ hasText: "மூணு நாளா" }).waitFor({ timeout: 20000 });
  await finish(4000);

  // ---- 3. doctor dictates, reviews, confirms -----------------------------------------
  begin("dictate", "doctor");
  await sleep(1000);
  await doctor.getByRole("button", { name: "use sample dictation" }).click();
  await doctor.locator("main").filter({ hasText: "Will be spoken to the patient" }).waitFor({ timeout: 20000 });
  await sleep(7000); // reading the form and the review box
  await doctor.getByRole("button", { name: "Confirm prescription" }).click();
  await doctor.locator("main").filter({ hasText: "Confirmed. Sent" }).waitFor({ timeout: 20000 });
  await finish(3500);

  // ---- 4. patient summary, then pharmacy ---------------------------------------------
  await patient.locator("p.text-5xl").waitFor({ timeout: 30000 });
  begin("summary", "patient");
  carry((t) => t.startsWith("டாக்டர் சொன்னது") || t.includes("pantoprazole"));
  await sleep(14000); // the Tamil summary is spoken; cards on screen
  await finish(1000);
  const pharmacy = await open("pharmacy", staffCtx, `${BASE}/pharmacy`);
  const card = pharmacy.locator("main .grid > *", { hasText: new RegExp(`^${token}(?!\\d)`) }).first();
  await card.waitFor({ timeout: 20000 });
  begin("pharmacy", "pharmacy");
  await sleep(3500);
  await card.getByRole("button", { name: "Dispensed" }).click();
  await sleep(1500);
  await card.getByRole("button", { name: /Tap again/ }).click();
  await pharmacy.locator("main").filter({ hasText: "Dispensed today" }).waitFor({ timeout: 20000 });
  await finish(2500);
  begin("ready", "patient");
  carry((t) => t.startsWith("உங்கள் மருந்து தயார்"));
  await patient.locator("main").filter({ hasText: "✓" }).waitFor({ timeout: 30000 });
  await finish(4500);
  clearInterval(watcher);

  // ---- 5. reception red flag -----------------------------------------------------------
  const reception = await open("reception", staffCtx, `${BASE}/reception`);
  await reception.locator("main").filter({ hasText: "Waiting" }).waitFor({ timeout: 20000 });
  begin("reception", "reception");
  await sleep(2000);
  await reception.request.post(`${BASE}/api/demo`, { data: { id: "padma" } });
  await reception.getByRole("alert").filter({ hasText: "breathlessness" }).waitFor({ timeout: 20000 });
  await sleep(6000);
  await reception.getByRole("alert").getByRole("button", { name: /Seen/ }).first().click();
  await finish(3000);

  // ---- save -----------------------------------------------------------------------------
  const videos = {};
  for (const [name, { page, t0 }] of Object.entries(pages)) { const p = await page.video()?.path(); videos[name] = { path: p, t0 }; }
  await patientCtx.close();
  await staffCtx.close();
  const cut = segments.map((s) => ({
    id: s.id,
    video: videos[s.page].path,
    offset: (s.start - videos[s.page].t0) / 1000,
    duration: (s.end - s.start) / 1000,
    speech: s.speech.map((e) => ({ at: (e.t - s.start) / 1000, text: e.text, lang: e.lang })),
  }));
  writeFileSync(resolve(OUT, "cuts.json"), JSON.stringify({ base: BASE, cuts: cut }, null, 2));
  console.log(JSON.stringify(cut.map((c) => ({ id: c.id, duration: c.duration, speech: c.speech.length })), null, 1));
} finally {
  await browser.close();
}
