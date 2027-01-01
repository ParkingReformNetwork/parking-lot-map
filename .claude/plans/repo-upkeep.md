# Keep the repo healthy with little work

## Context

The repo gets little active development, so upkeep has to be cheap: few pull requests, and tests that can be trusted when one comes.

- **Nothing updates the dependencies.** `pnpm audit` lists 16 advisories, all in build and test tools. What ships to visitors
  has none.
- **Dependabot's security updates are on, but fail.** They report `security_update_not_possible` for most of the open alerts, which are
  in packages that ours pull in, such as `follow-redirects` and `browserslist`.

## Decisions

- **Dependabot runs monthly, with minor and patch updates in one pull request.** *Rejected: weekly, as in busier repos, because it would
  be most of this repo's activity.*
- **`posthtml` stays on 0.16.** Version 1 breaks the build, since Parcel 2.16 needs `^0.16.5`. Dependabot ignores its major versions.
- **Choices.js isn't part of this.** `city-picker.md` upgrades it with care.
- **Every action is pinned to a commit**, GitHub's own included, with the version in a comment, which Dependabot keeps current.
- *Rejected: caching dependencies in CI, because installing them takes about 5 seconds.*

## PR 1: Take the pending updates

- Everything but `posthtml` and Choices.js. Tried on 2026-12-31: type checks, the build and the main map's tests passed with TypeScript
  7.1, Biome 2.6 and Playwright 1.66.
- Biome 2.6 reports four errors: the formatting of `pnpm-workspace.yaml`, `header.html` and `icon-sprite.html`, and a floating promise in
  `ParkingLotLoader.ts`. It also wants its own version in `$schema`.
- Refresh the lockfile's indirect packages too, since that is where the open alerts are. Check what is left with `pnpm audit`.
- `actions/setup-node` from 6.5.0 to 7, in `.github/actions/setup`.

## PR 2: Turn on Dependabot

- `.github/dependabot.yml` for npm and GitHub Actions, as Decisions describes. It comes last, so that it opens with nothing to do.
- For GitHub Actions, list both `/` and `/.github/actions/setup` under `directories`. `/` covers only the workflows, so the `setup-node`
  pin would otherwise never be updated.

## For me to do in GitHub's settings

- Turn on push protection, the one security setting still off.
- Under Actions > General, require actions to be pinned to a full-length commit SHA, so that an unpinned one can't come back.

## Verification

- `pnpm lint && pnpm check && pnpm test`.
- The next deploy to prod is the first with a pinned `ssh-action`. Watch it, and open both maps.
