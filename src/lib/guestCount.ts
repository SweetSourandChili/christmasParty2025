/**
 * Returns a socially engaging guest count for public-facing landing displays
 * until real enrollment reaches 15 guests, at which point the exact real
 * count is returned.
 *
 * Mapping:
 *   0 -> 6, 1 -> 6, 2 -> 7, 3 -> 7, 4 -> 8, 5 -> 9, 6 -> 9, 7 -> 10,
 *   8 -> 10, 9 -> 11, 10 -> 12, 11 -> 12, 12 -> 13, 13 -> 13, 14 -> 14, 15+ -> exact
 *
 * NOTE: Never use this function for split pricing math or admin financials.
 */
export function getDisplayEnrolledCount(realCount: number): number {
  const safe = Math.max(0, Math.floor(realCount));
  if (safe >= 15) return safe;
  return 6 + Math.floor((safe * 9) / 15);
}
