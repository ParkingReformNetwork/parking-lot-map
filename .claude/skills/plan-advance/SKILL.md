---
name: plan-advance
description: Update a plan for the PR that does one of its steps, by folding the step away, or marking it done when other steps land in parallel
argument-hint: "<plan-file-path> [fold|mark] [merged-commit-sha]"
allowed-tools: Bash(git fetch *), Bash(git diff *), Bash(git show *), Bash(git merge-base *), Bash(git log *), Bash(git status), Bash(git rm *), Read, Edit, Write
---

`$ARGUMENTS` is `<plan-file-path> [fold|mark] [merged-commit-sha]`.

This usually runs at the end of a long session, where re-reading the context on every turn costs more
than the work. Batch independent calls into one turn, and don't re-fetch what's already in context.

## Fold or mark

- **Fold** deletes the PR's section and rewrites the plan for what's left. It suits a PR that the rest
  wait for.
- **Mark** adds `(done)` to the PR's heading and changes little else. It suits a PR that lands while
  others from the plan are open, since a fold would conflict with every one of them.

Without an argument, the `**Order**` line under the plan's title decides. Mark a PR that the line puts
in parallel with others. Fold one that lands alone, such as the first when the rest wait for it. A plan
with no such line lands in sequence, so fold.

## Scope the diff

- **No sha, the common case**: the current branch against `origin/main`, committed or not. In one
  turn, `Read` the plan, and in one Bash call run `git fetch origin main`, `git status --short` and
  `git diff --stat $(git merge-base origin/main HEAD)`. The fetch matters because a stale merge-base
  makes landed work look unlanded. Don't use `...HEAD`, which drops what isn't committed. Say in the
  report whether the branch was clean.
- **A sha**: a precursor already squash-merged to `origin/main`. The diff is `git show <sha>`.

Then know the full diff, not just the stat, because a follow-up commit or an uncommitted edit is where
a rename or a reversed decision happened. Fetch only the files whose edits you no longer see in this
conversation. Leave out lockfiles, snapshots and binary files.

## Find the seam

The diff should implement one `## PR N` section: the first that isn't done, unless the PRs land in
parallel. If it spans two sections, or covers only part of one, say so before doing anything else; don't
guess silently.

If the plan isn't in the shape `.claude/rules/plans.md` defines, update it anyway, and say in the report
that `/plan-adopt` would have reshaped it.

## To mark

Every line you touch can conflict with another open PR, so touch few:

1. **Change the heading** to `## PR N (done): <title>`. Keep every number as it is.
2. **Correct the section where the code came out differently**, such as a renamed file or a reversed
   decision. Add here anything a later PR needs to know, since no other PR edits this section.
3. **Edit elsewhere only what would now mislead** whoever does a remaining PR. `grep` the plan for each
   name that the PR changed or dropped.

Leave the rest alone, and don't rewrap a paragraph.

## To fold

Rewrite, don't annotate. The plan should read as if freshly written for what remains, with no trace of
a changelog:

1. **Delete the landed PR's section wholesale**, and any already marked `(done)`. They are instructions
   for work that's done.
2. **Carry forward only what's load-bearing.** A decision, invariant or rationale that still
   constrains a *later* PR moves into `## Context` or `## Decisions`, in the plan's own voice. Let the
   rest go; it's in the PR's history.
3. **Reconcile every reference against what shipped, not what was planned.** Across `Context`,
   `Decisions` and each remaining PR, list the filenames, functions, types and API shapes named. Check
   them all against the current code with one `grep -n`, and read a whole file only when the grep can't
   settle a shape. Plans are often stale here, even after a small PR. Where the branch changed course,
   its last commit is what counts.
4. **Renumber what's left from PR 1**, with its cross-references and the `**Order**` line. Drop that
   line once no PRs are left to land in parallel.
5. **Keep the plan's density and prose style**, `*Rejected: …*` lines included. Don't flatten it into
   terse bullets.
6. **Update `## Verification`**: drop steps the landed PR's own tests now cover.

Make these changes in place, since writing the whole file back outputs every unchanged line. Delete
the section by its heading range, renumber in one scripted pass, and `Edit` only the prose that
changes. Write the whole file only when most of it changes.

## When that was the last PR

If no other `## PR N` section is left to do, `git rm` the plan in this same PR, whether you would have
folded or marked. Don't archive it: a plan on `main` always means unfinished work, and the merged PRs
are the record.

When marking, go by the plan on `origin/main`, since your branch may not have the latest marks. If the
only others left are in open PRs, mark this one, and say in the report that the last to merge deletes the
plan.

If its follow-ups name work someone intends to do, say so and ask. The answer is usually still to
delete the plan, and to file those follow-ups where work is tracked.

## Report

Before writing, say which PR section you will fold or mark, what moves into Context or Decisions and why
it's load-bearing, and each reference that changes because the code diverged (old → new). Then write the
file, and note any new PR numbering. Give each item one line where one will do, and don't restate the
plan.
