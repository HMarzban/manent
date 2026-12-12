# 0109. Keep version actions bound to the selected draft

- Date: 2026-12-12
- Status: Accepted
- Decided by: engineering lead

## Context

When the history list loads another page, older drafts can appear before an open menu. Reusing a row by position can move the menu’s actions to a different version. A command can also load after a person has changed the selection or opened another script.

## Options considered

Waiting for the entire history delays interaction, and the list can still change. Looking up the current row again by position or title cannot establish its identity. Requiring a confirmation on every private draft would still leave the wrong target selected.

## Decision

Use document and version identity for history entries, including the ordinary and virtualised lists. Keep the active menu in view when earlier entries appear. Bind a restore to its document and version before asynchronous work. A changed target must never receive the previous action. Apply the same identity rule to project, Continue and episode rows.

## Consequences and trade-offs

An item that leaves the list can lose its open controls. A person may need to select the target again. Regression tests must exercise updates while an action is open and verify both the requested identifier and the resulting working text.

## Revisit when

Reassess when view and command lifetimes change or history can be edited across different windows.
