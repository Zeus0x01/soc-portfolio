import { chromium } from "playwright";

const base = process.env.BASE_URL ?? "http://localhost:3031";
const email = process.env.ADMIN_TEST_EMAIL;
const password = process.env.ADMIN_TEST_PASSWORD;

if (!email || !password) {
  console.error("Set ADMIN_TEST_EMAIL and ADMIN_TEST_PASSWORD.");
  process.exit(1);
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];

page.on("pageerror", (error) => errors.push(String(error)));
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});

let failures = 0;
function check(name, condition, detail = "") {
  if (condition) {
    console.log(`ok   ${name}`);
  } else {
    failures += 1;
    console.error(`FAIL ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

await page.goto(base + "/admin/login", { waitUntil: "networkidle" });
await page.fill("#email", email);
await page.fill("#password", password);
await page.click('button[type="submit"]');
await page.waitForURL("**/admin", { timeout: 20000 });

await page.goto(base + "/admin/posts/new", { waitUntil: "networkidle" });
await page.locator(".cm-content").click();
await page.keyboard.type(
  "# Live Preview Heading\n\nSome **bold** text and a [link](https://example.com).\n\n## Second Heading\n\n- one\n- two",
);

await page
  .waitForFunction(
    () =>
      document
        .querySelector(".admin-preview .prose")
        ?.innerText.includes("Live Preview Heading"),
    { timeout: 10000 },
  )
  .catch(() => {});

const data = await page.evaluate(() => ({
  bar: document.querySelector(".admin-editor__bar")?.innerText ?? "",
  toc: document.querySelector(".admin-toc")?.innerText ?? "",
  preview: document.querySelector(".admin-preview .prose")?.innerText ?? "",
  highlightSpans: document.querySelectorAll(".cm-content span").length,
  bold: document.querySelector(".admin-preview .prose strong")?.innerText ?? "",
  link: document
    .querySelector(".admin-preview .prose a")
    ?.getAttribute("href") ?? "",
}));

check("editor reports characters after typing", /\d+ chars/.test(data.bar), data.bar);
check(
  "live preview renders the typed heading",
  data.preview.includes("Live Preview Heading"),
  data.preview.slice(0, 120),
);
check(
  "live preview renders markdown emphasis",
  data.bold === "bold",
  data.bold,
);
check(
  "live preview renders links",
  data.link === "https://example.com",
  data.link,
);
check(
  "table of contents lists both headings",
  data.toc.includes("Live Preview Heading") &&
    data.toc.includes("Second Heading"),
  data.toc,
);
check(
  "markdown syntax is highlighted",
  data.highlightSpans > 0,
  String(data.highlightSpans),
);
check("editor page has no console errors", errors.length === 0, errors.join(" | "));

await browser.close();

if (failures > 0) {
  console.error(`\n${failures} check(s) failed.`);
  process.exit(1);
}

console.log("\nall editor checks passed");
