import test from "node:test";
import assert from "node:assert/strict";
import { buildWelcomeEmail, escapeEmailHtml } from "../src/lib/email";

test("escapeEmailHtml prevents XSS/HTML injection in recipient names", () => {
  assert.equal(
    escapeEmailHtml(`<script>alert("hi & 'bye'")</script>`),
    "&lt;script&gt;alert(&quot;hi &amp; &#39;bye&#39;&quot;)&lt;/script&gt;"
  );
});

test("buildWelcomeEmail renders personalized bilingual-safe HTML & plain text with club links", () => {
  const res = buildWelcomeEmail({
    name: "Arda Meriç",
    siteUrl: "https://kikichristmas.club/",
  });

  assert.match(res.subject, /KIKI ’27/);
  assert.match(res.html, /Hoş geldin,.*Arda/);
  assert.match(res.html, /500 ₺/);
  assert.match(res.html, /1\.786 ₺/);
  assert.match(res.html, /1\.000 KP/);
  assert.match(res.html, /https:\/\/kikichristmas\.club\/enroll/);
  assert.match(res.text, /Merhaba Arda,/);
  assert.match(res.text, /https:\/\/kikichristmas\.club\/enroll/);
});
