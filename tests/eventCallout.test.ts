import test from "node:test";
import assert from "node:assert/strict";
import {
  CALLOUT_LIVE_WINDOW_MS,
  formatCountdownMs,
  formatEventCalloutState,
} from "../src/lib/eventCallout";

test("formatCountdownMs formats MM:SS under an hour and HH:MM:SS above an hour", () => {
  assert.equal(formatCountdownMs(0), "00:00");
  assert.equal(formatCountdownMs(59_000), "00:59");
  assert.equal(formatCountdownMs(5 * 60_000 + 7_000), "05:07");
  assert.equal(formatCountdownMs(3661_000), "01:01:01");
});

test("formatEventCalloutState returns IDLE when callout is empty or expired", () => {
  const now = 1_700_000_000_000;
  assert.equal(formatEventCalloutState(null, now).active, false);
  assert.equal(
    formatEventCalloutState({ calledEventTitle: "Akşam Yemeği" }, now).active,
    false
  );
  assert.equal(
    formatEventCalloutState(
      {
        calledEventTitle: "Akşam Yemeği",
        calledEventStartsAt: new Date(now - CALLOUT_LIVE_WINDOW_MS - 1000),
      },
      now
    ).status,
    "IDLE"
  );
});

test("formatEventCalloutState transitions cleanly from COUNTDOWN to LIVE_NOW", () => {
  const now = 1_700_000_000_000;
  const countdown = formatEventCalloutState(
    {
      calledEventId: "ev-1",
      calledEventTitle: "Yılbaşı Akşam Yemeği",
      calledEventIcon: "🍽",
      calledEventNote: "Üst kat masa hazır",
      calledEventStartsAt: new Date(now + 4 * 60_000 + 12_000).toISOString(),
    },
    now
  );

  assert.equal(countdown.active, true);
  assert.equal(countdown.status, "COUNTDOWN");
  assert.equal(countdown.countdownLabel, "04:12");
  assert.equal(countdown.icon, "🍽");

  const liveNow = formatEventCalloutState(
    {
      calledEventTitle: "Yılbaşı Akşam Yemeği",
      calledEventStartsAt: new Date(now - 2 * 60_000),
    },
    now
  );
  assert.equal(liveNow.active, true);
  assert.equal(liveNow.status, "LIVE_NOW");
  assert.equal(liveNow.countdownLabel, "00:00");
});
