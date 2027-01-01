# Keep the repo healthy with little work

**Order**: PR 1 first, then PRs 2, 3 and 4 in parallel, then PR 5.

## Context

The repo gets little active development, so upkeep has to be cheap: few pull requests, and tests that can be trusted when one comes.

- **The popup tests fail at random.** In one batch, 9 of 12 runs failed on a busy machine. The dialog's `close` event comes a moment
  after the dialog closes, and only then does `fundraisingPopup.ts` save the dismissal. A test that reloads at once is too early, and a
  visitor who leaves at once may see the popup again.
- **Nothing updates the dependencies.** `pnpm audit` lists 16 advisories, all in build and test tools. What ships to visitors
  has none.
- **The deploys run two actions from a branch.** `appleboy/scp-action@master` and `appleboy/ssh-action@master` get the server's SSH key,
  so anyone who can push to either branch could take it.
- **An agent here starts with little.** `AGENTS.md` is all there is. Permissions live in one person's `settings.local.json`.

## Decisions

- **Dependabot runs monthly, with minor and patch updates in one pull request.** *Rejected: weekly, as in busier repos, because it would
  be most of this repo's activity.*
- **`posthtml` stays on 0.16.** Version 1 breaks the build, since Parcel 2.16 needs `^0.16.5`. Dependabot ignores its major versions.
- **Choices.js isn't part of this.** `city-picker.md` upgrades it with care.
- **Third-party actions are pinned to a commit**, with the version in a comment, which Dependabot keeps current. GitHub's own stay on
  their major version.
- *Rejected: caching dependencies in CI, because installing them takes about 5 seconds.*

## PR 1: The popup remembers a dismissal at once

- Save the dismissal in the handlers that close the dialog, and on its `cancel` event for Escape, instead of on `close`.
- The campaign ends on 2026-12-31, but these tests set their own clock, so they would keep failing at random.
- Run the popup tests with `--repeat-each=20` to show that it worked.

## PR 2: Take the pending updates

- Everything but `posthtml` and Choices.js. Tried on 2026-12-31: type checks, the build and the main map's tests passed with TypeScript
  7.1, Biome 2.6 and Playwright 1.66, apart from PR 1's popup test.
- Biome 2.6 reports four errors: the formatting of `pnpm-workspace.yaml`, `header.html` and `icon-sprite.html`, and a floating promise in
  `ParkingLotLoader.ts`. It also wants its own version in `$schema`.

## PR 3: Lock down the deploys

- Pin both `appleboy` actions. The latest releases are `scp-action` 1.0.0 and `ssh-action` 1.2.5, and `master` may be ahead of them, so
  read the difference first.
- All three workflows get `permissions: contents: read`.
- The staging deploy gets a `concurrency` group, so two quick merges can't copy files over each other.

## PR 4: Set up the repo for Claude Code

- `.claude/settings.json`: allow the commands that only read or check. Deny `gh pr merge`, and `gh workflow run`, which is how prod is
  deployed.
- A hook that formats each edited file with Biome.
- `.claude/rules/plans.md`, `/plan-adopt` and `/plan-advance`, brought over from my
  `anki-language-card-helper` repo, which these plans are modeled on.
- `AGENTS.md` says what `.claude/plans/` is for, and to check a change to styles or dependencies on a production build.

## PR 5: Turn on Dependabot

- `.github/dependabot.yml` for npm and GitHub Actions, as Decisions describes. It comes last, so that it opens with nothing to do.

## For me to do in GitHub's settings

Each is off today: Dependabot alerts, Dependabot security updates, secret scanning, and push protection.

## Verification

- `pnpm lint && pnpm check && pnpm test`.
- PR 3: watch the next deploy to staging, then one to prod, and open both maps.
