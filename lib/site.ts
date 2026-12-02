export const SITE_NAME = "SOC Notes";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://example.com"
).replace(/\/$/, "");

export const SITE_DESCRIPTION =
  "SOC analyst portfolio and working notes on detection, triage and incident response.";
