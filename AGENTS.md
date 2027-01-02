<!--
Claude Code loads this file into every session, through CLAUDE.md. Keep it to what every task
needs, under about 200 lines: guidance for one part of the repo goes in `.claude/rules/` with a
`paths:` glob, which loads only when a matching file is opened, and a procedure goes in a skill.
Run `/doctor prompt-audit` now and then for instructions that have gone stale.
-->

# Agent guide

The Parking Lot Map for the Parking Reform Network: a Leaflet map that shows how much of a downtown
is parking, one city at a time, with a score card.

**The code is the source of truth.** When a doc disagrees with the code, the code wins and the doc
is a bug to fix. Commands are defined in each `package.json`, and the [README](README.md) says when
to use them.

## Where code goes

- `packages/shared/` is the map that both apps are made of: TypeScript, Sass and HTML.
- `packages/primary/` is the map at https://parkingreform.org/parking-lot-map/, and `packages/ct/`
  the Connecticut one at https://parkingreform.org/ct-parking-lots/. Each holds its city data and
  what differs from the other, such as its score card.
- `packages/scripts/` adds and updates city data.

## Design constraints

- **No frameworks.** It is vanilla TypeScript, with Leaflet and Choices.js. State is held in our own
  `Observable`, and the README shows how its parts connect.
- **Loading has to be fast.** Think about what a visitor downloads, and when: cache it, or load it
  lazily.
- **The map is often embedded in an iframe**, as small as 335×600.
- **Ask before adding a dependency**, including a dev dependency. Prefer the standard library, then
  first-party code when it is simple to write.
- **City data is large.** Search the GeoJSON with `grep` or `jq` rather than read a file whole. The
  README says which script writes each file.

## How we write code

Context beats dogma: sometimes DRY is right, sometimes WET. Beyond that, the defaults we want
differ from an agent's defaults:

- **Solve it the simplest way.** Future needs are hard to predict; simple code is the easiest
  to refactor, so no premature generalization.
- **Keep the abstraction level a reader can hold**, about seven things at once: helper
  functions, whitespace, data structures.
- **Immutable by default**, and `map`/`filter`/`reduce` over an unconstrained `for` loop when
  they read better.
- **Make illegal states unrepresentable**: algebraic data types and `pkg: "primary" | "ct"`,
  not `pkg: string`.
- **Composition over inheritance; classes are often overkill**, and keep class-level state
  minimal.
- **Early returns**, so the main logic is not nested. **Extract pure functions** from impure
  ones; they are what tests reach easily.
- **Use `async`/`await`**, not promise chains.
- **Don't bind a local that only renames** something already named; inline the access instead. A
  local that names a computed value, or adds meaning, is fine.
- **Add tests with new behaviour, and test each rule once.** Before you plan or write a test, read
  `.claude/rules/tests.md`.

### Comments and docs

Our worry is not too few docs; it is docs that quietly stop being true. Prefer self-documenting code:
a good name beats a comment explaining a bad one. Write the comment the code cannot say, such as a
browser quirk or a subtle edge case, and give it the room it needs. If a reader could recover the fact
from the code, the types or the test name, leave it out.

- **Put it on the thing it explains**: the line, or the file header when it holds across the file.
- **Say it once, and briefly.** Name the file that holds a fact, rather than repeat its file tree or
  config values. If a refactor that changes no behaviour would force a doc edit, the doc describes
  mechanism: fix the doc.
- **Record rejected alternatives as one-liners** (`*Rejected: X because Y.*`), but only when someone
  is likely to relitigate the decision. **Mark anything unresolved `**Open:**`** so it is greppable.
- **The README covers what someone runs**, not how the build is wired.

## What a visitor reads

Visitors range from parking experts to people who have never thought about parking, in many countries.
Before you write anything they read, even as a draft in a plan, read
`.claude/rules/writing-for-visitors.md`.

## How the page looks

Before you plan, mock up or change how anything on the page looks, read `.claude/rules/design.md`.

## Verifying a change

Run `pnpm lint && pnpm check && pnpm test` before saying a change works, however narrow the change.
While iterating, run one package's tests matching a file name with `pnpm -F primary test scorecard`.

- **Other sessions may be at work in other worktrees.** Tests start their own server, so they are safe
  to run at the same time. `pnpm start` takes the next port when 1234 is taken, so open the URL it
  prints: 1234 may be another worktree's. Stop only the servers you started.
- **Don't create a worktree unless asked.** Work in the checkout your session started in, and start each
  change with a new branch there: `git switch --no-track -c <branch> origin/main`. If the checkout has
  uncommitted changes you didn't make, or another session is using it, ask rather than add a worktree:
  sessions in the same one share its Git index and its `dist/`.
- **Worktrees share `git stash`**, so set work aside with a commit instead.
- **A change to styles, dependencies or the build** also needs a production build, which can behave
  differently, and is what CI tests: `pnpm -F primary build`, then `pnpm -F primary test-dist`, and
  the same for `ct`.
- **A change to what a visitor sees** needs `pnpm screenshots:update`. Look at each image it rewrote, and
  find out why if you didn't expect it to change. Commit the images, where the reviewer sees the change, so
  the PR description needs none. A new state that looks different needs a new image: see
  `.claude/rules/tests.md`.
- **Also open the page** for what the images leave out: the map's background, anything that moves, and
  Safari.
- **The map's background is off when you run `pnpm start`**, and the browser logs an error for each tile it blocked.
  Stadia Maps limits how many tiles localhost can load. When the background matters, such as for the colors of the lots
  or the boundary, add `?tiles` before the `#`: `http://127.0.0.1:1234/?tiles#parking-reform-map=atlanta-ga`. Load it as
  few times as you can. `serve-dist` always loads the tiles. Give the user links with `?tiles`.

A change that typechecks but has not been run is not verified. Report what you actually ran; if
something is failing or you skipped a step, say so. A test that fails and then passes unchanged
is a flake: name it in your report, but don't stop to fix it unless asked.

## Plans and PRs

- **`.claude/plans/` holds a plan per multi-step change in flight**, named for its feature. `ls` it
  before starting a change, and read a plan only when its name covers what you were asked to do. A
  plan is where the work was headed, not a spec: where the code has since moved on, the code wins, so
  say so rather than follow the plan into a design it already abandoned. Improve on its design where
  you see a better way, and say in the PR what you changed.
- **A PR that does a step of a plan also updates the plan.** Run `/plan-advance` before you open the
  PR, without being asked.
- **Keep PRs as small and focused as feasible**, for review and for `git bisect`. We squash-merge, so
  a PR can have as many commits as you want. Use "prefactor" PRs that refactor in anticipation of a
  feature without adding it yet.
- **Keep PR descriptions concise, and fit them to the change.** There is no template: a small fix may
  need only its title, and a complex change may need a longer explanation. Say why, and what the
  reviewer has to know or do. Leave out what the diff shows, including that a plan was updated, and
  don't say that the usual checks passed, since CI runs them. Mention testing only when it tells the
  reviewer something more.
- **Before committing, read `git status` and the diff** for secrets and absolute home paths. This
  repo is public.
- **Merging to `main` deploys to staging.** Merging and deploying to production are a maintainer's.
- **Don't touch CI, the deploys, or the guardrails in `.claude/settings.json`**, unless that is the
  task.
