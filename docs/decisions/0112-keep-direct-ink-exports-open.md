# 0112. Keep a direct Ink export open while the document loads

- Date: 2026-12-12
- Status: Accepted
- Decided by: engineering lead

## Context

The Library index and the format setting reach the Send screen independently. The initial defaults describe a screenplay. A direct link to export an Ink project could briefly offer another format or return to the script before the Library identified it.

## Options considered

Waiting for the Library before following a link would leave direct navigation exposed. Rendering the default export while the document loads would let someone save the wrong file. Waiting for a server reply would also prevent local export while offline.

## Decision

When a requested file type or the available document information identifies Ink, wait for the document kind and script format to agree before showing the Ink export action. Keep the route open. Use the existing Send availability interval to explain that the form is unavailable if the facts are still missing. Keep listening for the local data and offer the form once it is ready. Cancel pending work on navigation or unmount.

## Consequences and trade-offs

A slow device can show an interim message. An unsupported choice for a known script still follows the existing rules. A generic link without a format hint can initially show defaults before either source identifies Ink.

## Revisit when

Revisit if the local document catalogue exposes both facts together or distinguishes an absent record from a record still loading.
