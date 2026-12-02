import { chromium } from "playwright";

const base = process.env.BASE_URL ?? "http://localhost:3031";
const browser = await chromium.launch();
let failures = 0;

function check(name, condition, detail = "") {
  if (condition) {
    console.log(`ok   ${name}`);
  } else {
    failures += 1;
    console.error(`FAIL ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

async function open(contextOptions) {
  const context = await browser.newContext(contextOptions);
  const page = await context.newPage();
  const errors = [];

  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  await page.addInitScript(() => {
    window.__motionSeen = false;
    window.__longTasks = [];
    window.__layoutShifts = 0;

    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          window.__longTasks.push(entry.duration);
        }
      }).observe({ type: "longtask", buffered: true });
    } catch {
      // The browser does not expose long tasks; the other checks still run.
    }

    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) window.__layoutShifts += entry.value;
        }
      }).observe({ type: "layout-shift", buffered: true });
    } catch {
      // The browser does not expose layout shifts; the other checks still run.
    }

    const observer = new MutationObserver((records) => {
      for (const record of records) {
        if (record.type !== "attributes" || record.attributeName !== "style") {
          continue;
        }
        const element = record.target;
        if (!(element instanceof HTMLElement)) continue;
        const style = element.getAttribute("style") ?? "";
        if (/opacity|transform/.test(style)) window.__motionSeen = true;
      }
    });
    observer.observe(document, {
      attributes: true,
      subtree: true,
      attributeFilter: ["style"],
    });
  });

  return { context, page, errors };
}

async function inspect(page, label, errors, { expectPage = false } = {}) {
  await page.waitForTimeout(1900);

  const data = await page.evaluate(() => {
    const hidden = Array.from(document.querySelectorAll("main *"))
      .filter((element) => {
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        return (
          style.opacity === "0" &&
          style.display !== "none" &&
          style.visibility !== "hidden" &&
          rect.width > 0 &&
          rect.height > 0
        );
      })
      .slice(0, 5)
      .map((element) => element.className || element.tagName);

    return {
      width: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      hidden,
      page: Boolean(document.querySelector("main[data-page]")),
      posts: document.querySelectorAll(".post").length,
      prose: document.querySelector(".prose")?.innerText.length ?? 0,
      motionSeen: Boolean(window.__motionSeen),
      maxLongTask: Math.max(0, ...(window.__longTasks ?? [])),
      cls: window.__layoutShifts ?? 0,
      reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
      mobileNavOpen: document
        .querySelector("#mobile-nav")
        ?.getAttribute("data-open"),
    };
  });

  check(
    `${label}: no horizontal overflow`,
    data.scrollWidth <= data.width + 1,
    `${data.scrollWidth} > ${data.width}`,
  );
  check(
    `${label}: no visible element stuck at opacity 0`,
    data.hidden.length === 0,
    data.hidden.join(", "),
  );
  check(`${label}: no console errors`, errors.length === 0, errors.join(" | "));
  check(
    `${label}: no long task over 200ms`,
    data.maxLongTask < 200,
    `${data.maxLongTask.toFixed(1)}ms`,
  );
  check(
    `${label}: layout shift under 0.1`,
    data.cls < 0.1,
    data.cls.toFixed(3),
  );

  if (expectPage) {
    check(`${label}: page motion target exists`, data.page);
  }

  return data;
}

// Desktop surfaces.
{
  const { context, page, errors } = await open({
    viewport: { width: 1440, height: 900 },
  });

  await page.goto(base + "/", { waitUntil: "networkidle" });
  const home = await inspect(page, "desktop home", errors);
  check("desktop home: renders notes", home.posts >= 2, String(home.posts));

  await page.goto(base + "/blog", { waitUntil: "networkidle" });
  const blog = await inspect(page, "desktop blog", errors, { expectPage: true });
  check("desktop blog: lists posts", blog.posts >= 2, String(blog.posts));
  check("desktop blog: page motion ran", blog.motionSeen);

  await page.goto(
    base +
      "/blog/windows-investigation/windows-investigation-methodology-ch1-7",
    { waitUntil: "networkidle" },
  );
  const article = await inspect(page, "desktop article", errors, {
    expectPage: true,
  });
  check("desktop article: body rendered", article.prose > 500, String(article.prose));
  check("desktop article: page motion ran", article.motionSeen);

  await context.close();
}

// Mobile surfaces.
{
  const { context, page, errors } = await open({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 3,
  });

  await page.goto(base + "/", { waitUntil: "networkidle" });
  const home = await inspect(page, "mobile home", errors);
  check("mobile home: renders notes", home.posts >= 2, String(home.posts));

  const toggle = page.locator(".nav-toggle");
  check("mobile: menu button is visible", await toggle.isVisible());
  await toggle.click();
  await page.waitForTimeout(250);
  check(
    "mobile: menu opens",
    (await page.locator("#mobile-nav").getAttribute("data-open")) === "true",
  );
  check(
    "mobile: menu has all links",
    (await page.locator("#mobile-nav a").count()) === 5,
  );
  await page.keyboard.press("Escape");
  await page.waitForTimeout(250);
  check(
    "mobile: Escape closes the menu",
    (await page.locator("#mobile-nav").getAttribute("data-open")) === "false",
  );

  await page.goto(base + "/blog", { waitUntil: "networkidle" });
  const blog = await inspect(page, "mobile blog", errors, { expectPage: true });
  check("mobile blog: lists posts", blog.posts >= 2, String(blog.posts));

  await page.goto(
    base +
      "/blog/windows-investigation/windows-investigation-methodology-ch1-7",
    { waitUntil: "networkidle" },
  );
  const article = await inspect(page, "mobile article", errors, {
    expectPage: true,
  });
  check("mobile article: body rendered", article.prose > 500, String(article.prose));

  await context.close();
}

// Reduced motion must leave everything visible and skip GSAP.
{
  const { context, page, errors } = await open({
    viewport: { width: 1280, height: 800 },
    reducedMotion: "reduce",
  });

  await page.goto(base + "/blog", { waitUntil: "networkidle" });
  const blog = await inspect(page, "reduced motion blog", errors, {
    expectPage: true,
  });
  check("reduced motion: media query is active", blog.reduced);
  check("reduced motion: GSAP did not write motion styles", !blog.motionSeen);

  await context.close();
}

// The admin login is a public page; make sure it fits a phone.
{
  const { context, page, errors } = await open({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 3,
  });

  await page.goto(base + "/admin/login", { waitUntil: "networkidle" });
  await inspect(page, "mobile admin login", errors);
  await context.close();
}

await browser.close();

if (failures > 0) {
  console.error(`\n${failures} check(s) failed.`);
  process.exit(1);
}

console.log("\nall motion and mobile checks passed");
