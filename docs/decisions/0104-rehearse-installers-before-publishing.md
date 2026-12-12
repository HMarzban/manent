# 0104. Rehearse installers before publishing

- Date: 2026-12-12
- Status: Accepted
- Decided by: engineering lead

## Context

A new tag immediately offers downloads and updates to readers. The ordinary desktop check installs synthetic versions and cannot prove that the selected production build works offline.

## Options considered

A draft release would require write access. Testing only a web build would miss the installed executable, bundled resources and persistent local store.

## Decision

Allow a manual run of the release workflow for one validated version and channel. Give the run read access to repository contents. Reuse the desktop installer steps and the release packaging checks. Only a version tag push can enter the job that writes releases and update feeds.

## Consequences and trade-offs

A rehearsal produces workflow artefacts, including checksums, without making a release. The native launcher must report a new first frame. Two fresh Chromium profiles exercise the installed local node and production pages on either side of an offline restart. This does not exercise native input, assistive technology or the system’s first-open prompts. Tagged builds run separately and need their own checksums.

## Revisit when

Review when a signed build can be promoted byte for byte after native interaction tests.
