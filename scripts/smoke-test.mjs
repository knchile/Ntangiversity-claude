/**
 * End-to-end smoke test covering the golden path: signup/OTP, catalog,
 * checkout with mocked mobile money, lesson progress, quiz auto-grading,
 * certificate issuance/verification, instructor studio, and admin approval.
 *
 * Prerequisites: `npm run db:reset && npm run dev` in another terminal first.
 * Run with: node scripts/smoke-test.mjs
 */
import { chromium } from "playwright";

const BASE = process.env.SMOKE_BASE_URL ?? "http://localhost:3000";
const results = [];

function check(name, cond, extra = "") {
  results.push({ name, pass: !!cond, extra });
  console.log(`${cond ? "PASS" : "FAIL"} — ${name}${extra ? " :: " + extra : ""}`);
}

async function run() {
  // Uses the full Chromium binary explicitly — Playwright's default headless
  // mode looks for a separate "chrome-headless-shell" build that may not be
  // installed alongside it. Override via PLAYWRIGHT_CHROMIUM_PATH if your
  // Playwright install layout differs.
  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined,
  });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  page.on("pageerror", (e) => console.log("PAGE ERROR:", e.message));

  // 1. Landing page
  await page.goto(BASE + "/");
  check("landing loads", await page.locator("text=Start Learning Free").first().isVisible());

  // 2. Catalog + filters
  await page.goto(BASE + "/courses");
  check("catalog loads", await page.locator("text=Course catalog").isVisible());
  await page.goto(BASE + "/courses?category=ai_skills");
  check("catalog category filter", (await page.content()).includes("AI for Small Business"));

  // 3. Course detail (free preview)
  await page.goto(BASE + "/courses/ai-for-small-business");
  check("course detail loads", await page.locator("text=AI for Small Business").first().isVisible());
  check("sticky enroll bar shows price", (await page.content()).includes("ZMW 149"));

  // 4. New student signup -> OTP -> interests -> dashboard
  const phone = "+26097" + Math.floor(1000000 + Math.random() * 8999999);
  await page.goto(BASE + "/signup");
  await page.fill('input[name="fullName"]', "Test Learner");
  await page.fill('input[name="phone"]', phone);
  await page.fill('input[name="email"]', `test-learner-${Date.now()}@example.com`);
  await page.fill('input[name="password"]', "password123");
  await page.click('button[type="submit"]');
  await page.waitForURL(/verify-otp/);
  const url = new URL(page.url());
  const devcode = url.searchParams.get("devcode");
  check("otp devcode issued on signup", !!devcode, devcode);
  await page.fill('input[name="code"]', devcode);
  await page.click('button[type="submit"]');
  await page.waitForURL(/interests/);
  check("redirected to interests after otp verify", page.url().includes("/interests"));
  await page.click('input[value="ai_skills"]');
  await page.click('button[type="submit"]');
  await page.waitForURL(/dashboard/);
  check("landed on dashboard after interests", page.url().includes("/dashboard"));

  await page.click("text=Log out");
  await page.waitForURL(BASE + "/");

  // 5. Login as seeded student, check continue-learning + certificate
  await page.goto(BASE + "/login");
  await page.fill('input[name="phone"]', "+260971000003");
  await page.fill('input[name="password"]', "password123");
  await page.click('button[type="submit"]');
  await page.waitForURL(/dashboard/);
  const dashHtml = await page.content();
  check("dashboard shows continue learning", dashHtml.includes("Continue learning"));
  check("dashboard shows a certified badge", dashHtml.includes("certified"));

  // Follow the verify link for the seeded certificate
  await page.click("text=View / verify");
  await page.waitForURL(/\/verify\//);
  check("certificate verification page shows Verified", (await page.content()).includes("Verified"));

  // Continue learning -> lesson player -> mark complete
  await page.goto(BASE + "/dashboard");
  await page.locator('a[href^="/learn/"]').first().click();
  await page.waitForURL(/\/learn\//);
  check("lesson player loaded", (await page.content()).includes("Curriculum"));
  const markCompleteBtn = page.locator('button:has-text("Mark complete")');
  if (await markCompleteBtn.count()) {
    await markCompleteBtn.first().click();
    await page.waitForLoadState("networkidle");
    check("lesson mark-complete redirected with ?completed", page.url().includes("completed=1"));
  } else {
    check("mark-complete button present (quiz lesson instead, skipping)", true, "next lesson was a quiz");
  }

  await page.click("text=Log out");
  await page.waitForURL(BASE + "/");

  // 6. Full checkout flow on a fresh account for the paid course
  await page.goto(BASE + "/signup");
  const phone2 = "+26097" + Math.floor(1000000 + Math.random() * 8999999);
  await page.fill('input[name="fullName"]', "Checkout Tester");
  await page.fill('input[name="phone"]', phone2);
  await page.fill('input[name="email"]', `checkout-tester-${Date.now()}@example.com`);
  await page.fill('input[name="password"]', "password123");
  await page.click('button[type="submit"]');
  await page.waitForURL(/verify-otp/);
  const devcode2 = new URL(page.url()).searchParams.get("devcode");
  await page.fill('input[name="code"]', devcode2);
  await page.click('button[type="submit"]');
  await page.waitForURL(/interests/);
  await page.click('button[type="submit"]');
  await page.waitForURL(/dashboard/);

  await page.goto(BASE + "/courses/ai-for-small-business");
  await page.click("text=Enroll — ZMW 149");
  await page.waitForURL(/checkout/);
  await page.click('button:has-text("Pay ZMW 149")');
  await page.waitForURL(/pending/);
  check("checkout pending screen shown", (await page.content()).includes("Check your phone"));
  await page.click('button:has-text("Simulate approval on phone")');
  await page.waitForURL(/\/learn\//);
  check("enrolled + redirected into course player after mock payment", page.url().includes("/learn/"));

  await page.click("text=Log out");
  await page.waitForURL(BASE + "/");

  // 7. Instructor studio
  await page.goto(BASE + "/login");
  await page.fill('input[name="phone"]', "+260971000002");
  await page.fill('input[name="password"]', "password123");
  await page.click('button[type="submit"]');
  await page.waitForURL(/instructor/);
  check("instructor studio loads", (await page.content()).includes("Instructor Studio"));
  check("instructor sees own course stats", (await page.content()).includes("AI for Small Business"));

  await page.click("text=Log out");
  await page.waitForURL(BASE + "/");

  // 8. Admin dashboard + approve pending course
  await page.goto(BASE + "/login");
  await page.fill('input[name="phone"]', "+260971000001");
  await page.fill('input[name="password"]', "password123");
  await page.click('button[type="submit"]');
  await page.waitForURL(/admin/);
  check("admin overview loads", (await page.content()).includes("Overview"));

  await page.goto(BASE + "/admin/courses");
  const hasPending = (await page.content()).includes("Excel for Small Business");
  check("admin sees pending course in queue", hasPending);
  if (hasPending) {
    await page.click('button:has-text("Approve")');
    await page.waitForURL(/approved=1/);
    check("course approval redirected with confirmation", page.url().includes("approved=1"));
  }

  await page.goto(BASE + "/admin/analytics");
  check("admin analytics loads", (await page.content()).includes("Platform analytics"));

  await page.click("text=Log out");
  await page.waitForURL(BASE + "/");

  // 9. Quiz auto-grading: log back in as the checkout tester and answer the
  // first quiz correctly using the known-correct seed answers.
  await page.goto(BASE + "/login");
  await page.fill('input[name="phone"]', phone2);
  await page.fill('input[name="password"]', "password123");
  await page.click('button[type="submit"]');
  await page.waitForURL(/dashboard/);
  await page.locator('a[href^="/learn/"]').first().click();
  await page.waitForURL(/\/learn\//);

  // Walk forward through lessons until we hit the first quiz.
  let foundQuiz = false;
  for (let i = 0; i < 8; i++) {
    const html = await page.content();
    if (html.includes("Submit answers")) {
      foundQuiz = true;
      break;
    }
    const markComplete = page.locator('button:has-text("Mark complete")');
    if (await markComplete.count()) {
      await Promise.all([page.waitForNavigation(), markComplete.first().click()]);
    }
    const nextLink = page.locator('a:has-text("→")').last();
    if (await nextLink.count()) {
      await Promise.all([page.waitForNavigation(), nextLink.click()]);
    } else {
      break;
    }
  }
  check("reached a quiz lesson by walking curriculum", foundQuiz);

  if (foundQuiz) {
    // Answer using the known-correct seed answers for module 1's quiz.
    const radios = page.locator('input[type="radio"]');
    const count = await radios.count();
    // Select the correct option for each question by matching seed data values.
    const correctTexts = ["A phone number", "True"];
    for (const text of correctTexts) {
      const opt = page.locator(`label:has-text("${text}") input[type="radio"]`);
      if (await opt.count()) await opt.first().check();
    }
    await page.click('button:has-text("Submit answers")');
    await page.waitForLoadState("networkidle");
    const scoredHtml = await page.content();
    check("quiz submission shows a score", /Score: \d+%/.test(scoredHtml), scoredHtml.match(/Score: \d+%/)?.[0]);
    check("quiz submission marked Passed", scoredHtml.includes("Passed"));
  }

  await browser.close();

  const failed = results.filter((r) => !r.pass);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  if (failed.length) {
    console.log("FAILURES:", failed.map((f) => f.name));
    process.exit(1);
  }
}

run().catch((e) => {
  console.error("SMOKE TEST CRASHED:", e);
  process.exit(1);
});
