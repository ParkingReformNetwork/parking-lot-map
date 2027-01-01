# Keep the repo healthy with little work

## Context

The repo gets little active development, so upkeep has to be cheap: few pull requests, and tests that can be trusted when one comes.

- **Nothing updates the dependencies.** They were all brought up to date by hand on 2027-01-01, apart from `posthtml` and Choices.js.
- **`pnpm audit` still lists 5 advisories, all in `domutils`**, which `posthtml` 0.16 pulls in. It only runs during the build, so
  nothing that ships to visitors is affected. Dependabot's security updates are on, but can't fix these while `posthtml` stays on 0.16.

## Decisions

- **Dependabot runs monthly, with minor and patch updates in one pull request.** *Rejected: weekly, as in busier repos, because it would
  be most of this repo's activity.*
- **`posthtml` stays on 0.16.** Version 1 breaks the build, since Parcel 2.16 needs `^0.16.5`. Dependabot ignores its major versions.
- **Choices.js isn't part of this.** `city-picker.md` upgrades it with care.
- **Every action is pinned to a commit**, GitHub's own included, with the version in a comment, which Dependabot keeps current.
- *Rejected: caching dependencies in CI, because installing them takes about 5 seconds.*

## PR 1: Turn on Dependabot

- `.github/dependabot.yml` for npm and GitHub Actions, as Decisions describes.
- For GitHub Actions, list both `/` and `/.github/actions/setup` under `directories`. `/` covers only the workflows, so the `setup-node`
  pin would otherwise never be updated.

## Verification

- `pnpm lint && pnpm check && pnpm test`.
