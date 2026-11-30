// Email Service - Production ready with Resend
import prisma from "./prisma";
import { getThemeById, THEMES_2026, ThemeId } from "./themes2026";

const VERIFIED_CLUB_FROM = "Arda · kiki ’27 <merhaba@kikichristmas.club>";

export function getDefaultEmailFrom(): string {
  const configured = process.env.EMAIL_FROM?.trim();
  if (
    configured &&
    !configured.includes("onboarding@resend.dev") &&
    !configured.includes("noreply@")
  ) {
    return configured;
  }
  return VERIFIED_CLUB_FROM;
}

export function getDefaultReplyTo(): string {
  return process.env.EMAIL_REPLY_TO?.trim() || "ardam416@gmail.com";
}

export function getPublicSiteUrl(): string {
  const raw = process.env.NEXTAUTH_URL?.trim();
  if (raw && raw.startsWith("https://") && !raw.includes("localhost")) {
    return raw.replace(/\/+$/, "");
  }
  return "https://kikichristmas.club";
}

export function escapeEmailHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function pickEmailAccent(swatches: [string, string, string], id: ThemeId): string {
  if (id === "winter") return "#1D4D4F";
  if (id === "gta6") return "#E02E8A";
  if (id === "cyberpunk") return "#D92662";
  if (id === "pixel") return "#0284C7";
  if (id === "matrix") return "#15803D";
  return swatches[2] || swatches[1] || "#E52E2D";
}

export function buildWelcomeEmail({
  name,
  siteUrl,
  themeId,
}: {
  name: string;
  siteUrl?: string;
  themeId?: ThemeId;
}): {
  subject: string;
  html: string;
  text: string;
  themeId: ThemeId;
  themeName: string;
} {
  const cleanName = (name || "Arkadaşım").trim() || "Arkadaşım";
  const firstName = cleanName.split(/\s+/)[0] || cleanName;
  const safeName = escapeEmailHtml(cleanName);
  const safeFirstName = escapeEmailHtml(firstName);
  const baseUrl = (siteUrl || getPublicSiteUrl()).replace(/\/+$/, "");

  const pickedTheme = themeId
    ? getThemeById(themeId)
    : THEMES_2026[Math.floor(Math.random() * THEMES_2026.length)];

  const themeName = pickedTheme.nameTr.replace(/\s*\(Varsayılan\)\s*/i, "");
  const safeThemeName = escapeEmailHtml(themeName);
  const safeTagline = escapeEmailHtml(pickedTheme.taglineTr);
  const safeIcon = escapeEmailHtml(pickedTheme.easterEgg.icon);
  const accent = pickEmailAccent(pickedTheme.swatches, pickedTheme.id);

  const subject = `Selam ${firstName}, 31 Aralık için küçük bir not`;

  const text = [
    `Selam ${firstName},`,
    "",
    "31 Aralık gecesi 2027’ye hep beraber gireceğimiz yılbaşı evi için aramıza hoş geldin.",
    "",
    "Geceyi birlikte planlamak, muhabbeti büyütmek ve herkesin kolayca takip edebileceği sıcak bir alan oluşturmak için bu siteyi hazırladık. İçeride şimdiden ufak oyunlar, tahminler, sana özel 2027 yeni yıl mesajın ve akşamın programı hazır.",
    "",
    `Bu mail sana rastgele ${themeName} havasıyla geldi — ama sitede birbirinden farklı ${THEMES_2026.length} tema var. Siteye girip kendi tarzına en yakın tasarımı seçebilir, yerini ayırtıp detaylara göz atabilirsin.`,
    "",
    `Siteye gir ve tasarımını seç: ${baseUrl}`,
    "",
    "31 Aralık akşamı görüşmek üzere,",
    "Arda · kiki ’27",
  ].join("\n");

  // Lightweight stationery HTML (high text ratio, single container, light paper ink) for Gmail Primary Inbox
  const html = `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeEmailHtml(subject)}</title>
</head>
<body style="margin:0;padding:24px 14px;background-color:#FAF9F6;color:#1A1918;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;line-height:1.65;">
  <div style="max-width:560px;margin:0 auto;background-color:#FFFFFF;border:1px solid #E8E4DC;border-top:4px solid ${accent};padding:28px 26px;">
    <div style="font-size:12px;color:#7A756D;margin-bottom:18px;">
      <strong style="color:#1A1918;">kiki ’27</strong> · Yılbaşı Evi · ${safeIcon} ${safeThemeName} baskısı
    </div>

    <p style="margin:0 0 14px 0;font-size:16px;color:#1A1918;">
      Selam <strong>${safeFirstName}</strong>,
    </p>

    <p style="margin:0 0 14px 0;font-size:15px;color:#2E2C29;">
      Merhaba <strong>${safeName}</strong> — 31 Aralık gecesi 2027’ye hep beraber gireceğimiz yılbaşı buluşması için aramıza hoş geldin.
    </p>

    <p style="margin:0 0 16px 0;font-size:15px;color:#2E2C29;">
      Geceyi birlikte planlamak, keyifli vakit geçirmek ve herkesin kolayca takip edebileceği sıcak bir alan kurmak için bu siteyi hazırladık. İçeride şimdiden ufak oyunlar, tahminler, sana özel 2027 yeni yıl mesajın ve akşamın programı seni bekliyor.
    </p>

    <div style="margin:0 0 20px 0;padding:12px 14px;background-color:#FAF8F4;border-left:3px solid ${accent};font-size:14px;color:#2E2C29;">
      <div style="font-weight:600;color:#1A1918;margin-bottom:3px;">
        ${safeIcon} Bugünkü rastgele havan: ${safeThemeName}
      </div>
      <div style="color:#5B5750;font-size:13px;">
        ${safeTagline}. Bu mail sana rastgele bu temayla geldi — ama sitede ${THEMES_2026.length} farklı tema var. Siteye girip kendi tarzına en yakın tasarımı seçebilirsin.
      </div>
    </div>

    <p style="margin:0 0 22px 0;font-size:15px;">
      <a href="${escapeEmailHtml(baseUrl)}" style="color:${accent};font-weight:700;text-decoration:underline;">
        Siteye gir ve tasarımını seç →
      </a>
    </p>

    <p style="margin:0;font-size:14px;color:#5B5750;border-top:1px solid #EFECE5;padding-top:16px;">
      31 Aralık akşamı görüşmek üzere,<br />
      <strong style="color:#1A1918;">Arda · kiki ’27</strong>
    </p>
  </div>
</body>
</html>`;

  return {
    subject,
    html,
    text,
    themeId: pickedTheme.id,
    themeName,
  };
}

export async function sendWelcomeEmail({
  to,
  name,
  siteUrl,
  themeId,
}: {
  to: string;
  name: string;
  siteUrl?: string;
  themeId?: ThemeId;
}): Promise<{
  ok: boolean;
  id?: string;
  themeId?: ThemeId;
  themeName?: string;
  error?: string;
}> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const built = buildWelcomeEmail({ name, siteUrl, themeId });
  const from = getDefaultEmailFrom();
  const replyTo = getDefaultReplyTo();

  if (!apiKey) {
    if (process.env.NODE_ENV === "development") {
      console.log(
        `📧 [DEV] Welcome email skipped (no RESEND_API_KEY) for ${to} [${built.themeName}]`
      );
      return {
        ok: true,
        id: "dev-skipped",
        themeId: built.themeId,
        themeName: built.themeName,
      };
    }
    return { ok: false, error: "RESEND_API_KEY is missing" };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        reply_to: replyTo,
        to: [to],
        subject: built.subject,
        html: built.html,
        text: built.text,
      }),
    });

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const msg =
        typeof payload?.message === "string"
          ? payload.message
          : `Resend HTTP ${response.status}`;
      console.error("Resend welcome email error:", msg, payload);
      return { ok: false, error: msg };
    }

    return {
      ok: true,
      id: typeof payload?.id === "string" ? payload.id : undefined,
      themeId: built.themeId,
      themeName: built.themeName,
    };
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Failed to send welcome email";
    console.error("Failed to send welcome email:", msg);
    return { ok: false, error: msg };
  }
}

export async function generateVerificationCode(): Promise<string> {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function sendVerificationEmail(email: string): Promise<boolean> {
  const code = await generateVerificationCode();
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

  // Store the code in database
  await prisma.verificationCode.create({
    data: {
      email,
      code,
      expiresAt,
    },
  });

  // In development mode, just log the code
  if (process.env.NODE_ENV === "development" && !process.env.RESEND_API_KEY) {
    console.log(`\n📧 Email Verification Code for ${email}: ${code}\n`);
    return true;
  }

  // Production: Use Resend
  if (process.env.RESEND_API_KEY) {
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: getDefaultEmailFrom(),
          reply_to: getDefaultReplyTo(),
          to: [email],
          subject: "KIKI ’27 doğrulama kodun",
          html: `
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 28px 24px; background: #FAF9F6; border: 1px solid #E8E4DC; color: #1A1918;">
              <p style="margin:0 0 12px 0;font-size:15px;">Selam, <strong>kiki ’27</strong> doğrulama kodun aşağıda:</p>
              <div style="background:#FFFFFF;padding:16px 24px;border:1px solid #E52E2D;display:inline-block;margin:8px 0;">
                <span style="font-size:28px;font-weight:bold;letter-spacing:6px;color:#1A1918;font-family:monospace;">${code}</span>
              </div>
              <p style="color:#5B5750;font-size:13px;margin:14px 0 0 0;">Bu kod 15 dakika geçerlidir.</p>
            </div>
          `,
          text: `Selam, kiki '27 doğrulama kodun: ${code} (15 dakika geçerlidir).`,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        console.error("Resend API error:", error);
        return false;
      }

      return true;
    } catch (error) {
      console.error("Failed to send email:", error);
      return false;
    }
  }

  // Fallback: Just log
  console.log(`📧 Verification code for ${email}: ${code}`);
  return true;
}

export async function verifyEmailCode(
  email: string,
  code: string
): Promise<boolean> {
  const validCode = await prisma.verificationCode.findFirst({
    where: {
      email,
      code,
      used: false,
      expiresAt: { gt: new Date() },
    },
  });

  if (validCode) {
    // Mark code as used
    await prisma.verificationCode.update({
      where: { id: validCode.id },
      data: { used: true },
    });
    return true;
  }

  return false;
}
