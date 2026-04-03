# Repository Rules

## Optional Worktree Workflow

- Dedicated per-session worktrees are a supported local workflow, not a repo-wide requirement.
- Developers who want isolated sessions can run `pnpm run session:new -- <task-name>`.
- The helper creates a sibling worktree from the local `staging` branch, uses the `codex/goldie/` branch prefix, and copies the common local env files from the primary checkout when they exist.
- Personal Codex or editor instructions may require this workflow for an individual developer, but the repository does not require every contributor to use it.

## Testing DNA

- Effective date: `2026-03-22`.
- Any backend-level change or any non-cosmetic UI behavior change must ship with automated tests in the same PR.
- Cosmetic-only changes are limited to copy, spacing, color, typography, and layout adjustments that do not alter logic, routing, data fetching, form handling, permissions, or API contracts.
- Default to a fast in-session iteration loop. During active work, prefer the smallest meaningful verification for the area being changed, for example a focused Vitest file, targeted page smoke test, route-level check, or file-scoped lint run.
- Do not run the full `pnpm run verify` or `pnpm run audit:quality` after every small iteration unless the user explicitly asks for it or the change is high-risk, cross-cutting, or hard to validate locally with targeted checks.
- For cosmetic-only changes during a live working session, tests may be skipped entirely until a meaningful checkpoint or PR handoff.
- For a localized behavior change, run only the tests that cover the touched area before presenting the change for review.
- For backend, data-contract, auth, routing, or cross-feature changes, run the narrowest targeted checks that can credibly validate the change before moving on.
- Every `it(...)` and `test(...)` title must start with a stable case id in brackets, for example `[subscription-page-signin-gate]`.
- Every new case id must be added to `tests/test-registry.json` with an `addedOn` date in `YYYY-MM-DD` format.
- When adding a new page, feature domain, or API domain, update `docs/testing/MATRIX.md` in the same change.
- Before PR handoff, PR update, or merge request handoff, run `pnpm run verify`.
- Before PR handoff, PR update, or merge request handoff, also run `pnpm run audit:quality` and report current failures honestly. As of `2026-03-22`, lint/type debt exists and is tracked as non-blocking debt rather than part of the blocking gate.
- In progress updates should mention which targeted checks were run and whether the full handoff gate has or has not been run yet.

## Test Layout

- `tests/app/*`: page-level smoke and interaction tests.
- `tests/features/*`: feature/domain logic, API adapter, and contract tests.
- `tests/lib/*`: shared helpers and global backend primitives.
- `tests/setup/*`: shared Vitest setup.

## Minimum Coverage Rule

- Touching `app/api/**`, `middleware.ts`, `lib/**`, `hooks/**`, or `features/*/api*` requires at least one test that fails without the change.
- Adding new behavior to a page requires updating the page smoke suite or creating one if it does not exist yet.
- Bug fixes require a regression test for the exact failure mode.
