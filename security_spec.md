# ARTHO Firestore Security Specification (Phase 0)

## 1. Data Invariants

1. **Workspace Root Ownership**: Every user document `/users/{userId}` can only be read (`get`), created, updated, or deleted by the verified authenticated user (`request.auth.uid == userId && request.auth.token.email_verified == true`), and `ownerId` must equal `request.auth.uid` and remain immutable. Collection-wide `list` on `/users` is strictly denied (`if false`).
2. **Master Gate Relational Integrity**: Every financial record under `/users/{userId}/accounts`, `transactions`, `transfers`, `currencyExchanges`, `goals`, and `goalHistory` requires a valid verified owner AND an existing parent `/users/{userId}` document (`existsAfter` + `getAfter` on create to support atomic initial batch sync; `get` on update).
3. **Referential Integrity Across Records**:
   - Every `Transaction` must reference an `accountId` that exists under `/users/{userId}/accounts/{accountId}`.
   - Every `Transfer` and `CurrencyExchange` must reference distinct existing `sourceAccountId` and `destinationAccountId` under `/users/{userId}/accounts`.
4. **Integer Minor-Unit & Financial Bounds**: Monetary fields (`amountPoisha`, `amountMinorUnits`, `sourceAmountMinorUnits`, `destinationAmountMinorUnits`, `targetMinorUnits`) are strictly positive integers (`> 0`), while `startingBalancePoisha`, `startingBalanceMinorUnits`, `allocatedMinorUnits`, and `feeMinorUnits` are non-negative integers (`>= 0`).
5. **Immutable Audit & Temporal Integrity**: `ownerId` and `createdAt` are immutable once written; `createdAt` must equal `request.time` on create and `updatedAt` must equal `request.time` on create/update. `goalHistory` events are append-only (`allow update: if false`).
6. **Zero PII Exposure & Bounded Strings/Arrays**: No PII fields (`email`, `phone`, `address`) are stored in shared or readable collections; every string enforces `.size()` limits matching `firebase-blueprint.json` and every array (`customExpenseCategories`, `customIncomeCategories`) is bounded to `<= 50` entries with first-element type/length checks.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Identity Spoofing on Workspace Create**: User A (`uidA`) sends `POST /users/uidB` with `ownerId: "uidA"` -> `PERMISSION_DENIED` (`userId == request.auth.uid` fails).
2. **Owner Field Spoofing in Subcollection**: User A creates `/users/uidA/transactions/tx_1` with `ownerId: "uidB"` -> `PERMISSION_DENIED` (`incoming().ownerId == request.auth.uid` fails).
3. **Shadow / Ghost Field Injection**: User A adds `{ ..., isAdmin: true, role: "superadmin" }` to `/users/uidA` -> `PERMISSION_DENIED` (`keys().hasOnly(...)` rejects shadow fields).
4. **Unverified Email Bypass**: Authenticated user with `request.auth.token.email_verified == false` attempts create/update on `/users/uidA/accounts/acc_1` -> `PERMISSION_DENIED` (`isVerifiedUser()` fails).
5. **Path ID Poisoning (Denial of Wallet)**: Attacker targets `/users/uidA/transactions/AAA...200chars...` or `/users/uidA/transactions/bad$id` -> `PERMISSION_DENIED` (`isValidId()` rejects `size() > 128` and non-alphanumeric chars).
6. **Negative / Non-Integer Transaction Amount**: Attacker submits `amountPoisha: -500` or `amountPoisha: 12.5` -> `PERMISSION_DENIED` (`is int && > 0` fails).
7. **Orphaned Transaction Account Reference**: Attacker creates transaction with `accountId: "acc_nonexistent"` -> `PERMISSION_DENIED` (`existsAfter(.../accounts/acc_nonexistent)` fails).
8. **Self-Transfer Loop**: Attacker creates transfer with `sourceAccountId == destinationAccountId` -> `PERMISSION_DENIED` (`sourceAccountId != destinationAccountId` fails).
9. **Client Timestamp Forgery**: Attacker sets `createdAt` or `updatedAt` to a past timestamp instead of `serverTimestamp()` -> `PERMISSION_DENIED` (`== request.time` fails).
10. **Immutable Field Overwrite on Update**: User updates transaction `ownerId` or `createdAt` -> `PERMISSION_DENIED` (`affectedKeys().hasOnly(...)` and equality guards fail).
11. **Oversized String / Unbounded Array Exhaustion**: Attacker sends `profileName` of 500 chars or `customExpenseCategories` with 100 entries or integer element `[123]` -> `PERMISSION_DENIED` (string `.size() <= 40` and array guard fail).
12. **Cross-Tenant List Scraping**: User B runs collection query on `/users/uidA/transactions` -> `PERMISSION_DENIED` (`allow list` requires `isVerifiedOwner(userId)` AND `resource.data.ownerId == request.auth.uid`).
