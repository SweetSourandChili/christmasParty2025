import crypto from "crypto";

const getSecret = () =>
  process.env.NEXTAUTH_SECRET || "kiki-2026-after-hours-fallback-secret";

export function createLinkToken(userId: string): string {
  const exp = Date.now() + 5 * 60 * 1000; // 5 minutes
  const payload = `${userId}.${exp}`;
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("hex");
  return `${payload}.${sig}`;
}

export function verifyLinkToken(token?: string | null): string | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [userId, expStr, sig] = parts;
  const exp = Number(expStr);
  if (!userId || !Number.isFinite(exp) || Date.now() > exp) return null;

  const expected = crypto
    .createHmac("sha256", getSecret())
    .update(`${userId}.${expStr}`)
    .digest("hex");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  return userId;
}
