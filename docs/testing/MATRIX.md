# Test Matrix

Baseline date: `2026-03-22`

This inventory is the minimum testing obligation map for the current repo. Every new page, feature domain, and API domain must be added here in the same PR that introduces it.

## Global backend suites

These suites are mandatory whenever the underlying layer changes:

- Authentication and session handling: token presence, expired token handling, reconnect flows, unauthorized response mapping.
- Input validation and normalization: zod/schema rules, URL parsing, CSV parsing, handle normalization, date normalization.
- API contract normalization: request serialization, response shape normalization, null/empty fallbacks, pagination metadata.
- Error normalization: upstream HTTP errors, auth errors, retryable errors, destructive-action failures.
- Permission and ownership checks: watchlists, audiences, campaigns, verification flows, session revocation.
- Payments and subscriptions: plan loading, payment creation, success/cancel callbacks, active-state rendering.
- Jobs and async polling: queued/running/complete/failed states, retry paths, stale job handling.
- Sorting/filtering/query engines: dependency rules, supported operators, bounds, query param sync.
- File uploads and verification: MIME rules, oversized/invalid files, verification failure states.
- AI/provider integrations: missing credentials, upstream stream failure, empty result handling, safe fallback messages.

## API domain inventory

Every domain below needs route or contract coverage for auth, validation, success, empty/error, and response-shape stability as applicable.

| Domain | Minimum focus |
| --- | --- |
| `accounts` | request params, upstream failure mapping, pagination |
| `agent` | call option validation, auth forwarding, stream response shape, tool-loop fallback handling |
| `ai` | auth/credential failures, stream parsing, fallback responses |
| `audiences` | CRUD validation, ownership, restore/update flows |
| `auth` | profile/session refresh, identity response shape, Privy `NEXT_PUBLIC_PRIVY_APP_ID` length/placement validation |
| `brands` | detail/list success, not-found handling |
| `campaign` | token/payment setup, create/list flows |
| `cashtag` | filter validation, leaderboard/heatmap mapping |
| `chat` | request validation, auth, provider fallback |
| `common-followers` | filter params, empty/success, auth |
| `communities` | list/detail success, not-found, upstream errors |
| `competitors` | watchlist ownership, list results, auth failures |
| `creators` | detail/list success, not-found handling |
| `dataroom` | metrics aggregation, empty states, upstream errors |
| `directory` | query validation, filter mapping, auth, error messaging |
| `encrypt` | payload validation, deterministic output shape |
| `events` | filter validation, date parsing, empty/success |
| `gemini` | provider auth errors, stream parsing, fallbacks |
| `jobs` | create/status/results/retry lifecycle |
| `locations` | search validation, empty results |
| `matchmaking` | route params, not-found, ranking shape |
| `mindshare` | route params, response mapping, missing data |
| `og` | input validation, rendering branches |
| `project-dna` | upstream adapter mapping, not-found fallback, live summary contract stability |
| `quests` | create/update/details/verification ownership and validation |
| `research-hub` | generation requests, auth, empty/error responses |
| `social-card` | input validation, rendering branches |
| `solana` | wallet validation, upstream failures |
| `subscriptions` | plan/status/payment contract stability |
| `tasks` | metrics params, success/empty/error |
| `tweets` | route params, not-found, response mapping |
| `user` | auth required, ownership, profile/referral/earnings flows |
| `user-info` | auth/response shape |
| `verification` | file and task verification validation |
| `watchlists` | CRUD validation, ownership, update flows |
| `workflows` | path routing, auth, error handling |
| `xdm` | job lifecycle, rate-limit state, send flows, auth |

## Feature domain inventory

Every feature domain below needs unit or contract coverage for pure logic plus UI-state coverage when the feature includes interactive flows.

| Feature | Minimum focus |
| --- | --- |
| `action-campaigns` | page actions, filters, empty/success states, schedule-all payload parsing |
| `agent` | tool-loop orchestration, timeline rendering, session-store serialization, route adapter behavior |
| `audiences` | filter config, save/update dialogs, API adapter behavior |
| `campaign` | schema/domain helpers, create/update flows, addon state |
| `common-followers` | CSV parsing, dialog flows, save/list actions |
| `community` | list/detail rendering and fallback states |
| `competitors` | input normalization, filter chips, result mapping, mutations |
| `copilot` | streaming parsing, request state, fallback rendering |
| `directory` | query engine, filter sync, table selection, tabs |
| `engagement` | metrics adapters, tabs, empty/error rendering |
| `events` | date/location formatting, drawer/sidebar state |
| `filter-builder` | rule/group transitions and serialization |
| `followers-analytics` | charts/tables, polling, empty/error states |
| `navigation` | primary nav structure, route handoff links, product-level direct access points |
| `notification` | notification list rendering and actions |
| `onboarding` | form steps, validation, redirect state |
| `profile-reports` | founder journey sequencing, full stage roadmap rendering, stage-level expand/collapse, roadmap availability states, adaptive density for onboarded users, prioritized actions, guided setup states, scroll-synced stage navigation, loading/empty/error |
| `profile-dna` | identity synthesis, readiness scoring, missing-context prioritization |
| `project` | API adapters, cards, date formatting |
| `settings` | subscriptions, sessions, linked account states |
| `studio` | page orchestration, loading/error shells |
| `subscriptions` | API adapter, plan formatting, payment errors |
| `table` | generic cell/filter/sort behavior |
| `task` | domain/API helpers, metrics shape handling |
| `user` | follower/profile/referral formatting and table state |
| `workflows` | builder registry, route state, normalization |
| `xdm` | CSV parsing, scheduling, personalization validation |

## Page inventory

Every page listed below requires a page-level smoke suite when it contains non-cosmetic behavior. At minimum: auth or access gating when applicable, loading/empty/error states, primary CTA path, and regression cases for bugs fixed on that page.

### Core and auth

Routes:

- `/`
- `/agents`
- `/for-you`
- `/onboarding`
- `/onboarding-lab`
- `/sso-callback`
- `/profile-dna`
- `/profile-summary`
- `/subscription`
- `/add-wallets`

Primary focus:

- signed-out landing shows the EthCC-style hackathon campaign preview card (Pulse Hydration) with funding progress and join link to `/events`
- signed-out landing surfaces Clerk local-dev misconfiguration (missing publishable key or `pk_live` on localhost) via banner and sign-in toast
- redirect/auth gates
- success/cancel query params
- first-time onboarding flow
- wallet connect or reconnect behavior
- legacy `/profile-summary` routes redirect cleanly to `/profile-dna`

### Discovery and research

Routes:

- `/admin-research`
- `/chat`
- `/directory`
- `/directory/all`
- `/directory/companies`
- `/events`
- `/profile-reports`

Primary focus:

- search/filter sync
- daily brief composition and report prioritization
- loading/empty/error states
- table or card result rendering
- Profile DNA Wikipedia-style two-lane layout (contents + article), merged source-aware Profile facts table (System/User/Both/Missing), onboarding edit links for missing user-input rows, loading shell while auth/handle context resolves, and source-link rendering from both embedded tweet references and backend source metadata
- primary query action
- legacy `/chat` entry preserves access but should hand users off cleanly to `/agents`
- signed-out auth failures fail fast with explicit messaging instead of indefinite loading skeletons
- alternate directory views keep summary counts aligned with backend `total_count` instead of client-filtered partial subsets

### Community and competitors

Routes:

- `/communities`
- `/communities/[community_name]`
- `/common-followers`
- `/common-followers/[shortId]`
- `/competitors/audience`
- `/competitors/common-fans`
- `/competitors/common-followers`
- `/competitors/performance`
- `/strategise/competitors`

Primary focus:

- route param handling
- watchlist/list selection
- result-state rendering
- save/add/remove actions

### Contacts and messaging

Routes:

- `/contacts/archive`
- `/contacts/ongoing`
- `/contacts/waiting`
- `/dm-actions`
- `/reply-actions`
- `/studio/dm-actions`
- `/studio/reply-actions`
- `/studio/outreach`
- `/studio/outreach/create`
- `/studio/integrations/xdm`

Primary focus:

- tab/state routing
- message or action scheduling
- empty queues and failure states
- Reply Actions demo layout and compose-to-verified dummy flow when the reply feed is empty, including campaign-brief-first ordering, quoted post inline without an outer X-style card shell, and theme-styled reply composer (no Cancel/footer chrome row, no decorative toolbar icons) (`tests/app/studio-reply-actions.page.dom.test.tsx`)

### Data room and analytics

Routes:

- `/data-room/community`
- `/data-room/content`
- `/data-room/engagement`
- `/data-room/follower-analytics`
- `/data-room/target-token-buyers`
- `/data-room/target-users`
- `/my-jobs`
- `/my-earnings`
- `/project/[handle]`

Primary focus:

- charts and table state
- KPI-to-action summary modules
- loading/error recovery
- job polling and stale-state handling
- route-param handoff for project-specific stacked sections (no tab bar)
- vertical layout: shared coverage hero with ICP summary card (warm/gap + funnel bars) + Start outreach, then tabbed ICP Coverage / Token buyers audience tables, then live campaigns as compact rows; DM row actions hover-reveal on `sm+`, icon-only below `sm`; no View accounts CTA on these flows
- ICP coverage as a two-column prepare flow: left = live offer + message previews + Continue; right = impact KPIs + top matches; Prepare/Dashboard stepper (`tests/app/target-users.page.dom.test.tsx`)

### Campaigns and claims

Routes:

- `/audience-lists/templates`
- `/claim/[winnerId]`
- `/claim/[winnerId]/wallet`
- `/my-campaigns`
- `/my-campaigns/[campaignId]`
- `/saved-by-you`
- `/saved-by-you/[shortId]`

Primary focus:

- route params
- claim eligibility and wallet flow
- list/detail rendering
- mutation success/error paths

### Studio

Routes:

- `/home`
- `/studio/brands`
- `/studio/brands/[handle]`
- `/studio/campaigns`
- `/studio/campaigns/[questId]`
- `/studio/campaigns/[questId]/tasks`
- `/studio/campaigns/create/new`
- `/studio/campaigns/drafts`
- `/studio/campaigns/my-campaigns`
- `/studio/campaigns/strategies`
- `/studio/creators`
- `/studio/creators/[handle]`
- `/studio/integrations`
- `/studio/workflows`
- `/studio/workflows/new`
- `/studio/workflows/[workflowId]`

Primary focus:

- auth and ownership gates
- wizard progression and validation
- draft/edit/create flows
- task and workflow state transitions
- `/home` campaign host grid (compact project cards, single-line bio, reward totals, low-pool warning styling, urgency label) and List your project onboarding (`tests/app/home.page.dom.test.tsx`)

## Incremental maintenance rule

When work touches one of the areas above:

- update or add the relevant test suite
- add case ids for each new scenario
- register every new case in `tests/test-registry.json`
- update this matrix if the repo surface changed
