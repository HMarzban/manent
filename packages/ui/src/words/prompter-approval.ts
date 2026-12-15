// Words of a rundown whose stories need approval before they reach the prompter: the rule, the row states and the act.
import { formatCount } from "./format.ts";

export const PROMPTER_APPROVAL_WORDS = Object.freeze({
  /** Switch in Details → Rundown. */
  ruleLabel: "Stories need approval",
  ruleHint:
    "A story reaches the prompter only when someone who may send to it approves it. After a change, the approved text stays until the story is approved again.",
  /** Shown under the switch while it is off. */
  ruleTakesOff:
    "Turning this on takes stories that were sent automatically off the prompter until they are approved.",
  ruleNeedsConnection: "Changing this needs a connection.",
  ruleNeedsAccess:
    "Changing this needs access to edit the rundown and to send to the prompter.",
  ruleOnAir: "Couldn't change this: the air window is open.",
  ruleUnchanged: "Couldn't change this. Try again.",
  /** Outline button label inside a row's Prompter cell. */
  approve: "Approve",
  /** Accessible name of a row's Approve button. */
  approveRowLabel: (title: string): string =>
    `Approve ${title} for the prompter`,
  /** State bar action of a story open beside its rundown. */
  approveAndSend: "Approve and send to prompter",
  /** Prompter cell states. */
  approved: "Approved",
  notApproved: "Not approved",
  changed: "Changed since approval",
  approvedBy: (name: string, time: string): string =>
    `Approved by ${name} at ${time}`,
  approvedAt: (time: string): string => `Approved at ${time}`,
  changedDetail: "The prompter still shows the approved text.",
  /** Status said by the Prompter button in the title bar. */
  needApproval: (count: number): string =>
    count === 1
      ? "1 story needs approval"
      : `${formatCount(count)} stories need approval`,
  /** Message slot text after Approve. */
  approvedAndSent: (title: string, time: string): string =>
    `${title} approved, on prompter ${time}`,
  /** Reason while the story still has local changes waiting to sync. */
  approveNeedsSync: (count: number): string =>
    `Approve needs this device's ${count === 1 ? "1 waiting change" : `${formatCount(count)} waiting changes`} synced first.`,
  /** Refusals of Approve, and of Send previous when nothing earlier was approved. */
  approveNeedsConnection: (title: string): string =>
    `Couldn't approve ${title}: this device is offline. Approve it again once it is back online.`,
  noneApprovedBefore: (title: string): string =>
    `Couldn't send the previous version of ${title}: no earlier version was approved.`,
  /** Checks line on the Send screen while Prompter text is chosen. */
  leftOutOfText: (count: number): string =>
    count === 1
      ? "1 story is not approved. Prompter text leaves it out."
      : `${formatCount(count)} stories are not approved. Prompter text leaves them out.`,
  textNeedsConnection:
    "Couldn't write the prompter text: approved text comes from the server, and this device can't reach it. Try again once it is back online.",
});
