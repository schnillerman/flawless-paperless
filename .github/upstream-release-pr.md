## Proposed change

Opened automatically by the workflow "Fork upstream release": merges the upstream release [{{TAG}}]({{URL}}) (commit {{COMMIT}}) into `main`. The workflow merges no pull request, publishes nothing and deploys nothing.

New upstream database migrations: {{MIGRATIONS}}

The fork keeps its own `.github/workflows`. Upstream changes of these files that the merge leaves out (port by hand what is wanted):

{{WORKFLOWS}}

## Type of change

- [x] Other. Please explain: merge of an upstream release into the fork.

## Checklist:

- [ ] CI is green: the runs started by the workflow are listed under the checks of the head commit; the `pull_request` runs wait for "Approve workflows to run".
- [ ] Migrations: each Django app keeps a single leaf migration; upgrade and the way back work with existing data.
- [ ] Versions: `src/paperless/version.py` and `src-ui/package.json` are those of {{TAG}}.
- [ ] The compatibility statement and the base release in `README.md` are still true, `TEST-STATUS.md` is up to date.
- [ ] The changes of the fork still work; those that upstream has taken over are dropped.
- [ ] Next release tag `vX.Y.Z+flawless.1.0` for upstream vX.Y.Z, with notes in `.github/release-notes/` (the version shown in the app comes from their file names).
- [ ] Merging into `main` starts "Publish image", which publishes `ghcr.io/schnillerman/flawless-paperless`.
