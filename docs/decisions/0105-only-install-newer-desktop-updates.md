# 0105. Install only newer desktop updates

- Date: 2026-12-12
- Status: Accepted
- Decided by: engineering lead

## Context

An installer can be ahead of its public channel during a rehearsal or a staged release. Two builds can have different hashes at the same version. Substituting a previous build on restart can reopen a store written by newer code.

## Options considered

Treat every new hash as an upgrade, turn off updates during rehearsals, or compare release numbers in all installed builds. Disabling checks would leave the same issue in the published app.

## Decision

On each channel, compare canonical three-part decimal versions by numeric component. Download or apply only a later version with a different hash. A missing or invalid version cannot authorise a restart. Confirm the prepared version and hash again after download and just before applying, including after the writer’s work has been flushed.

## Consequences and trade-offs

A correction needs a higher release number. Republish the fix as a new version even when it restores earlier behaviour. This check establishes order within one channel. It does not authenticate an unsigned bundle or change how an older installed client behaves.

## Revisit when

Change this policy if releases need a different version format or a recovery protocol that can safely move a newer store to an earlier app.
