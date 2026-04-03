# Testing DNA

Effective date: `2026-03-22`

## Why this exists

The project now has a large backend and page surface area. Manual checking is no longer enough to keep parallel work safe. This document defines the minimum automated safety system that every contributor must follow.

## Blocking gate

The blocking test gate is:

```bash
pnpm run verify
```

That command runs:

```bash
pnpm run test:registry
pnpm run test:ci
```

## Non-blocking audit commands

The repo still has pre-existing lint and type debt as of `2026-03-22`. Contributors must still run the audit commands and report failures, but they are not yet part of the blocking gate:

```bash
pnpm run audit:quality
```

## Test layers

### 1. Global backend primitives

Use for auth/session logic, validation, serialization, error normalization, permissions, retries, pagination rules, and any shared helper used by multiple domains.

Minimum expectations:

- happy path
- invalid input path
- permission/auth path
- boundary cases
- regression case for every bug fixed

### 2. API and backend contract tests

Use for route handlers, feature API adapters, query builders, DTO normalization, and request/response mapping.

Minimum expectations:

- request validation
- auth required vs optional flows
- upstream error mapping
- empty state and pagination behavior
- sorting/filter correctness
- contract stability for response shape

### 3. Feature-level tests

Use for domain logic inside `features/*`.

Minimum expectations:

- pure helper coverage
- filter/query state transitions
- form validation
- optimistic update or mutation state handling
- dedupe/normalization logic

### 4. Page-level smoke tests

Use for any page with user-facing logic beyond cosmetics.

Minimum expectations:

- auth/redirect gating when applicable
- loading, empty, success, and error states
- primary CTA or primary user journey
- query-param or URL-state behavior
- regression coverage for bugs fixed on that page

## Naming and metadata rules

Every test case title must start with a case id:

```ts
it("[subscription-page-signin-gate] renders the sign-in gate", () => {
  // ...
});
```

Every case id must have a matching entry in `tests/test-registry.json` with:

- `id`
- `addedOn`
- `file`
- `layer`
- `area`
- `description`

This is enforced by `scripts/validate-test-registry.mjs`.

## Incremental rule

When new behavior ships, one of the following must happen in the same PR:

- add a new test case
- expand an existing test suite with a new case id
- update the matrix if a new page, feature, or API domain was introduced

If a bug was fixed, the regression test must be specific to the bug, not just a generic smoke test.

## Required locations

- Shared/global cases: `tests/lib`
- Feature/domain cases: `tests/features`
- Page cases: `tests/app`
- Inventory and obligations: `docs/testing/MATRIX.md`

## Current baseline note

This baseline establishes the mandatory test registry, CI gate, and starter suites. The next quality milestone is to burn down the existing lint/type errors and move `pnpm run audit:quality` into the blocking gate.
