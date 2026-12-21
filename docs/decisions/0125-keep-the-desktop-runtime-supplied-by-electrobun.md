# 0125. Keep the desktop runtime supplied by Electrobun

- Date: 2026-12-21
- Status: Accepted
- Decided by: project owner

## Context

Manent pins Bun 1.4.5 for development and CI. The Electrobun package also selects a runtime for the installed application. On macOS arm64 the Electrobun 2.0.6 dependency lock selected Bun 1.4.4. Requiring those versions to match held up installer checks.

## Options considered

Waiting for identical versions ties testing to two release schedules. Replacing the supplied executable would make Manent responsible for validating a different runtime combination.

## Decision

Keep the development and CI toolchain on Bun 1.4.5. Use the runtime supplied by the locked Electrobun dependency inside the desktop application. Record both versions when checking an installer. A version difference alone does not prevent a build or a release rehearsal.

## Consequences and trade-offs

Source checks cover the project toolchain. Check startup, offline writes, recovery and upgrades in the packaged application on each supported system. A problem found there still blocks qualification.

## Revisit when

The supplied runtime is incompatible with Manent or Electrobun changes the way it selects that runtime.
