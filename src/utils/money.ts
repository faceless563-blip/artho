export const MAX_WHOLE_TAKA = 99_999_999_999;

/**
 * Parses a BDT string (with optional leading ৳, commas, spaces) into integer poisha (1 BDT = 100 poisha).
 * Strictly avoids parseFloat or floating-point arithmetic.
 */
export function parseBdtToPoisha(raw: string): number | null {
  if (typeof raw !== "string") return null;
  let cleaned = raw.trim();
  if (cleaned.startsWith("৳")) {
    cleaned = cleaned.slice(1).trim();
  }
  cleaned = cleaned.replace(/[,\s]/g, "");
  if (cleaned.length === 0) return null;

  if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) {
    return null;
  }

  const dotIndex = cleaned.indexOf(".");
  const wholeStr = dotIndex === -1 ? cleaned : cleaned.slice(0, dotIndex);
  const fracStr = dotIndex === -1 ? "" : cleaned.slice(dotIndex + 1);

  let wholeTaka = 0;
  for (let i = 0; i < wholeStr.length; i++) {
    wholeTaka = wholeTaka * 10 + (wholeStr.charCodeAt(i) - 48);
    if (wholeTaka > MAX_WHOLE_TAKA) {
      return null;
    }
  }

  let fractionPoisha = 0;
  if (fracStr.length === 1) {
    fractionPoisha = (fracStr.charCodeAt(0) - 48) * 10;
  } else if (fracStr.length === 2) {
    fractionPoisha =
      (fracStr.charCodeAt(0) - 48) * 10 + (fracStr.charCodeAt(1) - 48);
  }

  return wholeTaka * 100 + fractionPoisha;
}

/**
 * Parses a strictly positive BDT string (> 0 poisha).
 */
export function parsePositiveBdtToPoisha(raw: string): number | null {
  const parsed = parseBdtToPoisha(raw);
  if (parsed === null || parsed <= 0) return null;
  return parsed;
}

function addGroupingCommas(digits: string): string {
  let result = "";
  let count = 0;
  for (let i = digits.length - 1; i >= 0; i--) {
    if (count > 0 && count % 3 === 0) {
      result = "," + result;
    }
    result = digits[i] + result;
    count++;
  }
  return result;
}

/**
 * Formats integer poisha for standard display:
 * e.g. 125050 -> "৳1,250.50", -125050 -> "−৳1,250.50", 50000 with showPlus -> "+৳500.00"
 */
export function formatPoisha(
  poisha: number,
  options?: { showPlus?: boolean },
): string {
  const safe = Math.trunc(poisha);
  const isNegative = safe < 0;
  const abs = Math.abs(safe);
  const whole = Math.trunc(abs / 100);
  const frac = abs % 100;

  const wholeFormatted = addGroupingCommas(String(whole));

  let prefix = "";
  if (isNegative) {
    prefix = "−";
  } else if (options?.showPlus && safe > 0) {
    prefix = "+";
  }

  if (frac === 0) {
    return `${prefix}৳${wholeFormatted}`;
  }
  const fracFormatted = frac < 10 ? `0${frac}` : String(frac);
  return `${prefix}৳${wholeFormatted}.${fracFormatted}`;
}

/**
 * Formats integer poisha for compact chart/donut display:
 * ৳0, ৳850, ৳22.3k (rounds tenths cleanly via (whole + 50) / 100), ৳1.5M
 */
export function formatPoishaCompact(poisha: number): string {
  const safe = Math.trunc(poisha);
  const isNegative = safe < 0;
  const absPoisha = Math.abs(safe);
  const sign = isNegative ? "−" : "";

  const whole = Math.trunc((absPoisha + 50) / 100);
  if (whole === 0) {
    return "৳0";
  }

  if (whole < 1000) {
    return `${sign}৳${whole}`;
  }

  const kTenths = Math.trunc((whole + 50) / 100);
  if (kTenths < 10000) {
    const kInt = Math.trunc(kTenths / 10);
    const kRem = kTenths % 10;
    return kRem === 0
      ? `${sign}৳${kInt}k`
      : `${sign}৳${kInt}.${kRem}k`;
  }

  const mTenths = Math.trunc((whole + 50_000) / 100_000);
  const mInt = Math.trunc(mTenths / 10);
  const mRem = mTenths % 10;
  return mRem === 0
    ? `${sign}৳${mInt}M`
    : `${sign}৳${mInt}.${mRem}M`;
}

/**
 * Formats integer poisha as plain input / CSV decimal string:
 * "1250" if .00, else "1250.50"
 */
export function formatPoishaPlainInput(poisha: number): string {
  const safe = Math.trunc(poisha);
  const isNegative = safe < 0;
  const abs = Math.abs(safe);
  const whole = Math.trunc(abs / 100);
  const frac = abs % 100;
  const sign = isNegative ? "-" : "";

  if (frac === 0) {
    return `${sign}${whole}`;
  }
  const fracStr = frac < 10 ? `0${frac}` : String(frac);
  return `${sign}${whole}.${fracStr}`;
}
