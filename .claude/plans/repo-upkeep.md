# Keep the repo healthy with little work

**Order**: PRs 1 and 2 in parallel, then PR 3.

## Context

The repo gets little active development, so upkeep has to be cheap: few pull requests, and tests that can be trusted when one comes.

- **Nothing updates the dependencies.** `pnpm audit` lists 16 advisories, all in build and test tools. What ships to visitors
  has none.
- **Dependabot's security updates are on, but fail.** They report `security_update_not_possible` for most of the open alerts, which are
  in packages that ours pull in, such as `follow-redirects` and `browserslist`.
- **The deploys trust a download that nobody checks.** `appleboy/scp-action` and `appleboy/ssh-action` are pinned to a commit, but each
  downloads a program when it runs, without verifying a checksum, and gives it the server's SSH key.

## Decisions

- **Dependabot runs monthly, with minor and patch updates in one pull request.** *Rejected: weekly, as in busier repos, because it would
  be most of this repo's activity.*
- **`posthtml` stays on 0.16.** Version 1 breaks the build, since Parcel 2.16 needs `^0.16.5`. Dependabot ignores its major versions.
- **Choices.js isn't part of this.** `city-picker.md` upgrades it with care.
- **Every action is pinned to a commit**, GitHub's own included, with the version in a comment, which Dependabot keeps current.
- **The deploys use the runner's own `ssh` and `rsync`**, so no third-party code gets the SSH key. *Rejected: keeping `appleboy` and
  checking the checksums ourselves, because its scripts download and run the program in one step.*
- *Rejected: caching dependencies in CI, because installing them takes about 5 seconds.*

## PR 1: Deploy without the `appleboy` actions

- A local action, `.github/actions/setup-ssh`, which both deploys use. It writes the key to a file that only the runner's user can read,
  writes `known_hosts`, and adds an entry to `~/.ssh/config`, so that the later steps only run `ssh` and `rsync`.
  Prod needs a checkout step first, as it has none today and a local action is read from the repo.
- Pass secrets to scripts through `env`, rather than writing `${{ secrets.… }}` inside them. A local action can't read secrets, so the
  workflows pass them as inputs.
- Check the server's identity against a new secret, `PRN_SERVER_KNOWN_HOSTS`. Don't turn off `StrictHostKeyChecking`, and don't run
  `ssh-keyscan` in the workflow, since it trusts whichever server answers.
- Staging: `rsync` each `dist/` straight to its folder on the server, which replaces the steps that archive, copy and extract. Leave out
  `--delete`, because today's deploy doesn't remove old files either.
- Prod: run the same two `rsync` commands on the server over `ssh`. Start the remote script with `set -e`, so that a failed first copy
  fails the deploy.

## PR 2: Take the pending updates

- Everything but `posthtml` and Choices.js. Tried on 2026-12-31: type checks, the build and the main map's tests passed with TypeScript
  7.1, Biome 2.6 and Playwright 1.66.
- Biome 2.6 reports four errors: the formatting of `pnpm-workspace.yaml`, `header.html` and `icon-sprite.html`, and a floating promise in
  `ParkingLotLoader.ts`. It also wants its own version in `$schema`.
- Refresh the lockfile's indirect packages too, since that is where the open alerts are. Check what is left with `pnpm audit`.
- `actions/setup-node` from 6.5.0 to 7, in `.github/actions/setup`.

## PR 3: Turn on Dependabot

- `.github/dependabot.yml` for npm and GitHub Actions, as Decisions describes. It comes last, so that it opens with nothing to do.
- For GitHub Actions, list both `/` and `/.github/actions/setup` under `directories`. `/` covers only the workflows, so the `setup-node`
  pin would otherwise never be updated.

## For me to do in GitHub's settings

- Before PR 1 lands, add the secret `PRN_SERVER_KNOWN_HOSTS`: the output of `ssh-keyscan` for the host in `PRN_FTP_HOST`, once its
  fingerprint is checked against one from the server itself.
- Turn on push protection, the one security setting still off.
- Under Actions > General, require actions to be pinned to a full-length commit SHA, so that an unpinned one can't come back.

## Verification

- `pnpm lint && pnpm check && pnpm test`.
- PR 1: watch the next deploy to staging, then one to prod, and open both maps.
