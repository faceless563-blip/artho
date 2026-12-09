import test from "node:test";
import assert from "node:assert/strict";
import {
  SETTINGS_SECTIONS,
  resolveNextDarkModeToggle,
} from "./settingsConfig";

test("SETTINGS_SECTIONS defines unique ordered section entries", () => {
  assert.ok(SETTINGS_SECTIONS.length >= 3);
  const ids = SETTINGS_SECTIONS.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const section of SETTINGS_SECTIONS) {
    assert.ok(section.label.trim().length > 0);
    assert.ok(section.description.trim().length > 0);
  }
});

test("resolveNextDarkModeToggle only toggles when target differs from current state", () => {
  assert.equal(resolveNextDarkModeToggle(false, "dark"), true);
  assert.equal(resolveNextDarkModeToggle(false, "light"), false);
  assert.equal(resolveNextDarkModeToggle(true, "light"), true);
  assert.equal(resolveNextDarkModeToggle(true, "dark"), false);
});
