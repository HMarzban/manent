# 0115. Check asset ownership at dispatch

- Date: 2026-12-12
- Status: Accepted
- Decided by: engineering lead

## Context

An illustration can finish loading from the device after the tab changes people. An uploader awaiting its headers can also resume with the previous person’s credentials. Neither operation should start a network request for the outgoing person when the tab already identifies someone else.

## Options considered

Checking only when the uploader is created leaves its later requests unprotected. Treating a missing response as a successful upload would remove work that the server has never accepted. Sending an empty header instead can turn a pending upload into a refusal.

## Decision

Keep the asset pool scoped to the person and project. Check that the tab has no different active person before network work and check the uploader again after awaiting headers. Leave the owner’s unsent bytes pending. Allow local cache reads and preserve existing unsigned behaviour and all actual server responses.

## Consequences and trade-offs

An upload can wait until its owner returns. This check cannot cancel a request already sent or identify an owner when the tab has no session. The server remains responsible for access control.

## Revisit when

Revisit if the session model gains explicit cancellation of all outstanding asset requests.
