import test from "node:test";
import assert from "node:assert/strict";
import { getDisplayEnrolledCount } from "../src/lib/guestCount";

test("getDisplayEnrolledCount maps 0..14 upward smoothly and is exact at 15+", () => {
  assert.equal(getDisplayEnrolledCount(-5), 6);
  assert.equal(getDisplayEnrolledCount(0), 6);
  assert.equal(getDisplayEnrolledCount(1), 6);
  assert.equal(getDisplayEnrolledCount(2), 7);
  assert.equal(getDisplayEnrolledCount(3), 7);
  assert.equal(getDisplayEnrolledCount(14), 14);
  assert.equal(getDisplayEnrolledCount(15), 15);
  assert.equal(getDisplayEnrolledCount(42), 42);
});
