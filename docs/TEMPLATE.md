# [Plan Title]

**Created**: YYYY-MM-DD  
**Priority**: High | Medium | Low  
**Status**: Not Started | In Progress | Completed | Blocked | Cancelled  
**Estimated Effort**: X hours/days/weeks  
**Related Issues**: #123, #456  
**Assignee**: @username (optional)

## Context

Explain why this work is needed:

- What problem does this solve?
- What is the current state?
- What business/technical need does this address?
- Who requested this?

## Goals

What we want to achieve when this plan is complete:

- Primary goal: ...
- Secondary goal: ...
- Success criteria: ...

## Tasks

Break down the work into actionable, checkable tasks:

- [ ] Task 1: Clear, specific action
  - [ ] Subtask 1.1: Even more specific
  - [ ] Subtask 1.2: Can be checked off independently
- [ ] Task 2: Another action
- [ ] Task 3: Another action
  - [ ] Subtask 3.1
  - [ ] Subtask 3.2

### Phase 1 (Optional - for phased work)

- [ ] Phase 1 task 1
- [ ] Phase 1 task 2

### Phase 2

- [ ] Phase 2 task 1
- [ ] Phase 2 task 2

## Technical Details

Implementation notes, architectural decisions, patterns to follow:

### Approach

Describe the technical approach...

### Patterns to Follow

Reference existing patterns:
- Follow `.cursor/rules/api-patterns.md` for API structure
- Use `.cursor/skills/design-system/SKILL.md` for UI components
- See existing implementation in `features/xyz/`

### Code Examples

```typescript
// Example of how the code should look
type Example = {
  // ...
};
```

### Architecture Diagram (optional)

```
[Component A] --> [Component B]
      |               |
      v               v
  [Service]       [API]
```

## Files Affected

List of files that will be created, modified, or deleted:

**New Files:**
- `features/new-feature/api.ts`
- `features/new-feature/components/NewComponent.tsx`

**Modified Files:**
- `features/existing/api.ts` - Add new endpoint
- `components/Header.tsx` - Add new menu item

**Deleted Files:**
- `old-file.ts` - No longer needed

## Dependencies

Any dependencies or blockers:

- [ ] Depends on completion of plan #02
- [ ] Requires backend API endpoint: `POST /api/new-endpoint`
- [ ] Needs design mockups from design team
- [ ] Waiting on decision from team about approach

## Testing Strategy

How to verify the changes work correctly:

### Unit Tests

- [ ] Test file: `features/new-feature/api.test.ts`
- [ ] Test component: `components/NewComponent.test.tsx`

### Integration Tests

- [ ] Test flow: User can complete X action
- [ ] Test edge case: Y scenario

### Manual Testing

Steps to manually verify:

1. Navigate to /page
2. Click button X
3. Verify Y appears
4. Check console for errors

### Acceptance Criteria

- [ ] All existing tests pass
- [ ] New tests added and passing
- [ ] No console errors
- [ ] Works in Chrome, Firefox, Safari
- [ ] Mobile responsive

## Rollout Plan

How to safely deploy this change:

### Phase 1: Development
- [ ] Implement on feature branch
- [ ] Code review
- [ ] Merge to dev

### Phase 2: Staging
- [ ] Deploy to staging
- [ ] QA testing
- [ ] Stakeholder review

### Phase 3: Production
- [ ] Feature flag enabled (if applicable)
- [ ] Deploy to production
- [ ] Monitor for errors
- [ ] Gradual rollout to users

### Rollback Plan

If something goes wrong:
- Revert commit: abc123f
- Disable feature flag: `NEW_FEATURE_ENABLED`
- Alternative approach: ...

## Completion Checklist

Final verification before marking plan as complete:

- [ ] All code changes committed and pushed
- [ ] All tests pass locally
- [ ] CI/CD pipeline passes
- [ ] Code review completed and approved
- [ ] Documentation updated (if needed)
- [ ] Deployed to staging
- [ ] QA testing completed
- [ ] Deployed to production
- [ ] Verified in production
- [ ] Stakeholders notified
- [ ] This plan file updated with final status

## Notes

Document decisions, blockers, changes as work progresses:

### 2026-01-XX: Initial Planning
- Decision: Using approach A instead of B because...
- Considered alternatives: X, Y, Z

### 2026-01-XX: During Development
- Blocker: Discovered issue with...
- Workaround: Implemented temporary solution...
- Changed approach: Instead of X, now doing Y because...

### 2026-01-XX: Completion
- Final notes: ...
- Lessons learned: ...
- Follow-up work needed: Create plan #XX for...

## References

Links to relevant resources:

- Design: [Figma link]
- PRs: #123, #456
- Issues: #789
- Documentation: [Link]
- Related plans: `02-related-plan.md`
- Discussion: [Slack thread / Meeting notes]

---

**Template Version**: 1.0  
**Last Updated**: 2026-01-18
