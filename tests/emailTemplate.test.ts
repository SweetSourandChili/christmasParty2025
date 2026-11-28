import test from "node:test";
import assert from "node:assert/strict";
import { buildWelcomeEmail, escapeEmailHtml } from "../src/lib/email";
import { THEMES_2026 } from "../src/lib/themes2026";

test("escapeEmailHtml prevents XSS/HTML injection in recipient names", () => {
  assert.equal(
    escapeEmailHtml(`<script>alert("hi & 'bye'")</script>`),
    "&lt;script&gt;alert(&quot;hi &amp; &#39;bye&#39;&quot;)&lt;/script&gt;"
  );
});

test("buildWelcomeEmail delivers Primary-friendly random-themed copy without prices or 2025 mentions", () => {
  for (const theme of THEMES_2026) {
    const res = buildWelcomeEmail({
      name: "Arda Meriç",
      siteUrl: "https://kikichristmas.club/",
      themeId: theme.id,
    });

    assert.equal(res.themeId, theme.id);
    assert.match(res.subject, /^Selam Arda, 31 Aralık için küçük bir not$/);
    assert.match(res.html, /Selam <strong>Arda<\/strong>/);
    assert.match(res.html, /https:\/\/kikichristmas\.club/);
    assert.match(res.html, /tasarımını seç/i);
    assert.match(res.text, /tasarımını seç/i);

    // Strictly zero pricing / currency / promotional buzz / 2025 copy
    const combined = `${res.subject}\n${res.html}\n${res.text}`;
    assert.equal(/[₺]|2025|geçen sene|\bKP\b|500|1\.?786|400|ödül/i.test(combined), false);
  }

  // Random selection when themeId is omitted returns a valid theme
  const randomRes = buildWelcomeEmail({ name: "Celine" });
  assert.ok(THEMES_2026.some((t) => t.id === randomRes.themeId));
});
