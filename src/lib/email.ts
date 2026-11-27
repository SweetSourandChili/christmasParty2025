// Email Service - Production ready with Resend
import prisma from "./prisma";

const VERIFIED_CLUB_FROM = "KIKI ’27 <noreply@kikichristmas.club>";

export function getDefaultEmailFrom(): string {
  const configured = process.env.EMAIL_FROM?.trim();
  if (configured && !configured.includes("onboarding@resend.dev")) {
    return configured;
  }
  return VERIFIED_CLUB_FROM;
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

export function buildWelcomeEmail({
  name,
  siteUrl,
}: {
  name: string;
  siteUrl?: string;
}): { subject: string; html: string; text: string } {
  const cleanName = (name || "Arkadaşım").trim() || "Arkadaşım";
  const firstName = cleanName.split(/\s+/)[0] || cleanName;
  const safeName = escapeEmailHtml(cleanName);
  const safeFirstName = escapeEmailHtml(firstName);
  const baseUrl = (siteUrl || getPublicSiteUrl()).replace(/\/+$/, "");

  const subject = "KIKI ’27 — 31 Aralık Yılbaşı Evi’ne Hoş Geldin ✦";

  const text = [
    `Merhaba ${firstName},`,
    "",
    "KIKI ’27 — 31 Aralık 2026 → 2027 Yılbaşı Evi buluşmasına hoş geldin!",
    "",
    "Kısaca seni neler bekliyor:",
    "1) Tek Ekranda Hızlı Katılım: 500 ₺ ortak ev masrafı + 1.786 ₺ ev payı (25.000 ₺ / 14 kişi, herkes konaklamalı) + isteğe bağlı 400 ₺ hediye çekilişi & KP ödül havuzu.",
    "2) 1.000 KP & Canlı Masa: Avrupa Ruleti, Blackjack 21, 50x Çarkıfelek, İddia Borsası ve Gizli Görevler. Saat 03:00 lideri büyük ödülü kapar.",
    "3) 2027 Yeni Yıl Mesajın: Sana özel mühürlü yeni yıl mesajını aç (1 kez değiştirme hakkın da var).",
    "4) Biletim & QR: Katılımını onaylayınca damgalı biletin ve QR kodun hazır; ödeme onayında açık ev konumu da açılır.",
    "",
    `Katılımını Onayla: ${baseUrl}/enroll`,
    `Siteyi Aç: ${baseUrl}`,
    "",
    "31 Aralık akşamı görüşmek üzere!",
    "— kiki ’27",
  ].join("\n");

  const html = `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeEmailHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#0E0E0D;color:#ECE9E1;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#0E0E0D;padding:28px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#151513;border:1px solid #2D2B27;">
          <!-- Header -->
          <tr>
            <td style="padding:24px 28px;border-bottom:1px solid #2D2B27;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="font-size:22px;font-weight:700;letter-spacing:-0.02em;color:#ECE9E1;">
                    kiki <span style="color:#E52E2D;font-style:italic;">’27</span>
                  </td>
                  <td align="right" style="font-family:'Courier New',monospace;font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#9A968C;">
                    31 ARALIK → 2027
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Hero -->
          <tr>
            <td style="padding:32px 28px 20px 28px;">
              <div style="font-family:'Courier New',monospace;font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#E52E2D;margin-bottom:10px;">
                YILBAŞI EVİ · İSTANBUL
              </div>
              <h1 style="margin:0 0 14px 0;font-size:30px;line-height:1.15;font-weight:700;color:#ECE9E1;">
                Hoş geldin, <span style="color:#FACC15;">${safeFirstName}</span>.
              </h1>
              <p style="margin:0;font-size:15px;line-height:1.6;color:#C8C3B8;">
                Merhaba <strong style="color:#ECE9E1;">${safeName}</strong> — 31 Aralık gecesi 2027’ye hep beraber gireceğimiz yılbaşı evi için hesabın hazır. Geçen seneki gibi sahne stresi yok; güzel yemek, canlı rap, sabaha kadar DJ seti ve tek ekranda şeffaf pay bölüşümü var.
              </p>
            </td>
          </tr>

          <!-- 4 Highlights -->
          <tr>
            <td style="padding:8px 28px 24px 28px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:separate;border-spacing:0 10px;">
                <tr>
                  <td style="padding:14px 16px;background-color:#0E0E0D;border:1px solid #2D2B27;">
                    <div style="font-family:'Courier New',monospace;font-size:11px;color:#E52E2D;text-transform:uppercase;letter-spacing:0.08em;margin-bottom:4px;">
                      01 · TEK EKRANDA HIZLI KATILIM
                    </div>
                    <div style="font-size:14px;line-height:1.5;color:#ECE9E1;">
                      <strong>500 ₺</strong> ortak ev masrafı + <strong>1.786 ₺</strong> ev &amp; konaklama payı (25.000 ₺ / 14 kişi, herkes konaklamalı). Dilersen <strong>400 ₺</strong> Yılbaşı Hediye Çekilişi ve opsiyonel KP Büyük Ödül Havuzu’nu da seçebilirsin.
                    </div>
                  </td>
                </tr>
                <tr>
                  <td style="padding:14px 16px;background-color:#0E0E0D;border:1px solid #2D2B27;">
                    <div style="font-family:'Courier New',monospace;font-size:11px;color:#FACC15;text-transform:uppercase;letter-spacing:0.08em;margin-bottom:4px;">
                      02 · 1.000 KP &amp; CANLI MASA OYUNLARI
                    </div>
                    <div style="font-size:14px;line-height:1.5;color:#ECE9E1;">
                      Girişte hesabında <strong>1.000 KP</strong> hazır. Televizyonla senkronlu <strong>Rulet, Blackjack 21, 50x Çarkıfelek</strong>, İddia Borsası ve Gizli Görevler şimdiden açık — saat 03:00 lideri büyük ödülü kazanır.
                    </div>
                  </td>
                </tr>
                <tr>
                  <td style="padding:14px 16px;background-color:#0E0E0D;border:1px solid #2D2B27;">
                    <div style="font-family:'Courier New',monospace;font-size:11px;color:#E52E2D;text-transform:uppercase;letter-spacing:0.08em;margin-bottom:4px;">
                      03 · 2027 YENİ YIL MESAJIN
                    </div>
                    <div style="font-size:14px;line-height:1.5;color:#ECE9E1;">
                      Sana özel mühürlenmiş 2027 kehanet kartını aç; beğenmezsen bir kez şansını yeniden deneme hakkın da var.
                    </div>
                  </td>
                </tr>
                <tr>
                  <td style="padding:14px 16px;background-color:#0E0E0D;border:1px solid #2D2B27;">
                    <div style="font-family:'Courier New',monospace;font-size:11px;color:#9A968C;text-transform:uppercase;letter-spacing:0.08em;margin-bottom:4px;">
                      04 · BİLETİM &amp; EV KONUMU
                    </div>
                    <div style="font-size:14px;line-height:1.5;color:#ECE9E1;">
                      Katılımını onayladığında damgalı QR biletin ve IBAN bilgileri oluşur; onay tamamlandığında evin açık konumu <strong>Biletim</strong> ekranında açılır.
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- CTAs -->
          <tr>
            <td style="padding:4px 28px 32px 28px;" align="center">
              <table role="presentation" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="background-color:#E52E2D;">
                    <a href="${escapeEmailHtml(baseUrl)}/enroll" style="display:inline-block;padding:14px 26px;font-family:'Courier New',monospace;font-size:13px;font-weight:700;color:#F9F7F2;text-decoration:none;letter-spacing:0.04em;">
                      Katılımını Onayla →
                    </a>
                  </td>
                  <td style="width:12px;"></td>
                  <td style="border:1px solid #ECE9E1;">
                    <a href="${escapeEmailHtml(baseUrl)}" style="display:inline-block;padding:13px 22px;font-family:'Courier New',monospace;font-size:13px;font-weight:600;color:#ECE9E1;text-decoration:none;">
                      Siteye Git
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:18px 28px;border-top:1px solid #2D2B27;background-color:#10100E;font-family:'Courier New',monospace;font-size:11px;color:#9A968C;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td>kiki ’27 · istanbul · 31 aralık → 2027</td>
                  <td align="right">kikichristmas.club</td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, html, text };
}

export async function sendWelcomeEmail({
  to,
  name,
  siteUrl,
}: {
  to: string;
  name: string;
  siteUrl?: string;
}): Promise<{ ok: boolean; id?: string; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const { subject, html, text } = buildWelcomeEmail({ name, siteUrl });
  const from = getDefaultEmailFrom();

  if (!apiKey) {
    if (process.env.NODE_ENV === "development") {
      console.log(`📧 [DEV] Welcome email skipped (no RESEND_API_KEY) for ${to}`);
      return { ok: true, id: "dev-skipped" };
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
        to: [to],
        subject,
        html,
        text,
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

    return { ok: true, id: typeof payload?.id === "string" ? payload.id : undefined };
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
          to: [email],
          subject: "✦ KIKI ’27 doğrulama kodun",
          html: `
            <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 36px 20px; background: #0E0E0D; border: 1px solid #2D2B27; color: #ECE9E1;">
              <div style="text-align: center; margin-bottom: 24px;">
                <h1 style="color: #ECE9E1; font-size: 26px; margin: 0;">kiki <span style="color:#E52E2D;font-style:italic;">’27</span></h1>
              </div>
              
              <div style="background: #151513; padding: 28px; border: 1px solid #2D2B27; text-align: center;">
                <p style="color: #ECE9E1; font-size: 16px; margin: 0 0 18px 0;">Doğrulama kodun:</p>
                
                <div style="background: #0E0E0D; padding: 16px 32px; border: 1px solid #E52E2D; display: inline-block; margin: 8px 0;">
                  <span style="font-size: 34px; font-weight: bold; letter-spacing: 8px; color: #FACC15; font-family: monospace;">${code}</span>
                </div>
                
                <p style="color: #9A968C; font-size: 13px; margin: 18px 0 0 0;">Bu kod 15 dakika geçerlidir.</p>
              </div>
            </div>
          `,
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
