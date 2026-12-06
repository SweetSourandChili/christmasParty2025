import test from "node:test";
import assert from "node:assert/strict";
import { isUrgentWallMessage, mergeLiveMessages } from "../src/lib/liveScreenFeed";

test("isUrgentWallMessage flags room callouts, spills, and announcement/live tags", () => {
  assert.equal(isUrgentWallMessage("Mutfakta bardak kırıldı, peçete lazım!"), true);
  assert.equal(isUrgentWallMessage("Ege salona gel oyun başlıyor"), true);
  assert.equal(isUrgentWallMessage("Kapıda arkadaşımız var açabilecek kimse var mı"), true);
  assert.equal(isUrgentWallMessage("Gece başlıyor", "announcement"), true);
  assert.equal(isUrgentWallMessage("Canlı yayın", "live"), true);

  assert.equal(isUrgentWallMessage("Eğlence çok iyi gidiyor herkes pistte"), false);
  assert.equal(isUrgentWallMessage("Müzik listesi harika olmuş", "hype"), false);
});

test("mergeLiveMessages combines wall messages and board notes newest-first with recency flags", () => {
  const nowMs = Date.parse("2026-12-31T23:30:00+03:00");
  const merged = mergeLiveMessages(
    [
      {
        id: "w1",
        content: "Bardak kırıldı, salona süpürge getirir misiniz?",
        tag: "general",
        authorName: "Selin",
        createdAt: "2026-12-31T23:26:00+03:00",
      },
      {
        id: "w2",
        content: "   ",
        tag: "general",
        authorName: "Empty",
        createdAt: "2026-12-31T23:28:00+03:00",
      },
    ],
    [
      {
        id: "b1",
        content: "Sucuk kahvaltı lobisi sabah kuruluyor",
        authorName: "Arda",
        createdAt: "2026-12-31T21:00:00+03:00",
      },
    ],
    nowMs
  );

  assert.equal(merged.length, 2);
  assert.equal(merged[0].source, "wall");
  assert.equal(merged[0].id, "wall:w1");
  assert.equal(merged[0].isUrgent, true);
  assert.equal(merged[0].isRecent, true);

  assert.equal(merged[1].source, "board");
  assert.equal(merged[1].id, "board:b1");
  assert.equal(merged[1].isUrgent, false);
  assert.equal(merged[1].isRecent, false);
});
