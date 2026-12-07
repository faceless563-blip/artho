import test from "node:test";
import assert from "node:assert/strict";
import {
  formatPoisha,
  formatPoishaCompact,
  formatPoishaPlainInput,
  parseBdtToPoisha,
  parsePositiveBdtToPoisha,
} from "./money";

test("parseBdtToPoisha parses valid integer, 1-decimal, 2-decimal, commas, and ৳ prefix", () => {
  assert.equal(parseBdtToPoisha("0"), 0);
  assert.equal(parseBdtToPoisha("0.00"), 0);
  assert.equal(parseBdtToPoisha("1250"), 125000);
  assert.equal(parseBdtToPoisha("1250.5"), 125050);
  assert.equal(parseBdtToPoisha("1250.50"), 125050);
  assert.equal(parseBdtToPoisha("৳ 1,250.05"), 125005);
  assert.equal(parseBdtToPoisha(" 99,999,999,999.99 "), 9999999999999);
});

test("parseBdtToPoisha rejects invalid, negative, overflow, and >2 decimal inputs", () => {
  assert.equal(parseBdtToPoisha(""), null);
  assert.equal(parseBdtToPoisha("৳"), null);
  assert.equal(parseBdtToPoisha("-100"), null);
  assert.equal(parseBdtToPoisha("12.345"), null);
  assert.equal(parseBdtToPoisha("abc"), null);
  assert.equal(parseBdtToPoisha(".50"), null);
  assert.equal(parseBdtToPoisha("100000000000"), null);
});

test("parsePositiveBdtToPoisha rejects zero and invalid amounts", () => {
  assert.equal(parsePositiveBdtToPoisha("0"), null);
  assert.equal(parsePositiveBdtToPoisha("0.00"), null);
  assert.equal(parsePositiveBdtToPoisha("0.01"), 1);
  assert.equal(parsePositiveBdtToPoisha("500.25"), 50025);
});

test("formatPoisha formats standard, negative Unicode minus, and optional + sign", () => {
  assert.equal(formatPoisha(0), "৳0");
  assert.equal(formatPoisha(125000), "৳1,250");
  assert.equal(formatPoisha(125050), "৳1,250.50");
  assert.equal(formatPoisha(-125050), "−৳1,250.50");
  assert.equal(formatPoisha(50000, { showPlus: true }), "+৳500");
  assert.equal(formatPoisha(0, { showPlus: true }), "৳0");
});

test("formatPoishaCompact rounds tenths cleanly without floats", () => {
  assert.equal(formatPoishaCompact(0), "৳0");
  assert.equal(formatPoishaCompact(85000), "৳850");
  assert.equal(formatPoishaCompact(2230000), "৳22.3k");
  assert.equal(formatPoishaCompact(2225000), "৳22.3k");
  assert.equal(formatPoishaCompact(150000000), "৳1.5M");
  assert.equal(formatPoishaCompact(-85000), "−৳850");
});

test("formatPoishaPlainInput omits .00 and keeps non-zero decimals", () => {
  assert.equal(formatPoishaPlainInput(0), "0");
  assert.equal(formatPoishaPlainInput(125000), "1250");
  assert.equal(formatPoishaPlainInput(125050), "1250.50");
  assert.equal(formatPoishaPlainInput(125005), "1250.05");
});
