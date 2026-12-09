import { CurrencyCode } from "../types/ledger";

export const MAX_WHOLE_TAKA = 99_999_999_999;

export const CURRENCY_METADATA: Record<
  CurrencyCode,
  { code: CurrencyCode; symbol: string; name: string }
> = {
  BDT: { code: "BDT", symbol: "৳", name: "Bangladeshi Taka" },
  USD: { code: "USD", symbol: "$", name: "US Dollar" },
  EUR: { code: "EUR", symbol: "€", name: "Euro" },
};

export function getCurrencySymbol(currency: CurrencyCode): string {
  return CURRENCY_METADATA[currency]?.symbol ?? "৳";
}

/**
 * Parses a decimal string for any supported currency (with optional ৳/$/€ prefix, commas, spaces)
 * into integer minor units (1 unit = 100 minor units). Strictly avoids parseFloat.
 */
export function parseAmountToMinorUnits(
  raw: string,
  _currency: CurrencyCode = "BDT",
): number | null {
  if (typeof raw !== "string") return null;
  let cleaned = raw.trim();
  if (
    cleaned.startsWith("৳") ||
    cleaned.startsWith("$") ||
    cleaned.startsWith("€")
  ) {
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

  let wholeUnits = 0;
  for (let i = 0; i < wholeStr.length; i++) {
    wholeUnits = wholeUnits * 10 + (wholeStr.charCodeAt(i) - 48);
    if (wholeUnits > MAX_WHOLE_TAKA) {
      return null;
    }
  }

  let fractionMinor = 0;
  if (fracStr.length === 1) {
    fractionMinor = (fracStr.charCodeAt(0) - 48) * 10;
  } else if (fracStr.length === 2) {
    fractionMinor =
      (fracStr.charCodeAt(0) - 48) * 10 + (fracStr.charCodeAt(1) - 48);
  }

  return wholeUnits * 100 + fractionMinor;
}

export function parsePositiveAmountToMinorUnits(
  raw: string,
  currency: CurrencyCode = "BDT",
): number | null {
  const parsed = parseAmountToMinorUnits(raw, currency);
  if (parsed === null || parsed <= 0) return null;
  return parsed;
}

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
 * e.g. 125050 -> "৳1,250.50", -125050 -> "−৳1,250.50", 50000 with showPlus -> "+৳500"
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
 * Formats integer minor units compactly for chart/donut display in any supported currency.
 * Preserves zero-float integer rounding: ৳22.3k, $1.5k, €850.
 */
export function formatCurrencyCompact(
  minorUnits: number,
  currency: CurrencyCode = "BDT",
): string {
  const symbol = getCurrencySymbol(currency);
  const safe = Math.trunc(minorUnits);
  const isNegative = safe < 0;
  const absMinor = Math.abs(safe);
  const sign = isNegative ? "−" : "";

  const whole = Math.trunc((absMinor + 50) / 100);
  if (whole === 0) {
    return `${symbol}0`;
  }

  if (whole < 1000) {
    return `${sign}${symbol}${whole}`;
  }

  const kTenths = Math.trunc((whole + 50) / 100);
  if (kTenths < 10000) {
    const kInt = Math.trunc(kTenths / 10);
    const kRem = kTenths % 10;
    return kRem === 0
      ? `${sign}${symbol}${kInt}k`
      : `${sign}${symbol}${kInt}.${kRem}k`;
  }

  const mTenths = Math.trunc((whole + 50_000) / 100_000);
  const mInt = Math.trunc(mTenths / 10);
  const mRem = mTenths % 10;
  return mRem === 0
    ? `${sign}${symbol}${mInt}M`
    : `${sign}${symbol}${mInt}.${mRem}M`;
}

/**
 * Formats integer poisha for compact chart/donut display:
 * ৳0, ৳850, ৳22.3k (rounds tenths cleanly via (whole + 50) / 100), ৳1.5M
 */
export function formatPoishaCompact(poisha: number): string {
  return formatCurrencyCompact(poisha, "BDT");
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

export const BDT_PER_USD = 122;
export const BDT_PER_EUR = 142;

/**
 * Converts integer poisha into minor units (cents) of BDT, USD, or EUR using illustrative rates.
 */
export function convertPoishaToCurrencyMinor(
  poisha: number,
  currency: "BDT" | "USD" | "EUR",
): number {
  const safe = Math.trunc(poisha);
  if (currency === "BDT") return safe;
  const rate = currency === "USD" ? BDT_PER_USD : BDT_PER_EUR;
  return Math.round(safe / rate);
}

/**
 * Formats minor units for BDT (৳), USD ($), or EUR (€) strictly in its native currency (no conversion).
 * BDT keeps clean integer styling without .00; USD/EUR preserve 2 decimal places ($0.00 / €140.85).
 */
export function formatMultiCurrencyMinor(
  minorUnits: number,
  currency: CurrencyCode,
  options?: { showPlus?: boolean },
): string {
  if (currency === "BDT") {
    return formatPoisha(minorUnits, options);
  }
  const symbol = currency === "USD" ? "$" : "€";
  const safe = Math.trunc(minorUnits);
  const isNegative = safe < 0;
  const abs = Math.abs(safe);
  const whole = Math.trunc(abs / 100);
  const frac = abs % 100;

  const wholeFormatted = addGroupingCommas(String(whole));
  const fracFormatted = frac < 10 ? `0${frac}` : String(frac);

  let prefix = "";
  if (isNegative) {
    prefix = "−";
  } else if (options?.showPlus && safe > 0) {
    prefix = "+";
  }

  return `${prefix}${symbol}${wholeFormatted}.${fracFormatted}`;
}

export function formatCurrencyWithCode(
  minorUnits: number,
  currency: CurrencyCode,
  options?: { showPlus?: boolean },
): string {
  return `${formatMultiCurrencyMinor(minorUnits, currency, options)} ${currency}`;
}
