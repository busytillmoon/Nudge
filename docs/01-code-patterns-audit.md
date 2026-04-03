# Code Patterns Audit & Refactoring Plan

**Created**: 2026-01-18  
**Priority**: High  
**Status**: Not Started  
**Estimated Effort**: 3-5 days (phased approach)  
**Related Issues**: TBD

## Context

A comprehensive audit of the codebase revealed 7 types of pattern violations across 100+ instances. These violations were identified by comparing current code against the documented patterns in `.cursor/rules/` and `.cursor/skills/`.

### Why This Matters

- **Maintainability**: Inconsistent patterns make code harder to understand and modify
- **Performance**: Some violations (e.g., using `<img>` instead of `Image`) impact performance
- **Scalability**: API pattern violations make features harder to extend
- **Developer Experience**: Following consistent patterns improves development speed

### Documentation Reference

- Rules: `.cursor/rules/` - Mandatory patterns
- Skills: `.cursor/skills/` - Domain-specific guides
- Original patterns: `plan/agents.md`, `plan/table.agents.md`

## Executive Summary

| Issue | Count | Priority | Effort | Phase |
|-------|-------|----------|--------|-------|
| Relative imports | 20+ files | 🔴 High | Medium | 2 |
| Hardcoded colors | 15 instances | 🟡 Medium | Low | 1 |
| `<img>` vs `Image` | 85 instances | 🟡 Medium | High | 3 |
| API pattern violations | 1 file | 🔴 High | High | 2 |
| Import organization | Many files | 🟡 Medium | Low | 1 |
| Missing types | Few instances | 🟢 Low | Low | 1 |
| Theme configuration | 1 file | 🟡 Medium | Medium | 2 |

**Total**: 100+ instances requiring fixes across 40+ files

## Detailed Findings

### 1. Relative Imports (High Priority) 🔴

**Violation**: Using relative imports (`../../`) instead of `@/` path alias

**Rule**: `.cursor/rules/code-style.md` - Always use `@/` imports

**Files Affected**:
- `features/project/components/analytics/smart-accounts-metrics.tsx`
- `features/project/components/analytics/engagement-metrics.tsx`
- `features/user/profile/components/profile-charts.tsx`
- `features/user/kol/components/token-overview.tsx`
- `features/user/kol/components/smart-feed.tsx`
- `features/user/follower/components/followers-overview.tsx`
- ... and 15+ more files

**Examples**:

```typescript
// ❌ BAD (Current)
import { SmartAccountsData } from "../../types";
import { API_BASE_URL } from "../../../../lib/constants";
import type { TokenData } from "../../../../app/types";

// ✅ GOOD (Should be)
import { SmartAccountsData } from "@/features/project/types";
import { API_BASE_URL } from "@/lib/constants";
import type { TokenData } from "@/app/types";
```

**Impact**:
- Makes refactoring difficult (paths break when moving files)
- Harder to understand file relationships
- Inconsistent with documented standards
- Violates path alias rules

---

### 2. Hardcoded Hex Colors (Medium Priority) 🟡

**Violation**: Using hardcoded hex color values instead of semantic color variables

**Rule**: `.cursor/skills/design-system/SKILL.md` - Use semantic color names

**Files Affected**:
- `features/copilot/components/CopilotChatInterface.tsx` (line 319)
- `components/CopilotDock.tsx` (line 106)
- `app/followers-analytics/followers-analytics-content.tsx` (lines 1258, 1704)
- `features/campaign/create/components/form-step-2.tsx` (lines 719, 725, 1262)
- `features/campaign/components/task-form-field.tsx` (lines 18, 31, 38, 39)
- ... and 10 more instances

**Examples**:

```typescript
// ❌ BAD (Current)
className="bg-[#1a1a1a] text-white hover:bg-black/90"
className="bg-red hover:bg-[#C13838]"
className="text-[#FF8080]"
className="bg-[#111827] text-gray-100 border-gray-800/50"

// ✅ GOOD (Should be)
className="bg-primary-bg text-primary-text hover:bg-secondary-bg"
className="bg-red hover:bg-red/90"
className="text-red"
className="bg-primary-bg text-primary-text border-primary-border"
```

**Impact**:
- Breaks dark mode / theming
- Not maintainable (colors hardcoded everywhere)
- Inconsistent with design system
- Can't update colors globally

---

### 3. Image Optimization (Medium Priority) 🟡

**Violation**: Using regular `<img>` tags instead of Next.js `Image` component

**Rule**: `.cursor/skills/performance/SKILL.md` - Always use Next.js Image

**Files Affected**: 85 instances across 44 files including:
- `features/competitors/components/CompetitorsResultsView.tsx`
- `features/campaign/components/quest-card.tsx`
- `features/campaign/components/quests-grid.tsx`
- `features/campaign/components/quest-table/column.tsx`
- `components/Header.tsx`
- `components/Sidebar.tsx`
- ... and 38 more files

**Example from CompetitorsResultsView.tsx (line 76)**:

```typescript
// ❌ BAD (Current)
<img
    src={item.profileImage}
    alt=""
    width={18}
    height={18}
    className="rounded-full object-cover"
/>

// ✅ GOOD (Should be)
import Image from "next/image";

<Image
    src={item.profileImage}
    alt={item.name || "Profile"}
    width={18}
    height={18}
    className="rounded-full object-cover"
/>
```

**Impact**:
- Slower image loading (no optimization)
- Larger bundle size
- No automatic webp conversion
- No lazy loading
- No image caching
- Poor performance metrics

---

### 4. API Pattern Violations (High Priority) 🔴

**Violation**: Not following the 4-part API pattern

**Rule**: `.cursor/rules/api-patterns.md` - Use 4-part pattern (ArgType, Function, QueryOptions, Hook)

**File Affected**: `features/campaign/api.ts`

**Current Code**:

```typescript
// ❌ BAD (Current)
const fetchQuestDetails = async (shareableId: string) => {
  try {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
    const response = await fetch(`/api/quests/${shareableId}/details`, {
      method: "GET",
      headers,
    });
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    return data.data as QuestDetails | null;
  } catch (error) {
    console.error("Error fetching quest:", error);
    return null;  // ❌ Swallows errors
  }
};
```

**Should Be (4-part pattern)**:

```typescript
// ✅ GOOD (4-part pattern)

// 1. Argument Type
type FetchQuestDetailsArg = {
  shareableId: string;
};

// 2. Vanilla Function
async function fetchQuestDetails(args: FetchQuestDetailsArg): Promise<QuestDetails> {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  
  const response = await fetch(`/api/quests/${args.shareableId}/details`, {
    method: "GET",
    headers,
  });
  
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  
  const data = await response.json();
  return data.data;
}

// 3. Query Options
const questDetailsOpts = (args: FetchQuestDetailsArg) =>
  queryOptions({
    queryKey: ["quests", "details", args.shareableId],
    queryFn: () => fetchQuestDetails(args),
  });

// 4. Hook
function useQuestDetails(shareableId: string) {
  return useQuery(questDetailsOpts({ shareableId }));
}

export { fetchQuestDetails, questDetailsOpts, useQuestDetails };
```

**Impact**:
- Can't use with Suspense
- Can't prefetch
- No queryOptions reusability
- Harder to test (not pure function)
- Error handling swallows errors

---

### 5. Import Organization (Medium Priority) 🟡

**Violation**: Imports not organized in documented order

**Rule**: `.cursor/rules/code-style.md` - Organize imports: React → External → Internal

**Files Affected**: Most files in the codebase

**Example from CompetitorsResultsView.tsx**:

```typescript
// ❌ BAD (Current - Mixed order)
import { useState, useRef, useMemo } from "react";
import { useObserver } from "@/hooks/use-observer";
import { AppLoaderIcon } from "@/components/icons/app-loader-icon";
import { Badge } from "@/components/ui/badge";
import type { Competitor } from "@/features/competitors/types";
// ... then external libraries later
import type * as Ttable from "@tanstack/react-table";
import { UserRoundIcon } from "lucide-react";

// ✅ GOOD (Should be - Organized)
// 1. React imports
import { useState, useRef, useMemo } from "react";

// 2. External libraries (alphabetically)
import type * as Ttable from "@tanstack/react-table";
import { UserRoundIcon, ExternalLinkIcon, StarIcon } from "lucide-react";

// 3. Internal imports (by category)
// Hooks
import { useObserver } from "@/hooks/use-observer";

// UI Components
import { Badge } from "@/components/ui/badge";
import { AppLoaderIcon } from "@/components/icons/app-loader-icon";

// Feature imports
import type { Competitor } from "@/features/competitors/types";
import { useWatchlist } from "@/features/competitors/api";

// Utils
import { cn, formatCompactNumber } from "@/lib/utils";
```

**Impact**:
- Harder to find imports
- Inconsistent style
- Merge conflicts more likely
- Violates documented standards

**Note**: This can be partially automated with ESLint rules

---

### 6. Missing Type Annotations (Low Priority) 🟢

**Violation**: Using `any` type without explanation

**Rule**: `.cursor/rules/code-style.md` - Never use `any` without comment

**Example from features/campaign/api.ts (line 33)**:

```typescript
// ❌ BAD
const updateQuestDetails = async (campaignId: string, payload: any) => {
  // ...
};

// ✅ GOOD
type UpdateQuestPayload = {
  status?: "active" | "paused" | "completed";
  title?: string;
  description?: string;
  // ... other fields
};

const updateQuestDetails = async (
  campaignId: string,
  payload: UpdateQuestPayload
): Promise<boolean> => {
  // ...
};
```

**Impact**:
- Loss of type safety
- Runtime errors not caught at compile time
- Harder to refactor

---

### 7. Theme Configuration (Medium Priority) 🟡

**Violation**: Hardcoded theme values in component

**Rule**: `.cursor/skills/design-system/SKILL.md` - Theme values in config

**File Affected**: `features/user/kol/components/token-overview.tsx` (lines 22-38)

**Current Code**:

```typescript
// ❌ BAD (Hardcoded in component)
const narrativeColors: Record<string, string> = {
  ai: "#3B82F6",
  defi: "#10B981",
  meme: "#EC4899",
  gamefi: "#8B5CF6",
  nft: "#6366F1",
  rwa: "#F97316",
  dao: "#EAB308",
  "vc-backed": "#6B7280",
  launchpad: "#06B6D4",
  privacy: "#EF4444",
  "yield-farm": "#84CC16",
  dex: "#059669",
  socialfi: "#7C3AED",
  metaverse: "#C026D3",
  zkproof: "#64748B",
};
```

**Should Be**:

```typescript
// ✅ GOOD (In lib/theme.ts or config file)
// lib/narrative-colors.ts
export const NARRATIVE_COLORS = {
  ai: "hsl(217, 91%, 60%)",      // Using HSL for consistency
  defi: "hsl(142, 76%, 36%)",
  meme: "hsl(330, 81%, 60%)",
  // ... etc
} as const;

export type NarrativeType = keyof typeof NARRATIVE_COLORS;

// Then import in component
import { NARRATIVE_COLORS } from "@/lib/narrative-colors";
```

**Impact**:
- Hard to update colors
- Can't be reused elsewhere
- Not part of design system
- Violates separation of concerns

---

## Phased Approach

### Phase 1: Quick Wins (1-2 hours)

Focus on low-effort, high-impact fixes that can be done quickly.

- [ ] **Fix import organization** (auto-fixable with ESLint)
  - [ ] Configure ESLint plugin for import order
  - [ ] Run auto-fix across codebase
  - [ ] Manually review changes
  - [ ] Files: All TypeScript/TSX files

- [ ] **Replace hardcoded colors** (15 instances)
  - [ ] `features/copilot/components/CopilotChatInterface.tsx` (line 319)
  - [ ] `components/CopilotDock.tsx` (line 106)
  - [ ] `app/followers-analytics/followers-analytics-content.tsx` (lines 1258, 1704)
  - [ ] `features/user/kol/components/smart-feed.tsx` (line 471)
  - [ ] `features/user/follower/components/followers-overview.tsx` (line 1056)
  - [ ] `features/project/components/mindshare-history-chart.tsx` (line 249)
  - [ ] `features/followers-analytics/components/table/action-bar.tsx` (line 63)
  - [ ] `features/campaign/create/components/form-step-2.tsx` (lines 719, 725, 1262)
  - [ ] `features/campaign/components/task-form-field.tsx` (lines 18, 31, 38, 39)

- [ ] **Add missing type annotations**
  - [ ] `features/campaign/api.ts` - Add proper types for `updateQuestDetails`
  - [ ] Search for other `any` types and add proper typing

- [ ] **Create ESLint rule** for import organization
  - [ ] Add `eslint-plugin-import`
  - [ ] Configure rules in `.eslintrc.json`

### Phase 2: Medium Effort (3-5 hours)

More substantial refactoring requiring careful changes.

- [ ] **Convert relative imports to `@/` aliases** (20+ files)
  - [ ] `features/project/components/` (all files)
    - [ ] `analytics/smart-accounts-metrics.tsx`
    - [ ] `analytics/engagement-metrics.tsx`
    - [ ] `analytics/geography-breakdown.tsx`
    - [ ] `analytics/analytics-tab.tsx`
    - [ ] `campaigns/campaigns-tab.tsx`
    - [ ] `campaigns/ai-agent-logs.tsx`
    - [ ] `campaigns/activity-feed.tsx`
    - [ ] `mindshare/` (all files)
  - [ ] `features/user/kol/components/`
    - [ ] `token-overview.tsx`
    - [ ] `smart-feed.tsx`
  - [ ] `features/user/follower/components/`
    - [ ] `followers-overview.tsx`
  - [ ] `features/user/profile/components/`
    - [ ] `profile-charts.tsx`
    - [ ] `earnings-table.tsx`
    - [ ] `transaction-history.tsx`
  - [ ] `features/campaign/create/components/`
    - [ ] `reward-info-box.tsx`

- [ ] **Refactor `features/campaign/api.ts` to 4-part pattern**
  - [ ] Create argument types
  - [ ] Refactor `fetchQuestDetails` to 4-part pattern
  - [ ] Refactor `updateQuestDetails` to 4-part pattern
  - [ ] Refactor `searchQuests` to 4-part pattern
  - [ ] Add proper error handling (throw, don't return null)
  - [ ] Export queryOptions for each function
  - [ ] Create hooks for each function
  - [ ] Update components using old API
  - [ ] Test all campaign-related features

- [ ] **Move narrative colors to theme config**
  - [ ] Create `lib/narrative-colors.ts`
  - [ ] Move colors from `features/user/kol/components/token-overview.tsx`
  - [ ] Convert hex to HSL for consistency
  - [ ] Export as const object with types
  - [ ] Update component to import from config
  - [ ] Document in design system skill

### Phase 3: Larger Refactor (1-2 days)

Significant effort requiring systematic changes across many files.

- [ ] **Replace `<img>` with Next.js `Image`** (85 instances across 44 files)
  
  **Preparation:**
  - [ ] Configure `next.config.js` with image domains
  - [ ] Create image optimization guide
  - [ ] Document pattern in performance skill
  
  **Implementation by feature:**
  - [ ] `features/competitors/components/` (5 instances)
    - [ ] `CompetitorsResultsView.tsx`
  - [ ] `features/campaign/components/` (15+ instances)
    - [ ] `quest-card.tsx`
    - [ ] `quests-grid.tsx`
    - [ ] `quest-table/column.tsx`
    - [ ] `quest-table/index.tsx`
    - [ ] `quest-creation-landing.tsx`
    - [ ] `task/task-details-modal.tsx`
    - [ ] `quest-type-badge.tsx`
  - [ ] `features/campaign/create/components/` (3 instances)
    - [ ] `form-step-2.tsx`
    - [ ] `add-task-modal.tsx`
  - [ ] `features/campaign/template/components/` (1 instance)
    - [ ] `template-edit-modal.tsx`
  - [ ] `features/user/` (10 instances)
    - [ ] `referral/components/table.tsx`
    - [ ] `profile/components/transaction-history.tsx`
    - [ ] `profile/components/earnings-table.tsx`
    - [ ] `kol/components/smart-feed.tsx`
    - [ ] `follower/components/followers-overview.tsx`
  - [ ] `features/project/components/` (3 instances)
    - [ ] `mindshare-visualization.tsx`
  - [ ] `features/community/components/` (2 instances)
    - [ ] `card-list.tsx`
  - [ ] `features/copilot/components/` (1 instance)
    - [ ] `CopilotChatInterface.tsx`
  - [ ] `components/` (30+ instances)
    - [ ] `Sidebar.tsx`
    - [ ] `Header.tsx`
    - [ ] `SocialCard.tsx`
    - [ ] `MobileBottomNav.tsx`
    - [ ] `KolListBuilder.tsx`
    - [ ] `KOLProfileHeader.tsx`
    - [ ] `KOLSearch.tsx`
    - [ ] `ResearchHub.tsx`
    - [ ] `update-wallet-dialog.tsx`
    - [ ] `campaigns/tabs/` (all tabs)
  - [ ] `app/` pages (10+ instances)
    - [ ] `my-profile/page.tsx`
    - [ ] `inactive-kols/page.tsx`
    - [ ] `claim/[winnerId]/page.tsx`
    - [ ] `add-wallets/page.tsx`
    - [ ] `profile/page.tsx`
    - [ ] `followers-analytics/`
    - [ ] `components/` (4 files)
  - [ ] Add proper alt texts for accessibility
  - [ ] Implement loading strategies (priority, lazy, eager)
  - [ ] Test image loading performance
  
  **Verification:**
  - [ ] All images load correctly
  - [ ] No broken images
  - [ ] Images are optimized (check network tab)
  - [ ] Alt texts are meaningful
  - [ ] Loading performance improved

- [ ] **Create image optimization guide**
  - [ ] Document Image component usage
  - [ ] Add to design system skill
  - [ ] Include examples for common patterns
  - [ ] Document when to use priority vs lazy loading

---

## Testing Strategy

### Automated Testing

- [ ] Run TypeScript compiler: `npm run type-check`
- [ ] Run linter: `npm run lint`
- [ ] Run existing tests: `npm test`
- [ ] Verify no console errors in dev mode

### Manual Testing

After each phase:

1. **Test affected features**
   - Navigate to all pages with changes
   - Verify functionality still works
   - Check for visual regressions

2. **Test across browsers**
   - Chrome
   - Firefox
   - Safari
   - Mobile browsers

3. **Performance verification**
   - Check Lighthouse scores
   - Verify image optimization
   - Check bundle size

### Regression Prevention

- [ ] Add ESLint rules to prevent future violations
- [ ] Document patterns in `.cursor/rules/`
- [ ] Create PR checklist for code reviews

---

## Rollout Plan

### Phase 1 Rollout
1. Create feature branch: `refactor/phase-1-quick-wins`
2. Make changes
3. Test thoroughly
4. Create PR with checklist
5. Review and merge
6. Monitor for issues

### Phase 2 Rollout
1. Create feature branch: `refactor/phase-2-imports-api`
2. Work in sub-branches for each major change
3. Test each change independently
4. Merge sub-branches to feature branch
5. Final testing
6. Create PR
7. Review and merge

### Phase 3 Rollout
1. Create feature branch: `refactor/phase-3-images`
2. Work in sub-branches by feature directory
3. Test each sub-branch
4. Merge incrementally
5. Monitor performance improvements
6. Create PR
7. Review and merge

---

## Completion Checklist

- [ ] Phase 1 completed and merged
- [ ] Phase 2 completed and merged
- [ ] Phase 3 completed and merged
- [ ] All tests pass
- [ ] No TypeScript errors
- [ ] No ESLint errors
- [ ] Documentation updated
- [ ] Code reviews completed
- [ ] Changes deployed to production
- [ ] Performance metrics improved
- [ ] Team trained on new patterns

---

## Notes

### Initial Audit - 2026-01-18

**Methodology:**
- Analyzed codebase against `.cursor/rules/` and `.cursor/skills/`
- Used grep to find pattern violations
- Manually reviewed critical files
- Prioritized by impact and effort

**Key Findings:**
- Most violations are in feature directories
- Some patterns (imports, colors) can be auto-fixed
- Image optimization is the largest effort
- API refactoring is high priority but only affects one file

**Recommendations:**
- Start with Phase 1 for quick wins
- Phase 2 should be done carefully (lots of files)
- Phase 3 can be done incrementally (by feature)
- Add ESLint rules to prevent regression

### Pattern Compliance Going Forward

After this refactoring:
1. **Enforce with tooling** - ESLint, TypeScript, Prettier
2. **PR checklist** - Verify patterns in code review
3. **Documentation** - Keep `.cursor/` files up to date
4. **Training** - Share patterns with team
5. **Regular audits** - Quarterly pattern compliance checks

---

## References

- **Rules**: `.cursor/rules/` - Mandatory patterns
  - `architecture.md`
  - `api-patterns.md`
  - `component-patterns.md`
  - `code-style.md`

- **Skills**: `.cursor/skills/` - Domain guides
  - `design-system/SKILL.md`
  - `table-system/SKILL.md`
  - `routing/SKILL.md`
  - `forms/SKILL.md`
  - `performance/SKILL.md`

- **Original Patterns**: `plan/agents.md`, `plan/table.agents.md`

---

**Audit Version**: 1.0  
**Last Updated**: 2026-01-18  
**Next Review**: After Phase 3 completion
