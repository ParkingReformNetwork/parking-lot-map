---
name: test-rigor
description: Go through the tests of an area or a branch for rules tested twice, weak assertions and missing cases
argument-hint: "[path or git ref, defaults to the whole branch]"
allowed-tools: Bash(git fetch *), Bash(git diff *), Bash(git merge-base *), Bash(git status *), Bash(git restore *), Bash(pnpm lint), Bash(pnpm check), Bash(pnpm test), Bash(pnpm -F * test *), Read, Edit, Write
---

Hold the tests of `$ARGUMENTS`, a path or a git ref, to
[`.claude/rules/tests.md`](../../rules/tests.md). Read it first: it is the source of truth for what a
good test is and which test owns a rule. This skill is only the way through the files.

With no argument, the scope is everything since `origin/main`: run `git fetch origin main`, then
`git diff $(git merge-base origin/main HEAD)`.

**Only tests, their helpers and their fixtures change.** Report a bug you find in the code; don't fix
it here.

## Before you start

Breaking rules means editing source files, and `git restore` puts them back. So if `git status` shows
an uncommitted change outside tests, stop and ask for it to be committed first.

Then read the area's source with its tests of every kind together: unit, browser and data. Two copies
of a rule are usually in different kinds. Note how many tests there are and how long they take.

## Three passes, in this order

1. **Overlap.** List the rules that more than one test states, and pick which test owns each. Also
   list tests of what the types or a library already guarantee. A test may go only once this has
   proved it isn't needed:
   1. Break the rule in the source, with one small edit.
   2. Run the tests that could notice. The test you mean to remove should fail, or the edit broke
      something else.
   3. If another test fails too, and for this rule, remove the first or cut it down to the connection.
      If none does, it stays.
   4. `git restore` the source file before you break the next rule.

   A test of what a library or the types guarantee has no rule of ours to break. Say that instead.
2. **Weak assertions.** Tighten a check that says less than it appears to, such as a partial match
   where full equality would work, or a CSS class standing in for what the visitor sees.
3. **Missing cases.** Walk the branches, error paths and boundaries in the source, and add a test for
   each that has none, in the kind that owns it. Skip inputs that the types make impossible.

There is no target for how many tests go. When a call is borderline, make it, and flag it in the
report.

## Finish

Check that `git status` shows no change outside tests, their helpers and their fixtures. Then run the
checks in `AGENTS.md` § Verifying a change.

Report:

- Each test removed or cut down, the rule broken to prove it, and the test that still fails for it.
- Each assertion tightened, and each test added with the case it covers.
- The number of tests and their time, before and after.
- Any bug found, and any borderline call.
