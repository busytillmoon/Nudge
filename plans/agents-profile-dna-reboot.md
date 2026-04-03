# Agents + Profile DNA Reboot

**Created**: 2026-03-24  
**Priority**: High  
**Status**: In Progress  
**Estimated Effort**: 1-2 weeks across IA, UX, implementation, and polish

## Context

The current post-onboarding experience is split across multiple surfaces:

- `/for-you` acts as a mixed setup dashboard, but it is not a durable product home.
- `/my-profile` contains account details and onboarding-style completion tasks, but not a strong profile identity model.
- chat and agent UX is fragmented across the marketing-style landing page, the copilot dock, and reusable chat components.

The new direction is to simplify the product around two primary user surfaces:

- `Agents`: the default operating surface, chat-first, action-first
- `My Profile`: the canonical source of Profile DNA

`Profile Reports` remains downstream as analysis generated from profile context and product data, not the place where identity is defined.

## User Value

### What improves for the user

- Users get a clear home: open the app and immediately put agents to work.
- Users get a clear self-model: `My Profile` explains who they are, what Dopamyn knows, and what is missing.
- Users no longer have to interpret a transitional setup dashboard before taking action.
- Agents become more useful because they can operate from explicit profile context instead of scattered settings and onboarding state.

### Why this matters

- The current UX asks users to manage setup state before they understand what the product can do for them.
- A DNA-first profile gives better trust, clearer editing, and stronger execution context.
- An agent-first landing aligns better with the product promise of agentic execution.

## Product Principles

- `My Profile = who you are`
- `Agents = what you want done`
- `Reports = what we found`

Additional rules:

- Profile DNA is not another report.
- Profile completion and DNA completeness are different concepts.
- Agents should consume Profile DNA, not ask users to repeatedly restate it.
- `For You` should be hidden from primary navigation before we decide whether to reuse or delete it.

## Goals

- Replace `For You` as the primary post-login destination.
- Establish `My Profile` as the single source of truth for compact and expanded Profile DNA.
- Introduce `Agents` as the default in-app landing and primary action surface.
- Reframe reports as downstream analysis powered by Profile DNA and connected data.

## Non-Goals

- Deleting `/for-you` immediately
- Rewriting all report pages in the first pass
- Building a perfect agent orchestration system before the new UX is in place
- Merging profile onboarding completion into DNA coverage

## Target Information Architecture

### Primary navigation

- `Agents`
- `My Profile`
- `Profile Reports`
- existing execution/data surfaces that still matter, such as audiences and workflows

### Route intent

- `/agents`: default post-login landing
- `/my-profile`: Profile DNA home
- `/for-you`: hidden from nav, preserved temporarily, likely redirected later

## UX Definition

### 1. Agents

This becomes the default logged-in landing.

Core layout:

- central chat interface
- visible starter prompts for common jobs
- recent threads or recent jobs
- compact profile context indicator such as `Using your Profile DNA`

Primary jobs to support in v1:

- find competitors
- build target audience
- generate outreach plan
- create campaign brief
- audit profile gaps

### 2. My Profile

This becomes the canonical DNA page.

Top of page:

- compact DNA summary
- one-line identity statement
- key chips for persona, entity type, token state, audience strength, readiness
- single high-priority gap or warning if critical context is missing

Expandable sections:

- `Identity`
- `Presence`
- `Market Context`
- `Audience Signal`
- `Execution Readiness`
- `Sources`

Current onboarding-style completion should remain visible only if still useful, but be clearly separated from DNA completeness.

### 3. Profile Reports

Reports become downstream of DNA.

Add framing such as:

- reports are powered by your profile context
- some reports become stronger when DNA coverage improves

Do not make Profile DNA a report card inside the report catalog.

## Profile DNA Scope

The first usable Profile DNA layer should answer:

- who is this account
- what kind of actor is it
- what public and first-party context do we know
- what is missing or uncertain
- how ready is this profile for agentic execution

It should pull from:

- auth/user profile
- onboarding / curated data
- directory / public profile evidence
- linked accounts and manual settings

It should not initially include:

- full analytics time series
- full report outputs
- complex audience overlap analysis
- full workflow history

## Execution Plan

### Phase 0: Alignment and design brief

- [x] Confirm naming: `Agents`
- [x] Confirm `/agents` as the new route and operating surface
- [x] Confirm `For You` stays preserved but hidden from primary navigation
- [x] Confirm the minimum DNA sections for v1

### Phase 1: IA and navigation reset

- [x] Remove `For You` from primary nav surfaces
- [x] Add `Agents` to primary nav
- [x] Update post-onboarding and post-login redirects to `Agents`
- [x] Preserve `/for-you` behind a direct route so no work is lost

### Phase 2: Agents landing UX

- [x] Reuse the existing chat foundation instead of creating a second chat system
- [x] Define `Agents` landing layout and starter actions
- [ ] Add lightweight thread/job history
- [x] Add compact DNA context indicator inside the agent experience

### Phase 3: My Profile DNA UX

- [x] Add compact DNA + expandable sections to `My Profile`
- [x] Keep onboarding completion visible as a separate block
- [ ] Add clearer edit paths back to settings or source-specific actions
- [x] Add source and readiness language for partial profile context

### Phase 4: Reports reframing

- [x] Update `Profile Reports` unlock paths that currently point to `/for-you`
- [ ] Add stronger report framing that positions reports as downstream insights
- [ ] Link missing DNA to report readiness where relevant

### Phase 5: Agent integration

- [x] Feed Profile DNA into the agent landing as default context
- [ ] Feed DNA into workflow setup and assistant prompts
- [x] Add fallback messaging when profile context is still missing

## Likely Files Affected

**Navigation and routing**

- `components/Sidebar.tsx`
- `components/NewHeader.tsx`
- `app/onboarding/page.tsx`
- `features/onboarding/components/OnboardingFlow.tsx`
- `app/page.tsx`

**Agents**

- `features/copilot/components/CopilotChatInterface.tsx`
- `app/chat/page.tsx`
- `app/agents/page.tsx`
- `app/agents/page-client.tsx`

**My Profile**

- `app/my-profile/page.tsx`
- `hooks/useProfileCompletion.ts`
- `features/settings/components/DopamynSettings.tsx`
- `features/profile-dna/*`

**Reports**

- `app/profile-reports/page.tsx`

## Open Questions

- Should `Agents` remain a full-page workspace only, or also keep a dock/sidebar entry later?
- What is the single highest-value first-run outcome: insight, shortlist, plan, or execution?
- Which DNA fields should block high-confidence agent tasks versus merely warn?
- How much of the current earnings and activity view should survive the first full `My Profile` redesign?

## Success Criteria

- users land in an agentic workspace instead of a setup dashboard
- users can understand their Profile DNA from `My Profile` in under 10 seconds
- agents can explain what profile context they are using
- missing profile context is actionable, not hidden
- no critical existing workflow loses access during the transition

## Notes

### 2026-03-24

- Decision: hide `For You` rather than delete it immediately
- Decision: build `Agents` and `My Profile` as the new core UX
- Decision: all new worktrees should branch from local `staging`
