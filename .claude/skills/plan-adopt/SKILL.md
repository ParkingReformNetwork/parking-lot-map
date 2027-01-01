---
name: plan-adopt
description: Bring a Claude Code plan mode plan into `.claude/plans/` under a name that will still route correctly months later
argument-hint: "[source-path] [feature-name]"
allowed-tools: Bash(ls *), Bash(cat *), Bash(head *), Read, Write, Edit
---

Plan mode names a plan in `~/.claude/plans/` for the opening words of its prompt, such as
`i-want-to-implement-kind-lovelace.md`. Agents pick a plan by its filename alone, so this skill gives
it a name that routes and the shape `/plan-advance` edits.

## Find the source

`$ARGUMENTS` may be a source path, a feature name, both, or nothing.

- Path given → use it.
- Otherwise → the plan for the work in this conversation. If plan mode wrote it this session, it is the
  most recently modified file in `~/.claude/plans/` (`ls -t ~/.claude/plans/ | head -5`). Confirm
  against its `# Title` and opening paragraph, and ask rather than guess if several are plausible.
- If the plan exists only in this conversation, write it out directly.

## Name it

Derive the filename from the plan's `# Title`, not from the prompt: kebab-case, articles dropped, so
`# The report page` → `report-page.md`. Someone handed an unrelated task should be able to tell from
the filename alone whether this plan bears on it. Prefer the feature's name in the product over the
mechanism that implements it, and drop `plan`, `new` and `implement`, which are true of every plan.

A collision with an existing plan usually means the two are the same work. Say so and ask; don't append
a number.

## Shape it, keeping every word that matters

Read `.claude/rules/plans.md` first, which defines the shape. `/plan-advance` works by those headings
alone. Restructure, don't rewrite: move and retitle sections, but keep their prose, decisions and
`*Rejected:*` lines as written, and never drop content.

- **PRs nested or labeled differently** (`### PR 1` under a `## The app changes` heading, `## Step
  2`, `### A. …`, an execution-order list) → each becomes a top-level `## PR N: <title>` in landing
  order, which replaces any execution-order list. If the plan says that some can land in parallel, that
  goes in an `**Order**` line under the title.
- **Background spread across sections** (`## Product`, `## Facts established`, `## Architecture`)
  → `### ` subsections of `## Context`. Settled choices go under `## Decisions`.
- **No `## Context`** → lift the plan's own opening into one. Don't write rationale the plan
  doesn't give.
- **No PR breakdown** → if the work is one PR, it's `## PR 1`. If it is clearly several, but the
  plan doesn't say where they split, propose a split and ask before writing it.
- **Several features in one plan** (often a `## Plan files to create` section) → adopt each as its
  own file, repeating the shared background only where each one needs it.
- **No `## Verification`** → leave it out, and say so. Don't invent steps.

Report the source path, the new path or paths, why each name will route, and every structural
change (old heading → new heading), so they can be checked against the source.
