# 0113. Keep a pending script out of the outgoing session

- Date: 2026-12-12
- Status: Accepted
- Decided by: engineering lead

## Context

A slow route can expose its destination parameters before the router commits the person change. Using those parameters immediately let the outgoing session open the incoming person’s script and request its details and active writers. The server correctly refused access.

## Options considered

Checking the current session again in each service cannot distinguish a pending destination from a committed one. Ignoring a refusal hides an incorrect request. Closing the editor on every pending route would disrupt a script that remains mounted under Send.

## Decision

The shell and demo controls share one rule for selecting the route document. Withhold a different script while its route is pending. Keep a previously committed script under a pending route to the same document. Let the router commit the new person before opening a different script and starting its subscriptions. Keep all existing access checks and refusal reporting.

## Consequences and trade-offs

During a slow transition there can be a brief interval without a current script. The rule applies to in-app navigation. A full browser restart still depends on the session and location restored by the browser.

## Revisit when

Reconsider if the router exposes the committed person and document as a single value throughout transitions.
