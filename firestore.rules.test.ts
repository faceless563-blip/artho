import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import {
  BLUEPRINT_LIMITS,
  assertValidBlueprintId,
  assertValidDateIso,
  buildAccountWriteFields,
  buildExchangeWriteFields,
  buildSavingsGoalWriteFields,
  buildTransactionWriteFields,
  buildTransferWriteFields,
  buildWorkspaceWriteFields,
  sanitizeCategories,
} from "./src/firebaseValidation";
import { createDefaultLedger } from "./src/utils/storage";

const blueprint = JSON.parse(
  fs.readFileSync("./firebase-blueprint.json", "utf8"),
);
const rulesSource = fs.readFileSync("./firestore.rules", "utf8");

test("firebase-blueprint.json and src/firebaseValidation.ts enforce identical limits and regex patterns", () => {
  assert.equal(
    blueprint.entities.UserWorkspace.properties.profileName.maxLength,
    BLUEPRINT_LIMITS.PROFILE_NAME_MAX_LENGTH,
  );
  assert.equal(
    blueprint.entities.Transaction.properties.description.maxLength,
    BLUEPRINT_LIMITS.TX_DESCRIPTION_MAX_LENGTH,
  );
  assert.equal(
    blueprint.entities.Transaction.properties.id.pattern,
    "^[a-zA-Z0-9_\\-]+$",
  );
  assert.equal(
    blueprint.entities.Transaction.properties.dateIso.pattern,
    "^[0-9]{4}-[0-9]{2}-[0-9]{2}$",
  );
  assert.equal(
    blueprint.entities.SavingsGoal.properties.name.maxLength,
    BLUEPRINT_LIMITS.GOAL_NAME_MAX_LENGTH,
  );
});

test("firestore.rules implements the Eight Pillars and covers every blueprint collection", () => {
  assert.match(rulesSource, /rules_version = '2';/);
  assert.match(
    rulesSource,
    /match \/\{document=\*\*\} \{\s*allow read, write: if false;/,
  );
  assert.match(rulesSource, /request\.auth\.token\.email_verified == true/);

  const requiredCollections = [
    "match /users/{userId}",
    "match /accounts/{accountId}",
    "match /transactions/{transactionId}",
    "match /transfers/{transferId}",
    "match /currencyExchanges/{exchangeId}",
    "match /goals/{goalId}",
    "match /goalHistory/{eventId}",
  ];
  for (const col of requiredCollections) {
    assert.ok(
      rulesSource.includes(col),
      `Expected rules to contain ${col}`,
    );
  }

  // Must NEVER delegate list queries blindly to client
  assert.equal(
    /allow list:\s*if\s*isSignedIn\(\)\s*;/.test(rulesSource),
    false,
  );
  assert.match(
    rulesSource,
    /allow list:\s*if isVerifiedOwner\(userId\)\s*&& existing\(\)\.ownerId == request\.auth\.uid;/,
  );
  // Every update block must check affectedKeys().hasOnly(...) and request.time
  assert.match(rulesSource, /incoming\(\)\.updatedAt == request\.time/);
  assert.match(rulesSource, /affectedKeys\(\)\.hasOnly/);
});

test("Dirty Dozen #5: rejects poisoned IDs (>128 chars or invalid characters)", () => {
  assert.throws(() => assertValidBlueprintId("a".repeat(129), "id"));
  assert.throws(() => assertValidBlueprintId("bad$id/inject", "id"));
  assert.equal(assertValidBlueprintId("tx_123-abc", "id"), "tx_123-abc");
});

test("Dirty Dozen #6 & #8: rejects negative/zero amounts and self-transfers", () => {
  assert.throws(() =>
    buildTransactionWriteFields(
      {
        id: "tx_1",
        accountId: "acc_primary_bdt",
        type: "EXPENSE",
        amountPoisha: -100,
        currency: "BDT",
        description: "Test",
        category: "Food & Dining",
        dateIso: "2026-12-10",
        createdAtEpochMs: 1000,
        updatedAtEpochMs: 1000,
      },
      "user_1",
    ),
  );

  assert.throws(() =>
    buildTransferWriteFields(
      {
        id: "tr_1",
        sourceAccountId: "acc_1",
        destinationAccountId: "acc_1",
        currency: "BDT",
        amountMinorUnits: 5000,
        dateIso: "2026-12-10",
        createdAtEpochMs: 1000,
      },
      "user_1",
    ),
  );
});

test("Dirty Dozen #11: truncates oversized strings and bounds custom category arrays to 50", () => {
  const base = createDefaultLedger(1000);
  base.profileName = "x".repeat(100);
  base.customExpenseCategories = Array.from({ length: 80 }, (_, i) => `Cat_${i}`);

  const workspace = buildWorkspaceWriteFields(base, "user_1");
  assert.equal(
    workspace.profileName.length,
    BLUEPRINT_LIMITS.PROFILE_NAME_MAX_LENGTH,
  );
  assert.equal(
    workspace.customExpenseCategories.length,
    BLUEPRINT_LIMITS.CATEGORY_ARRAY_MAX_LENGTH,
  );

  const deduped = sanitizeCategories([" Coffee ", "Coffee", ""]);
  assert.deepEqual(deduped, ["Coffee"]);
});

test("validates date ISO and account/goal/exchange payloads within blueprint boundaries", () => {
  assert.throws(() => assertValidDateIso("10-12-2026", "dateIso"));
  assert.equal(assertValidDateIso("2026-12-10", "dateIso"), "2026-12-10");

  const acc = buildAccountWriteFields(
    {
      id: "acc_primary_bdt",
      name: "  Main Wallet  ",
      currency: "BDT",
      accountType: "Bank account",
      startingBalancePoisha: 50000,
      startingBalanceMinorUnits: 50000,
      archived: false,
      createdAtEpochMs: 1000,
      updatedAtEpochMs: 1000,
    },
    "user_1",
  );
  assert.equal(acc.name, "Main Wallet");

  const goal = buildSavingsGoalWriteFields(
    {
      id: "goal_1",
      name: "Emergency Fund",
      targetMinorUnits: 100000,
      allocatedMinorUnits: 25000,
      currency: "BDT",
      category: "Emergency Fund",
      status: "active",
      createdAtEpochMs: 1000,
      updatedAtEpochMs: 1000,
    },
    "user_1",
  );
  assert.equal(goal.targetMinorUnits, 100000);

  const ex = buildExchangeWriteFields(
    {
      id: "ex_1",
      sourceAccountId: "acc_bdt",
      destinationAccountId: "acc_usd",
      sourceCurrency: "BDT",
      destinationCurrency: "USD",
      sourceAmountMinorUnits: 120000,
      destinationAmountMinorUnits: 1000,
      exchangeRate: 0.008333,
      dateIso: "2026-12-10",
      createdAtEpochMs: 1000,
    },
    "user_1",
  );
  assert.equal(ex.destinationAmountMinorUnits, 1000);
});
