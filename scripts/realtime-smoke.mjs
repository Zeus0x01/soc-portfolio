import { createRealtimeClient } from "@neon/realtime/client";

const base = process.env.BASE_URL ?? "http://localhost:3031";
const email = process.env.ADMIN_TEST_EMAIL;
const password = process.env.ADMIN_TEST_PASSWORD;

if (!email || !password) {
  console.error("Set ADMIN_TEST_EMAIL and ADMIN_TEST_PASSWORD.");
  process.exit(1);
}

if (!process.env.NEON_REALTIME_URL) {
  console.error("Set NEON_REALTIME_URL.");
  process.exit(1);
}

const jar = new Map();

function storeCookies(res) {
  const cookies =
    typeof res.headers.getSetCookie === "function"
      ? res.headers.getSetCookie()
      : [];
  for (const cookie of cookies) {
    const [pair] = cookie.split(";");
    const index = pair.indexOf("=");
    if (index > 0) jar.set(pair.slice(0, index), pair.slice(index + 1));
  }
}

function cookieHeader() {
  return [...jar].map(([key, value]) => `${key}=${value}`).join("; ");
}

const unauth = await fetch(`${base}/api/realtime/posts`);
console.log("realtime route (no session):", unauth.status);

const signIn = await fetch(`${base}/api/auth/sign-in/email`, {
  method: "POST",
  headers: { "Content-Type": "application/json", Origin: base },
  body: JSON.stringify({ email, password }),
});
storeCookies(signIn);
console.log("sign-in:", signIn.status);

const sealedRes = await fetch(`${base}/api/realtime/posts`, {
  headers: { Cookie: cookieHeader() },
});
const sealed = await sealedRes.json();
console.log(
  "realtime route (session):",
  sealedRes.status,
  "keys:",
  Object.keys(sealed).join(", "),
);

if (!sealed.capability) {
  console.log("no sealed capability; stopping");
  process.exit(1);
}

const client = createRealtimeClient({ url: process.env.NEON_REALTIME_URL });
const sub = client.subscribe(sealed);

try {
  await new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error("timeout waiting for a live snapshot")),
      20_000,
    );

    sub.onChange((snapshot) => {
      console.log(
        "realtime state:",
        snapshot.status,
        "rows:",
        snapshot.data?.length ?? "n/a",
      );

      if (snapshot.status === "live") {
        clearTimeout(timer);
        resolve();
      }

      if (snapshot.status === "error") {
        clearTimeout(timer);
        reject(new Error(snapshot.error.message));
      }
    });
  });
} finally {
  sub.unsubscribe();
  client.close();
}

process.exit(0);
