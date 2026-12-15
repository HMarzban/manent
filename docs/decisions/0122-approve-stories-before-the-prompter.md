# 0122. Approve stories before the prompter

- Date: 2026-12-15
- Status: Accepted
- Decided by: engineering lead

## Context

Outside the air window a linked story reaches the prompter by itself after two seconds of quiet. Many newsrooms need an editor to read a story before a presenter does, and need to see which stories changed after that reading.

## Options considered

A separate approval record beside the send would let the approved text and the prompter's text differ. An approver role of its own adds a permission that every studio must set up first. A setting kept by each person, or in a root that writers may change, could be switched off by the writer whose story is waiting.

## Decision

A rundown may require approval. Approving is the manual send: the text a person approves is the text on the prompter, with one act and one record. Anyone who may already send to the prompter may approve.

While approval is required:

- Nothing is sent automatically, inside or outside the air window.
- The prompter feed, the prompter files and the MOS link carry a row only while its latest send was made by a person for the story, and the part of it, that the row still holds. Linking a row again withdraws its approval, and so does deleting a row and bringing it back.
- Send previous returns only to a text that a person sent.
- A change to the spoken words marks the row as changed. The prompter keeps the approved text until the story is approved again. Cues, brackets and formatting do not count as a change.
- Prompter text exports hold the approved text and leave out stories that were never approved. Scripts printed for the studio stay available to everyone, approved or not.

The rule lives in a root of the rundown document that only the server writes. Changing it takes an editor who holds both `edit_rundowns` and `send_to_prompter`, and is refused inside the air window. A new rundown starts with the rule of the project's rundown with the latest date, so a daily show does not have to turn it on each day. Turning it on keeps what a person sent and takes automatic sends off the prompter. Turning it off resumes automatic sends.

## Consequences and trade-offs

The person who wrote a story can approve it when they may send to the prompter. A studio that wants two people must give that permission to its editors only. A changed cue does not ask for a new approval. Approving takes the story as the server holds it at that moment, so an edit that lands just before the click is approved with it. Prompter text needs a connection while approval is required, because the approved words are read from the server. An older client shows the plain prompter states and still sends by hand; the server applies the rule whichever client asks.

## Revisit when

Revisit if studios ask for an approver who may not send, for approval by two people, or for changed cues to withdraw an approval.
