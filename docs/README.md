# Development Plans Documentation

Welcome to the centralized planning system for the Dopamyn Web project. This directory contains actionable development plans, refactoring tasks, and technical debt tracking.

## Purpose

This `docs/` directory serves as the single source of truth for:
- **Planned Work** - What needs to be built or refactored
- **Technical Debt** - Known issues and improvements needed
- **Refactoring Plans** - Systematic code improvements
- **Feature Development** - New feature implementation plans

## Quick Start

### For Developers

1. **Find your plan** - Browse numbered files (01, 02, 03...)
2. **Read the plan** - Understand context, goals, and tasks
3. **Check off tasks** - As you complete work, update checkboxes: `- [ ]` → `- [x]`
4. **Commit updates** - Commit the updated plan file with your code changes
5. **Mark complete** - Update status to "Completed" when done

### For Team Leads / Project Managers

1. **Use the template** - Copy `TEMPLATE.md` to create new plans
2. **Number sequentially** - Find the next available number
3. **Set priority** - Mark as High, Medium, or Low
4. **Assign work** - Reference in GitHub issues or assign directly

## File Naming Convention

### Format

```
##-short-description.md
```

### Examples

- `01-code-patterns-audit.md` - First plan (audit report)
- `02-refactor-campaign-api.md` - API refactoring plan
- `03-image-optimization.md` - Image optimization work
- `04-add-notifications.md` - New feature implementation

### Finding the Next Number

```bash
# List all plans to see the latest number
ls docs/[0-9]*.md | tail -1

# Example output: docs/03-something.md
# Your next plan should be: 04-new-plan.md
```

### Benefits

- ✅ **Simple ordering** - Natural sequential progression
- ✅ **Easy to reference** - "Check plan 02" is clear
- ✅ **No confusion** - No dates to remember or conflict
- ✅ **Quick lookup** - `ls docs/*.md` shows perfect order

## Status Tracking

### Using Checkboxes

All tasks use markdown checkboxes:

```markdown
## Tasks

- [ ] Task not started
- [x] Task completed
- [ ] Parent task
  - [x] Subtask 1 completed
  - [ ] Subtask 2 in progress
```

### Status Values

Each plan has a status header:

- **Not Started** - Plan created but work hasn't begun
- **In Progress** - Active development
- **Blocked** - Waiting on dependencies or decisions
- **Completed** - All tasks done and merged

### Tracking Progress

1. **Initial State** - All checkboxes empty `- [ ]`
2. **During Work** - Check off completed tasks `- [x]`
3. **In Commits** - Include plan updates with code changes
4. **View History** - `git log docs/01-plan.md` shows progress
5. **Completion** - All boxes checked + status = "Completed"

## Plan Structure

Each plan follows this structure:

1. **Header** - Title, metadata (priority, status, effort)
2. **Context** - Why this work is needed
3. **Goals** - What we want to achieve
4. **Tasks** - Checkbox list of actionable items
5. **Technical Details** - Implementation notes
6. **Files Affected** - List of files to change
7. **Testing Strategy** - How to verify
8. **Completion Checklist** - Final verification steps
9. **Notes** - Additional context, decisions

See `TEMPLATE.md` for the full structure.

## Workflow

### Starting New Work

```bash
# 1. Find the plan
cat docs/03-some-feature.md

# 2. Create a feature branch
git checkout -b feature/03-some-feature

# 3. Start checking off tasks as you work
# Edit the plan file to mark tasks complete

# 4. Commit both code AND plan updates
git add docs/03-some-feature.md
git add features/something/new-file.tsx
git commit -m "feat: implement task 1 from plan 03"
```

### During Development

```markdown
## Tasks

- [x] Task 1 - Completed on 2026-01-20
  - [x] Subtask 1.1
  - [x] Subtask 1.2
- [ ] Task 2 - In progress
  - [x] Subtask 2.1
  - [ ] Subtask 2.2 - BLOCKED: Waiting on API endpoint
- [ ] Task 3
```

**Add notes about blockers, decisions, or changes:**

```markdown
## Notes

- **2026-01-20**: Decided to use TanStack Query instead of SWR (better TypeScript support)
- **2026-01-21**: Blocked on Task 2.2 - API endpoint not ready. Will skip and return.
- **2026-01-22**: Found better approach for Task 3 - see PR #123
```

### Completing Work

1. **Check all tasks** - Ensure all checkboxes are marked
2. **Update status** - Change status to "Completed"
3. **Add completion date** - Note when finished
4. **Final commit** - Commit the completed plan
5. **Leave in place** - Don't delete, keep for reference

```markdown
**Status**: Completed
**Completed**: 2026-01-22
```

## Integration with Cursor

This documentation system complements the `.cursor/` directory:

| Directory | Purpose | Usage |
|-----------|---------|-------|
| `.cursor/rules/` | How to write code | Mandatory patterns (always enforced) |
| `.cursor/skills/` | Domain expertise | Opt-in guides (loaded when relevant) |
| `docs/` | What to build | Actionable plans (what to work on) |

### How AI Agents Use This

When you work with Cursor AI:

1. **AI reads rules** - Automatically follows patterns from `.cursor/rules/`
2. **AI reads skills** - Loads relevant guides from `.cursor/skills/` when needed
3. **AI reads plans** - Can reference `docs/` to understand planned work
4. **AI suggests code** - Implementations align with both patterns and plans

Example:
```
You: "Start work on plan 02"
AI: [Reads docs/02-refactor-campaign-api.md]
AI: [Reads .cursor/rules/api-patterns.md]
AI: "I see plan 02 requires refactoring to the 4-part API pattern. 
     Let me help you implement that following our documented patterns..."
```

## Creating New Plans

### Step 1: Find Next Number

```bash
ls docs/[0-9]*.md | tail -1
# Output: docs/03-something.md
# Next number: 04
```

### Step 2: Copy Template

```bash
cp docs/TEMPLATE.md docs/04-my-new-plan.md
```

### Step 3: Fill In Details

Edit the plan with:
- Clear title and context
- Specific, actionable tasks
- Priority and effort estimates
- Files that will be affected
- How to test/verify

### Step 4: Commit and Share

```bash
git add docs/04-my-new-plan.md
git commit -m "docs: add plan 04 for new feature"
git push
```

## Best Practices

### Do ✅

- **Be specific** - Clear, actionable tasks
- **Update regularly** - Check off tasks as you complete them
- **Add notes** - Document decisions and blockers
- **Reference code** - Link to files, PRs, issues
- **Keep it current** - If plans change, update the doc
- **Small tasks** - Break large tasks into checkable subtasks

### Don't ❌

- **Don't delete plans** - Keep completed plans for reference
- **Don't skip updates** - Always mark tasks as done
- **Don't be vague** - "Fix bugs" is not a task, "Fix login timeout bug in auth.ts" is
- **Don't duplicate** - Check existing plans before creating new ones
- **Don't leave stale** - Update or mark as "Cancelled" if abandoned

## Tips

### Breaking Down Large Tasks

❌ **Bad:**
```markdown
- [ ] Implement authentication system
```

✅ **Good:**
```markdown
- [ ] Implement authentication system
  - [ ] Create auth context and hook
  - [ ] Add login API endpoint
  - [ ] Add logout functionality
  - [ ] Implement token refresh
  - [ ] Add auth middleware
  - [ ] Update routes with protection
```

### Tracking Blockers

```markdown
- [ ] Task 3 - BLOCKED
  - Reason: Waiting on API endpoint from backend team
  - Expected: 2026-01-25
  - Workaround: Using mock data for now
```

### Referencing Code

```markdown
- [x] Update campaign API
  - Changed: `features/campaign/api.ts`
  - PR: #145
  - Commit: abc123f
```

## Common Questions

**Q: Should I delete completed plans?**  
A: No, keep them for reference. They document what was done and why.

**Q: What if priorities change?**  
A: Update the priority in the plan header. Add a note explaining the change.

**Q: Can I work on plans out of order?**  
A: Yes! Numbers show creation order, not execution order. Check status to see what's available.

**Q: What if a plan becomes irrelevant?**  
A: Update status to "Cancelled" and add a note explaining why.

**Q: Should every PR have a plan?**  
A: No. Small bug fixes and minor tweaks don't need plans. Use for significant work.

## Getting Help

- **Questions about plans?** Ask your team lead
- **Questions about patterns?** Check `.cursor/rules/`
- **Questions about features?** Check `.cursor/skills/`
- **Questions about code?** Ask Cursor AI with `@docs` reference

## Example Plans

Current plans in this directory:

- `01-code-patterns-audit.md` - Comprehensive audit of code pattern violations
- More plans will be added as work is planned...

---

**Last Updated**: 2026-01-18  
**Maintained By**: Development Team
