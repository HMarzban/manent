# 0100. Choose a task first and review credits before export

- Date: 2026-12-12
- Status: Accepted
- Decided by: engineering lead

## Context

A narrow window placed both ways to start below the demo people. Imported credits lived in a preserved source record while a PDF read the editable title page. A writer could miss a byline or unknowingly restore an earlier contact address.

## Options considered

Changing visual order alone would leave keyboard order behind. Automatically adding every imported address to the PDF would disclose details the writer had never reviewed. Dropping the original record would break same-format round trips.

## Decision

Keep the language strip first, followed by the local workspace, live tour and demo people in document order. This replaces only the persona-first button order in [the multilingual onboarding decision](0098-multilingual-demo-seed-and-onboarding-flow.md).

In Export, show recognised title details for script PDF, FDX and Fountain. Keep the imported original available for the matching format, save edits in the document and make omission a choice for one download.

## Consequences and trade-offs

The first demo person takes two more tab stops. Free-form FDX paragraphs require review. Leaving out credits also excludes source notes and retained file details, but the script itself may still identify its writer. Separate print and production workflows keep their own rules.

## Revisit when

Revisit if the opening screen separates personal writing from the demo, or if the supported source formats acquire structured credit fields.
