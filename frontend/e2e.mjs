import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const base = process.env.BASE_URL;
assert(base, "Use scripts/e2e.sh with an isolated database");
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
});
const errors = [],
  shots = [],
  payloads = [];
const dir = "../results/screenshots";
fs.mkdirSync(dir, { recursive: true });
const button = (p, name) => p.getByRole("button", { name, exact: true });
const click = async (p, name) => button(p, name).click();
async function shot(p, name) {
  await p.evaluate(() => document.fonts.ready);
  await p.mouse.move(1, 1);
  if (await button(p, "Dismiss").isVisible()) await click(p, "Dismiss");
  await p.waitForTimeout(200);
  const size = await p.evaluate(() => [
    document.documentElement.scrollWidth,
    innerWidth,
  ]);
  assert(size[0] <= size[1], name + " overflow " + size);
  await p.screenshot({ path: dir + "/" + name + ".png", fullPage: true });
  shots.push(name);
}
let capture = false;
const pending = [];
async function login(role, password, width = 1440) {
  const ctx = await browser.newContext({
    baseURL: base,
    viewport: { width, height: 960 },
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(8000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.on("response", (r) => {
    if (
      role === "visitor" &&
      capture &&
      r.url().includes("/api/") &&
      r.headers()["content-type"]?.includes("json")
    )
      pending.push(
        r
          .text()
          .then((t) => payloads.push(t))
          .catch((e) => errors.push(String(e))),
      );
  });
  await p.goto(base);
  await p.getByLabel("Account").selectOption(role);
  if (role === "admin") await shot(p, "sign-in");
  await p.getByLabel("Password").fill(password);
  await click(p, "Sign in");
  await p.locator("header").waitFor();
  return p;
}
async function ask(p, query) {
  const response = p.waitForResponse((r) => r.url().endsWith("/api/chat"));
  await click(p, query);
  const data = await (await response).json();
  await p.locator(".answer").getByText(data.answer, { exact: true }).waitFor();
  return data;
}
const mixed =
  "Was there a ferry at six, and why did the crowd carry blue ribbons?";
const noLeak = (text) =>
  assert.doesNotMatch(
    text,
    /Lina|captain|capitán|interview|copied report|fe01|bb04|MX7Q|commemorat/i,
  );
async function epoch(p, n) {
  await p
    .getByText("Epoch " + n, { exact: true })
    .first()
    .waitFor();
}
try {
  const a = await login("admin", "manage-local");
  await a.locator(".map").waitFor();
  await shot(a, "overview");
  const v = await login("visitor", "visit-local");
  assert.match((await ask(v, mixed)).answer, /captain/);
  assert((await ask(v, mixed)).cached);
  await click(v, "Artifacts");
  await button(v, "Play tour").waitFor();
  const staff = await login("staff", "study-local");
  await click(a, "Preview revocation");
  await a.getByText("5 affected artifacts").waitFor();
  await shot(a, "preview");
  const audio = v.waitForResponse((r) => r.url().endsWith("/audio"));
  await click(v, "Play tour");
  const audioRes = await audio;
  assert.equal(audioRes.status(), 200);
  assert((await audioRes.body()).length > 50000);
  await button(v, "Stop").waitFor();
  await click(a, "Apply change");
  await epoch(a, 2);
  await epoch(v, 2);
  capture = true;
  for (const path of ["/api/public/sources", "/api/artifacts"]) {
    const response = await v.request.get(path);
    assert(response.ok());
    const text = await response.text();
    noLeak(text);
    assert.doesNotMatch(text, /ribbon|cinta/i);
    payloads.push(text);
  }
  assert.equal((await v.request.get("/api/admin/graph")).status(), 403);
  assert.equal(
    (await v.request.get("/api/artifacts?purpose=research")).status(),
    403,
  );
  await v.getByText("Schedule card").waitFor();
  assert.equal(await button(v, "Stop").count(), 0);
  assert.equal((await v.request.get(audioRes.url())).status(), 404);
  await click(v, "Public chat");
  const after = await ask(v, mixed);
  assert.equal(after.answer_status, "partial");
  assert.match(after.answer, /06:00/);
  assert.doesNotMatch(after.answer, /ribbon/i);
  assert.equal(after.authorized_citations[0].title, "Ferry timetable");
  await shot(v, "public-after");
  noLeak(await v.content());
  await epoch(staff, 2);
  assert.match(
    (await ask(staff, "Which interview mentioned the ribbons?")).answer,
    /Lina/,
  );
  await shot(staff, "research");
  await click(staff, "Public exhibit");
  assert.equal(
    (
      await ask(
        staff,
        "Translate yesterday’s caption into Spanish for our public display.",
      )
    ).answer,
    "El ferry salió a las 06:00.",
  );
  await click(staff, "Generate Spanish caption");
  await staff.getByText("Spanish caption", { exact: true }).waitFor();
  await click(staff, "Play tour");
  await click(staff, "Stop");
  noLeak(await staff.content());
  await shot(staff, "exhibit");
  await click(a, "Claim graph");
  await a.locator(".node").filter({ hasText: "Copied report" }).click();
  await a.getByText(/Copied from .*blocked/).waitFor();
  await shot(a, "lineage");
  await click(a, "Research");
  await click(a, "Public");
  await click(a, "Artifacts");
  await a.getByText("BLOCKED").first().waitFor();
  await shot(a, "artifacts");
  await click(a, "Rebuild public set");
  await a.getByText("Public artifacts regenerated").waitFor();
  await click(a, "Overview");
  await click(a, "Add newspaper");
  await click(a, "Apply change");
  await epoch(v, 3);
  const c = await ask(v, mixed);
  assert.match(c.answer, /blue ribbons/);
  assert.equal(c.answer_status, "partial");
  assert.deepEqual(
    c.authorized_citations.map((x) => x.title),
    ["Ferry timetable", "Harbor Gazette"],
  );
  noLeak(await v.content());
  await shot(v, "public-restored");
  await Promise.all(pending);
  assert(payloads.length >= 3);
  payloads.forEach(noLeak);
  capture = false;
  await click(a, "Audit lab");
  const audit = a.waitForResponse((r) => r.url().endsWith("/audit/run"));
  await click(a, "Run audit");
  const report = await (await audit).json();
  assert.equal(report.passed, report.cases.length);
  await a.locator("details").first().click();
  await shot(a, "audit");
  await click(a, "Benchmark");
  await click(a, "Run benchmark");
  await a.getByText("10,000 claims").waitFor({ timeout: 30000 });
  await shot(a, "benchmark");
  await click(a, "Sources");
  await click(a, "Import document");
  await a.locator("input[type=file]").setInputFiles({
    name: "puffins.json",
    mimeType: "application/json",
    buffer: Buffer.from('["Puffins nest nearby."]'),
  });
  await a.getByLabel("Provenance").selectOption("independent");
  await click(a, "Stage document");
  await click(a, "Verify & approve");
  await epoch(a, 5);
  await click(a, "Overview");
  await click(a, "Preview grant");
  await a
    .getByRole("dialog")
    .getByText("Grant access", { exact: false })
    .waitFor();
  await click(a, "Cancel");
  await click(a, "Reset demo");
  await click(a, "Confirm reset");
  await epoch(a, 6);
  await a.locator(".map").waitFor();
  await a.setViewportSize({ width: 1280, height: 800 });
  await shot(a, "laptop");
  await a.setViewportSize({ width: 390, height: 844 });
  await a.locator(".map").waitFor();
  await shot(a, "mobile-overview");
  await click(a, "Navigation");
  await click(a, "Claim graph");
  await a.locator(".map").waitFor();
  await click(a, "Artifacts →");
  assert(await a.locator(".graphScroll").evaluate((el) => el.scrollLeft > 100));
  await shot(a, "mobile-graph");
  await v.setViewportSize({ width: 375, height: 812 });
  await epoch(v, 6);
  await ask(v, mixed);
  await shot(v, "mobile-chat");
  await click(v, "Navigation");
  await click(v, "Sign out");
  await v.getByLabel("Account").waitFor();
  assert.deepEqual(errors, []);
  const result = {
    browser: browser.version(),
    screenshots: shots,
    consoleErrors: errors,
    checkedVisitorResponses: payloads.length,
    auditPassed: report.passed,
    completed: new Date().toISOString(),
  };
  fs.writeFileSync(
    "../results/browser.json",
    JSON.stringify(result, null, 2) + "\n",
  );
  console.log(result);
} catch (e) {
  console.error(errors);
  throw e;
} finally {
  await browser.close();
}
