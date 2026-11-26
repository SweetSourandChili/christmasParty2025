export function isPlaceholderPhone(phone?: string | null): boolean {
  if (!phone) return true;
  return phone.startsWith("oauth:");
}

export function formatDisplayPhone(phone?: string | null): string {
  if (!phone || isPlaceholderPhone(phone)) return "";
  return phone;
}

/**
 * Extracts the 10-digit core Turkish mobile/phone number (e.g. "5321234567")
 * from inputs like "+905321234567", "905321234567", "05321234567",
 * "532 123 45 67", or "+90 (532) 123-4567".
 */
export function extractTurkishCore10(raw: string): string | null {
  if (!raw || raw.startsWith("oauth:")) return null;
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("90")) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1);
  }
  if (digits.length === 10) {
    return digits;
  }
  return null;
}

/**
 * Returns all normalized candidate formats for matching legacy or new phones
 * stored with or without +90 / 90 / 0 prefixes.
 */
export function getPhoneLookupVariants(raw: string): string[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  const compact = trimmed.replace(/[\s\-().]/g, "");
  const digits = trimmed.replace(/\D/g, "");
  const core10 = extractTurkishCore10(trimmed);

  const variants = new Set<string>([trimmed, compact]);
  if (digits) {
    variants.add(digits);
    variants.add(`+${digits}`);
  }
  if (core10) {
    variants.add(core10);
    variants.add(`0${core10}`);
    variants.add(`90${core10}`);
    variants.add(`+90${core10}`);
  }

  return Array.from(variants).filter(Boolean);
}

export function normalizePhone(phone: string): string {
  const trimmed = phone.trim();
  if (!trimmed) return "";
  const core10 = extractTurkishCore10(trimmed);
  if (core10) {
    return `+90${core10}`;
  }
  return trimmed.replace(/[\s\-().]/g, "");
}
