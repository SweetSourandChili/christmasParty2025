import test from "node:test";
import assert from "node:assert/strict";
import {
  extractTurkishCore10,
  formatDisplayPhone,
  getPhoneLookupVariants,
  isPlaceholderPhone,
  normalizePhone,
} from "../src/lib/phone";
import { mapAuthError } from "../src/lib/authErrors";
import { createLinkToken, verifyLinkToken } from "../src/lib/linkToken";
import {
  ACTIVE_2026_USER_WHERE,
  ACTIVE_GUEST_2026_WHERE,
  DORMANT_2025_USER_WHERE,
  NOT_ARCHIVED_2025_WHERE,
} from "../src/lib/activeUsers2026";

test("phone utilities normalize all Turkish formats and hide OAuth placeholders", () => {
  assert.equal(isPlaceholderPhone(null), true);
  assert.equal(isPlaceholderPhone("oauth:1234"), true);
  assert.equal(isPlaceholderPhone("+905551234567"), false);
  assert.equal(formatDisplayPhone("oauth:abc"), "");
  assert.equal(formatDisplayPhone("+905551234567"), "+905551234567");

  const inputs = [
    "+905321234567",
    "905321234567",
    "05321234567",
    "5321234567",
    "+90 (532) 123-45 67",
  ];
  for (const raw of inputs) {
    assert.equal(extractTurkishCore10(raw), "5321234567");
    assert.equal(normalizePhone(raw), "+905321234567");
  }

  const variants = getPhoneLookupVariants("0 (532) 123-4567");
  assert.ok(variants.includes("5321234567"));
  assert.ok(variants.includes("05321234567"));
  assert.ok(variants.includes("905321234567"));
  assert.ok(variants.includes("+905321234567"));
});

test("mapAuthError maps credentials, registration, archive, and OAuth errors in TR/EN", () => {
  assert.match(mapAuthError("ARCHIVED_2025_ACCOUNT", "tr"), /yeni hesap/i);
  assert.match(mapAuthError("ARCHIVED_2025_ACCOUNT", "en"), /Create account/i);
  assert.match(mapAuthError("INVALID_PASSWORD", "tr"), /Şifre hatalı/i);
  assert.match(mapAuthError("USER_NOT_FOUND", "tr"), /bulunamadı/i);
  assert.match(mapAuthError("OAUTH_ONLY", "tr"), /Google/i);
  assert.match(mapAuthError("ACCOUNT_DEACTIVATED", "tr"), /devre dışı/i);
  assert.match(
    mapAuthError("Invalid or expired verification code", "tr"),
    /6 haneli/
  );
  assert.doesNotMatch(
    mapAuthError("Invalid or expired verification code", "tr"),
    /520260/
  );
  assert.match(mapAuthError("Failed to process request", "tr"), /sunucu hatası/i);
  assert.match(mapAuthError("Failed to register user", "en"), /Server error/i);
});

test("HMAC account link tokens validate authentic payloads and reject tampering", () => {
  const token = createLinkToken("6932ff82c69bdb0214001b6a");
  assert.equal(verifyLinkToken(token), "6932ff82c69bdb0214001b6a");

  // Tamper userId portion
  const parts = token.split(".");
  parts[0] = "6932ff82c69bdb0214001b6b";
  assert.equal(verifyLinkToken(parts.join(".")), null);
  assert.equal(verifyLinkToken("bad-token"), null);
  assert.equal(verifyLinkToken(null), null);
});

test("activeUsers2026 filters preserve 2025 archival boundary and hide Admin from guest rankings", () => {
  assert.ok(Array.isArray(NOT_ARCHIVED_2025_WHERE.OR));
  assert.ok(Array.isArray(ACTIVE_2026_USER_WHERE.AND));
  assert.ok(Array.isArray(ACTIVE_GUEST_2026_WHERE.AND));
  assert.deepEqual(ACTIVE_GUEST_2026_WHERE.AND[1], { isAdmin: false });
  assert.ok(Array.isArray(DORMANT_2025_USER_WHERE.OR));

  // Verify phone variant normalization handles same number across 2025 vs 2027 accounts cleanly
  assert.equal(normalizePhone("0533 267 91 00"), "+905332679100");
  assert.ok(getPhoneLookupVariants("+905332679100").includes("5332679100"));
});
