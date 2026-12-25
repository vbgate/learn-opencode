---
title: "B2 Refactoring & Testing: Safe Legacy Cleanup, Characterization Tests & Edge Cases"
subtitle: "Characterization tests first, small verified refactors, /undo safety net, and unbiased review"
course: "OpenCode Practical Course"
stage: "Stage 4"
lesson: "B2"
duration: "25 minutes"
practice: "25 minutes"
level: "Advanced"
description: "Refactor legacy code safely with OpenCode v2: lock existing behavior with characterization tests first, plan small incremental refactors, verify every step with tests and /undo, and eliminate brittle mock-heavy unit tests."
tags:
  - "Refactoring"
  - "Unit Testing"
  - "TDD"
  - "Code Quality"
prerequisite:
  - "B1 Everyday Engineering Workflow"
---

# B2 Refactoring & Testing: Refactor Legacy Code Without Breaking Production

> 💡 **TL;DR**: 90% of failed refactors happen because code gets rewritten without a safety net. Use OpenCode to write **characterization tests** first, then move through **`Plan` smell breakdown → `Build` one small structural change at a time → run tests every step (`/undo` on red) → targeted edge-case tests**.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/4-scenarios/coder-refactor-notes.mini.webp"
     alt="B2 Refactoring & Testing Notes"
     data-zoom-src="/images/4-scenarios/coder-refactor-notes.webp" width="1200" height="669" decoding="async" fetchpriority="high" />

---

## What You'll Be Able to Do

- Wrap untested legacy modules in characterization tests before touching a single line of production code
- Diagnose code smells in `Plan` mode and split risky rewrites into safe, verifiable steps
- Refactor incrementally in `Build` mode with shell test gates and `/undo` rollback
- Systematically close edge-case gaps while avoiding brittle, mock-heavy "fake green" tests

---

## 🎒 Before You Start

- [ ] Completed [B1 Everyday Engineering Workflow](./coder-daily)
- [ ] Have a real module you want to clean up or cover with tests (start from a clean Git working tree)

---

## The 4 Iron Rules of Safe Refactoring

```text
1. Lock behavior: write characterization tests first until green (zero source edits)
        ↓
2. Split small: Plan lists smells and step order—never one giant rewrite
        ↓
3. Stay green: Build makes 1 structural edit at a time, runs tests (/undo on red)
        ↓
4. Harden edges: once clean and modular, add null/boundary/error/concurrency tests
```

### Common Code Smells & Safe Refactoring Moves

| Code Smell | Signal | Safe Structural Move | Risk |
| --- | --- | --- | --- |
| **God Function** | 60+ lines mixing validation, calculation, and I/O | Extract pure calculation helpers first and test them directly | Low |
| **Deep Nesting** | 4+ levels of `if/else` forcing mental backtracking | Flatten control flow with early returns (guard clauses) | Low |
| **Hidden Side Effects** | Helper mutates global state or writes to DB mid-read | Separate queries from commands; inject external dependencies | Medium |
| **Copy-Paste Drift** | Similar rules duplicated across 3 files with subtle drift | Run `@explore` to map every caller first, then unify | Medium |
| **Brittle Tests** | Renaming a private variable breaks 12 tests | Assert public input/output contracts and remove internal mocks | Low |

---

## Hands-On Playbook: Refactor a Legacy Module in 4 Safe Steps

### Step 1: Map Callers with `@explore` & Write Characterization Tests First

Before editing legacy code, map every caller and pin current behavior in tests **without changing source code**:

```text
@explore Find every caller across the repository that imports from @src/utils/orderPricing.ts, listing file paths and how each export is used.
```

Then in **`Build`** mode:

<AdInArticle />

```text
Do NOT edit @src/utils/orderPricing.ts yet.
Write characterization tests for all exported functions in src/utils/orderPricing.test.ts using our existing test runner:
1. Assert public contracts only (inputs → return values / thrown errors / side effects), never private internals
2. Cover normal pricing, stacked discounts, rounding behavior, and existing error paths
3. Run the test file immediately to confirm a green baseline before any refactoring
```

::: warning ⚠️ What If You Spot a Bug While Writing Characterization Tests?
Do **not** fix the bug during pure refactoring. Document it with a `// NOTE: existing behavior; fix in a separate PR` comment and keep structural refactoring strictly separate from behavioral changes so `git bisect` stays crystal clear.
:::

---

### Step 2: Switch to `Plan` (`Shift+Tab`) for Smell Audit & Step Breakdown

With your green safety net in place, switch to read-only `Plan` mode:

```text
@src/utils/orderPricing.ts @src/utils/orderPricing.test.ts

Without changing any public signature or existing behavior, audit code quality and propose an incremental refactoring plan:
1. List the top 3 smells hurting readability or testability (with line numbers and severity)
2. Break the cleanup into 3 independent small steps that each keep existing tests green
3. Explicitly call out what NOT to touch (avoid over-abstraction)
```

### Step 3: Switch to `Build` (`Shift+Tab`) and Execute One Step at a Time

Feed one step per turn and require a test run after every edit:

```text
Execute step 1 of the plan: extract coupon validation out of calculateTotal into a pure helper validateCoupons, using early returns to remove 4 levels of nesting.
Constraints:
- Keep all exported signatures identical
- Run src/utils/orderPricing.test.ts immediately after editing to verify zero regressions
```

If green, proceed to steps 2 and 3. If a step breaks tests in a confusing way, run **`/undo`** back to the last green state and break the step down further.

### Step 4: Fill High-Risk Edge-Case & Boundary Tests

Once functions are small and pure, previously buried branches become trivial to test:

```text
@src/utils/orderPricing.ts @src/utils/orderPricing.test.ts

Review the refactored code and add missing high-risk edge-case tests using clear Arrange-Act-Assert structure:
1. Empty & invalid inputs (null, undefined, empty arrays, negative amounts, NaN)
2. Thresholds & floating-point precision (0.1 + 0.2, discount threshold boundaries, >100% discount)
3. Error & async edge cases (duplicate coupon application, downstream rejection handling)
Run the suite and report coverage changes.
```

You can also press `!` on an empty prompt to pipe real coverage gaps straight into the conversation:

```bash
!npx vitest run --coverage src/utils/orderPricing.test.ts
```

---

## Preventing AI "Fake Green" Tests

Add these three guardrails directly to your prompts or `AGENTS.md`:

1. **No mocking the unit under test**: Only mock external I/O (network, clock, database)—never mock internal helpers of the module being tested.
2. **Concrete hand-verified expected values**: Never duplicate the production formula inside the test assertion; assert concrete business examples (e.g., `$199` with `$20 off $100+` equals `$179`).
3. **Never weaken baseline assertions during refactoring**: Explicitly forbid modifying characterization test expectations just to make a broken refactor pass.

### Independent Test-Quality Review Before Committing

```text
@general Run git diff and audit both the refactor and new tests:
1. Flag any weakened assertions or excessive mocks that would miss real regressions
2. Check whether the refactor genuinely improved clarity or added unnecessary abstraction
3. Call out any high-risk production edge cases still untested
```

---

## Checkpoint ✅

- [ ] Locked existing behavior with passing characterization tests before editing production code
- [ ] Planned small incremental steps in `Plan` mode and verified every `Build` step with tests
- [ ] Added concrete null, boundary, precision, and error-path tests without mock-heavy "fake green" traps
- [ ] Audited the final `git diff` with an independent `@general` subagent

---

## Common Pitfalls

| Symptom | Cause | Fix |
| --- | --- | --- |
| Refactoring silently broke existing behavior | Edited code without characterization tests or mixed behavior changes with cleanup | Lock behavior with tests first; split refactor and feature/fix commits |
| AI rewrote a 200-line file in one giant unreadable diff | Unconstrained prompt without incremental steps | Execute one named refactoring move per turn and run tests after each |
| 90% line coverage yet bugs still slip to production | Over-mocking or happy-path-only assertions | Mock only external I/O; assert concrete edge/error outcomes |
| Flaky tests depending on execution order | Shared mutable global state across cases | Build fresh fixtures per test (AAA) and reset state in `beforeEach` |

---

## Next Lesson Preview

> Next in **B3 Docs & Git**, learn how to automate README updates, API docs, clean commits, and PR descriptions with OpenCode.
>
> Next lesson: **[B3 Docs & Git](./coder-docs-git)**.
