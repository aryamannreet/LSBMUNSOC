import "server-only";
import { headers } from "next/headers";

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/** Form field the Turnstile widget fills in. */
export const CAPTCHA_FIELD = "cf-turnstile-response";

export const CAPTCHA_ERROR = "Please complete the verification check and try again.";

/**
 * Verifies a Cloudflare Turnstile token on the server. Requires
 * `TURNSTILE_SECRET_KEY` (server only) and `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
 * (the widget). With no secret configured it passes in development so local
 * work is not blocked, and fails closed everywhere else.
 */
export async function verifyCaptcha(fd: FormData): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return process.env.NODE_ENV !== "production";

  const token = fd.get(CAPTCHA_FIELD);
  if (typeof token !== "string" || token.length === 0 || token.length > 2048) return false;

  const body = new URLSearchParams({ secret, response: token });
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim();
  if (ip) body.set("remoteip", ip);

  try {
    const res = await fetch(VERIFY_URL, {
      method: "POST",
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return false;
    const json = (await res.json()) as { success?: boolean };
    return json.success === true;
  } catch {
    return false;
  }
}
