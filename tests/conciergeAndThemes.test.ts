import test from "node:test";
import assert from "node:assert/strict";
import { THEMES_2026, getThemeById } from "../src/lib/themes2026";
import {
  checkAndConsumeChatLimit,
  isGeminiInCooldown,
  markGeminiQuotaCooldown,
  resetGeminiQuotaCooldown,
} from "../src/lib/chatRateLimit";
import { askKikiConcierge } from "../src/lib/kikiConcierge";

test("THEMES_2026 exposes 13 unique themes including daylight light mode with valid metadata", () => {
  assert.equal(THEMES_2026.length, 13);
  const ids = new Set(THEMES_2026.map((t) => t.id));
  assert.equal(ids.size, 13);
  assert.equal(getThemeById("daylight").id, "daylight");
  for (const t of THEMES_2026) {
    assert.ok(t.easterEgg.icon.length > 0);
    assert.ok(t.easterEgg.labelTr.length > 0);
    assert.ok(t.easterEgg.secretTr.length > 10);
  }
  assert.equal(getThemeById("dune").id, "dune");
  assert.equal(getThemeById("non-existent-theme").id, "obsidian");
  assert.equal(getThemeById(null).id, "obsidian");
});

test("checkAndConsumeChatLimit enforces 15 req/min burst guard without daily caps and supports quota cooldown", () => {
  const key = `test-user-${Date.now()}`;
  for (let i = 0; i < 15; i++) {
    const res = checkAndConsumeChatLimit(key);
    assert.equal(res.allowed, true);
  }
  const sixteenth = checkAndConsumeChatLimit(key);
  assert.equal(sixteenth.allowed, false);
  assert.equal(sixteenth.reason, "user_minute");

  resetGeminiQuotaCooldown();
  assert.equal(isGeminiInCooldown(), false);
  markGeminiQuotaCooldown(60_000);
  assert.equal(isGeminiInCooldown(), true);
  resetGeminiQuotaCooldown();
  assert.equal(isGeminiInCooldown(), false);
});

test("askKikiConcierge answers theme, games/casino, pricing, QR, and 2025 archive intents", () => {
  const ctx = {
    language: "tr" as const,
    isAuthenticated: true,
    isAdmin: false,
    enrolled: true,
    totalAmount: 2500,
    enrolledCount: 12,
    gamesPrizeTitle: "Büyük Ödül 2027",
  };

  const themeReply = askKikiConcierge("Dune teması yap", ctx);
  assert.deepEqual(themeReply.themeAction, { type: "set_theme", themeId: "dune" });

  const pickerReply = askKikiConcierge("Başka tema nasıl seçebilirim", ctx);
  assert.equal(pickerReply.themeAction?.type, "open_picker");

  const gamesReply = askKikiConcierge("Oyunlar ve rulet nasıl oynanır?", ctx);
  assert.match(gamesReply.text, /Canlı Masa|Rulet/);
  assert.ok(gamesReply.links?.some((l) => l.href === "/games?tab=casino"));

  const archiveReply = askKikiConcierge("2025 eski hesaplar nerede?", ctx);
  assert.ok(archiveReply.links?.some((l) => l.href === "/2025"));

  const fortuneReply = askKikiConcierge("2027 yeni yıl mesajım nerede?", ctx);
  assert.ok(fortuneReply.links?.some((l) => l.href === "/fortune"));

  // Concierge prose must refer to sections naturally without raw /path jargon
  const queries = [
    "Site nasıl işliyor?",
    "IBAN nerede ödeme nasıl?",
    "QR giriş kartım nerede?",
    "Ev açık adres nerede?",
    "Oyunlar ve ödül nedir?",
    "Gizli görev nasıl işler?",
    "İddia borsası nedir?",
    "DJ sırası ve program",
    "Yemek ve içecek var mı?",
    "Ne giyeyim?",
    "İlan panosu ve fotoğraflar",
    "Secret Santa hediye çekilişi",
    "Canlı TV ekranı ne?",
    "2025 arşivi nerede?",
    "2027 yeni yıl mesajım",
  ];
  for (const q of queries) {
    const r = askKikiConcierge(q, ctx);
    assert.equal(
      /\/(games|enroll|ticket|social|lineup|playground|live-screen|register|2025|admin|fortune)\b/.test(
        r.text
      ),
      false,
      `Found raw route path in concierge prose for query "${q}": ${r.text}`
    );
  }
});
