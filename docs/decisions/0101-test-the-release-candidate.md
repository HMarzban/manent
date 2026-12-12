# 0101. Test the tagged source before packaging

- Date: 2026-12-12
- Status: Accepted
- Decided by: engineering lead

## Context

Scheduled checks can run on a different commit from a tagged build. Panel checks used shortcuts that were intentionally absent on two platforms, and path comparisons depended on the host separator. The public download can also lag the source preview.

## Options considered

A scheduled browser run remains useful for coverage but cannot by itself identify which tag passed. Reusing the browser test bundle for packaging would ship instrumentation.

## Decision

Run the repository gate, desktop check and focused Chromium journeys on the tagged source before packaging. Check path classification on Windows before building its installer. Build the production web bundle separately and distinguish the released installer from source-only capabilities in public guidance.

## Consequences and trade-offs

The tag workflow takes longer. These tests cover the tagged source. Native installation, offline reopening and a reader export still require checks on each candidate installer. Published measurements must identify the actual workload and limits.

## Revisit when

Reconsider when the packaging workflow can drive the full first session directly on every native installer.
