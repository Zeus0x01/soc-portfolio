/**
 * HTTP smoke test for the deployed app.
 *
 *   $env:BASE_URL="http://localhost:3031"
 *   $env:ADMIN_TEST_EMAIL="..."
 *   $env:ADMIN_TEST_PASSWORD="..."
 *   node scripts/http-smoke.mjs
 *
 * The password is read from the environment and never written to disk.
 */
const base = process.env.BASE_URL ?? "http://localhost:3031";
const email = process.env.ADMIN_TEST_EMAIL;
const password = process.env.ADMIN_TEST_PASSWORD;

if (!email || !password) {
  console.error("Set ADMIN_TEST_EMAIL and ADMIN_TEST_PASSWORD.");
  process.exit(1);
}

let failures = 0;

function check(name, condition, detail = "") {
  if (condition) {
    console.log(`ok   ${name}`);
  } else {
    failures += 1;
    console.error(`FAIL ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

async function text(path, options) {
  const response = await fetch(base + path, options);
  return { response, body: await response.text() };
}

async function waitForHealth() {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    try {
      const response = await fetch(base + "/api/health");
      if (response.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error("The server did not become healthy.");
}

async function main() {
  await waitForHealth();
  console.log(`server ${base}`);

  const home = await text("/");
  check("GET /", home.response.status === 200);
  check("home renders the profile", home.body.includes("SOC Analyst"));

  const blog = await text("/blog");
  check("GET /blog", blog.response.status === 200);
  check(
    "blog lists a migrated note",
    blog.body.includes("Windows Threat Investigation Methodology"),
  );

  const article = await text(
    "/blog/windows-investigation/windows-investigation-methodology-ch1-7",
  );
  check("GET a migrated article", article.response.status === 200);
  check(
    "article body renders headings",
    article.body.includes("How to Use This Book Under Pressure"),
  );

  const sitemap = await text("/sitemap.xml");
  check("GET /sitemap.xml", sitemap.response.status === 200);
  check(
    "sitemap includes the article",
    sitemap.body.includes(
      "/blog/windows-investigation/windows-investigation-methodology-ch1-7",
    ),
  );

  const search = await text("/search-index.json");
  check("GET /search-index.json", search.response.status === 200);
  const rows = JSON.parse(search.body);
  check("search index is populated", Array.isArray(rows) && rows.length >= 2);

  const loginPage = await text("/admin/login");
  check("GET /admin/login", loginPage.response.status === 200);
  check("login form renders", loginPage.body.includes("sign in"));

  const unauthenticated = await text("/admin", { redirect: "manual" });
  check(
    "GET /admin without a session redirects",
    unauthenticated.response.status === 307 ||
      unauthenticated.response.status === 302,
    String(unauthenticated.response.status),
  );

  const signIn = await fetch(base + "/api/auth/sign-in/email", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const signInBody = await signIn.text();
  check("POST /api/auth/sign-in/email", signIn.ok, `${signIn.status} ${signInBody.slice(0, 200)}`);

  const cookie = signIn.headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");
  check("sign-in sets a session cookie", cookie.length > 0);

  const admin = await text("/admin", {
    redirect: "manual",
    headers: { cookie },
  });
  check("GET /admin with a session", admin.response.status === 200);
  check("dashboard renders", admin.body.includes("dashboard"));

  const posts = await text("/admin/posts", {
    redirect: "manual",
    headers: { cookie },
  });
  check("GET /admin/posts", posts.response.status === 200);
  check(
    "notes list renders the migrated post",
    posts.body.includes("Windows Threat Investigation Methodology"),
  );

  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9ZQmcAAAAASUVORK5CYII=",
    "base64",
  );
  const form = new FormData();
  form.append("file", new Blob([png], { type: "image/png" }), "pixel.png");

  const upload = await fetch(base + "/api/admin/media/upload", {
    method: "POST",
    headers: { cookie },
    body: form,
  });
  const uploadBody = await upload.text();
  check("POST /api/admin/media/upload", upload.ok, `${upload.status} ${uploadBody.slice(0, 200)}`);

  let uploaded = null;
  try {
    uploaded = JSON.parse(uploadBody);
  } catch {
    // handled by the check below
  }

  check("upload returns a url", Boolean(uploaded?.url), uploadBody.slice(0, 200));

  if (uploaded?.url) {
    const media = await fetch(base + uploaded.url);
    check("GET an uploaded file", media.status === 200);
    check(
      "uploaded file keeps its content type",
      media.headers.get("content-type") === "image/png",
    );
  }

  const signOut = await fetch(base + "/api/auth/sign-out", {
    method: "POST",
    headers: { cookie, "content-type": "application/json" },
    body: "{}",
  });
  check("POST /api/auth/sign-out", signOut.ok, String(signOut.status));

  const clearedCookies = signOut.headers.getSetCookie();
  check(
    "sign-out clears the session cookie",
    clearedCookies.some(
      (value) =>
        /session_token=;/.test(value) ||
        /session_token=.*Max-Age=0/i.test(value),
    ),
    clearedCookies.join(" | ").slice(0, 300),
  );

  const afterSignOut = await text("/admin", {
    redirect: "manual",
    headers: { cookie: "" },
  });
  check(
    "GET /admin after sign-out redirects",
    afterSignOut.response.status === 307 ||
      afterSignOut.response.status === 302,
    String(afterSignOut.response.status),
  );

  if (failures > 0) {
    console.error(`\n${failures} check(s) failed.`);
    process.exit(1);
  }

  console.log("\nall checks passed");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
