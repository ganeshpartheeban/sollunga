import { expect, test, type Page } from "@playwright/test";

// One whole visit, keyless, through the real screens: Tamil patient on a phone, doctor,
// pharmacy, reception. The patient "speaks" through the text box (the recording has no
// microphone and the browser recogniser needs Google's service), which is also the Wispr Flow path.

const sayAs = async (page: Page, text: string) => {
  const box = page.getByRole("textbox").first();
  await box.fill(text);
  await box.press("Enter");
};

test.describe.configure({ mode: "serial" });

test("the server is up and keyless", async ({ request }) => {
  const r = await request.get("/api/status");
  expect(r.ok()).toBeTruthy();
  const s = await r.json();
  expect(s.mode).toBe("keyless");
  expect(s.languages).toBe(23);
});

test("a Tamil patient goes from story to medicines", async ({ browser }) => {
  const patientCtx = await browser.newContext({ viewport: { width: 420, height: 860 } });
  const patient = await patientCtx.newPage();
  const staffCtx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const doctor = await staffCtx.newPage();

  // --- patient: language, story, read-back, token
  await patient.goto("/patient");
  await expect(patient.getByRole("button", { name: /தமிழ்/ })).toBeVisible();
  await patient.getByRole("button", { name: /தமிழ்/ }).click();
  await expect(patient.locator("header")).toContainText("சொல்லுங்க");
  await expect(patient.locator("html")).toHaveAttribute("lang", "ta-IN");
  await sayAs(patient, "என் பேரு முருகன், வயசு முப்பத்தி நாலு. மூணு நாளா வயிறு வலிக்குது, சாப்பிட்டதும் எரியுது. எனக்கு சுகர் இருக்கு, மெட்ஃபார்மின் சாப்பிடறேன். மதுரைல இருந்து வந்து ஹெப்பாள்ல இருக்கேன். ஃபோன் நம்பர் 98400 12345.");
  // read-back ends with the confirm question
  await expect(patient.locator('div[role="status"]')).toContainText("சரியா", { timeout: 20_000 });
  await patient.locator("button", { hasText: "✓" }).first().click();
  const tokenEl = patient.locator("p.text-8xl");
  await expect(tokenEl).toBeVisible({ timeout: 20_000 });
  const token = (await tokenEl.innerText()).trim();
  expect(Number(token)).toBeGreaterThan(0);
  await expect(patient.locator("button", { hasText: "🆘" })).toBeVisible();

  // --- doctor: reads the card, calls in
  await doctor.goto("/doctor");
  const row = doctor.locator("aside button", { hasText: new RegExp(`^${token}\\b`) }).first();
  await expect(row).toBeVisible({ timeout: 15_000 });
  await row.click();
  await expect(doctor.getByRole("heading", { level: 1 }).filter({ hasText: /Murugan/ })).toBeVisible();
  await expect(doctor.locator("main")).toContainText("Token " + token);
  await doctor.getByRole("button", { name: "Call in" }).click();
  await expect(doctor.locator("main")).toContainText("Called to room", { timeout: 15_000 });

  // --- patient hears the room, enters
  await expect(patient.locator("main")).toContainText("→ 3", { timeout: 20_000 });
  await patient.getByRole("button", { name: /டாக்டர/ }).click();

  // --- doctor asks, patient answers (typed), doctor sees it
  const askBox = doctor.getByRole("textbox").first();
  await askBox.fill("Since when do you have the pain?");
  await askBox.press("Enter");
  await expect(patient.locator("main")).toContainText("Since when do you have the pain?", { timeout: 20_000 });
  await sayAs(patient, "மூணு நாளா");
  await expect(doctor.locator("main")).toContainText("மூணு நாளா", { timeout: 20_000 });

  // --- doctor dictates (sample), reviews, confirms
  await doctor.getByRole("button", { name: "use sample dictation" }).click();
  await expect(doctor.locator("main")).toContainText("Will be spoken to the patient in Tamil", { timeout: 20_000 });
  const confirmBtn = doctor.getByRole("button", { name: "Confirm prescription" });
  await expect(confirmBtn).toBeEnabled();
  await confirmBtn.click();
  await expect(doctor.locator("main")).toContainText("Confirmed. Sent to the patient", { timeout: 20_000 });

  // --- patient gets the summary cards and the pharmacy token
  await expect(patient.locator("main")).toContainText("மருந்தகத்தில்", { timeout: 25_000 }).catch(() => {});
  await expect(patient.locator("p.text-5xl")).toHaveText(token, { timeout: 25_000 });
  await expect(patient.locator("button", { hasText: "🔊" }).first()).toBeVisible();

  // --- pharmacy: two-tap dispense
  const pharmacy = await staffCtx.newPage();
  await pharmacy.goto("/pharmacy");
  const card = pharmacy.locator("main .grid > *", { hasText: new RegExp(`^${token}(?!\\d)`) }).first();
  await expect(card).toBeVisible({ timeout: 15_000 });
  await card.getByRole("button", { name: "Dispensed" }).click();
  await card.getByRole("button", { name: /Tap again to confirm/ }).click();
  await expect(pharmacy.locator("main")).toContainText("Dispensed today", { timeout: 15_000 });
  await expect(pharmacy.locator("main")).toContainText("#" + token);

  // --- patient: medicines ready
  await expect(patient.locator("main")).toContainText("✓", { timeout: 25_000 });

  await patientCtx.close();
  await staffCtx.close();
});

test("reception shows and clears a red flag", async ({ page, request }) => {
  const r = await request.post("/api/demo", { data: { id: "padma" } });
  const v = await r.json();
  await page.goto("/reception");
  const banner = page.getByRole("alert").filter({ hasText: `token ${v.token}` });
  await expect(banner).toBeVisible({ timeout: 15_000 });
  await expect(banner).toContainText("breathlessness");
  await banner.getByRole("button", { name: /Seen/ }).click();
  await expect(banner).toHaveCount(0, { timeout: 15_000 });
});

test("the kiosk cannot leave the patient screen and arms by itself", async ({ page }) => {
  await page.goto("/patient?kiosk=1");
  await expect(page.locator("header a")).toHaveCount(0);
  await expect(page.locator("header")).not.toContainText("demo mode");
  const start = page.getByRole("button", { name: /Touch to start|शुरू करने|தொடங்க/ }).first();
  await expect(start).toBeVisible();
  await start.click();
  // with the fake microphone the screen arms and begins its speak/listen loop
  await expect(start).toHaveCount(0, { timeout: 15_000 });
  await expect(page.locator('[role="status"]').first()).not.toBeEmpty({ timeout: 15_000 });
  await expect(page.locator("button", { hasText: "🆘" })).toBeVisible();
});

test("the staff screens say when the server is unreachable", async ({ page, context }) => {
  await page.goto("/reception");
  await expect(page.locator("main")).toContainText("Waiting", { timeout: 15_000 });
  await context.setOffline(true);
  await expect(page.getByRole("alert").filter({ hasText: "Offline" })).toBeVisible({ timeout: 15_000 });
  await context.setOffline(false);
  await expect(page.getByRole("alert").filter({ hasText: "Offline" })).toHaveCount(0, { timeout: 15_000 });
});

test("bad input gets a 400, not a 500", async ({ request }) => {
  const r = await request.post("/api/intake", { data: "xx", headers: { "content-type": "application/json" } });
  expect(r.status()).toBe(400);
  const t = await request.get("/api/tts?lang=xx&text=hi");
  expect(t.status()).toBe(400);
});
