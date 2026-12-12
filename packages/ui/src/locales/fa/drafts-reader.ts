// Native Persian (fa) UI catalogs: send drafts, Send screen and reader frame.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { faCount, faCounted, faJoin, iso, q } from "./helpers.ts";

interface SentDraftGroupCount {
  readonly name: string;
  readonly count: number;
}

function formatSentRecipients(
  groups: readonly SentDraftGroupCount[],
  recipientCount: number,
  hasLink: boolean,
  directRecipientCount?: number | null,
): string {
  const groupLabels = groups.map(
    (group) => `${iso(group.name)} (${faCount(group.count)})`,
  );
  const groupSum = groups.reduce((sum, group) => sum + group.count, 0);
  const extraPeople =
    directRecipientCount !== undefined && directRecipientCount !== null
      ? Math.max(0, directRecipientCount)
      : Math.max(0, recipientCount - groupSum);
  if (groupLabels.length === 0) {
    const people = faCounted(recipientCount, "نفر");
    return hasLink ? `${people} و از طریق پیوند` : people;
  }
  const parts = [...groupLabels];
  if (extraPeople > 0) parts.push(faCounted(extraPeople, "نفر"));
  if (hasLink) parts.push("از طریق پیوند");
  return faJoin(parts);
}

export const FA_DRAFTS: UiWordTables["drafts"] = Object.freeze({
  copiedDraftLink: (name: string): string =>
    `پیوند پیش‌نویس ${q(name)} کپی شد.`,
  sendAction: (people: number): string =>
    people === 0 ? "ارسال پیش‌نویس" : `ارسال به ${faCounted(people, "نفر")}`,
  sendingAction: (people: number): string =>
    people === 0
      ? "در حال ارسال پیش‌نویس…"
      : `در حال ارسال به ${faCounted(people, "نفر")}…`,
  sendFailed: (name: string): string =>
    `ارسال ${q(name)} انجام نشد. دوباره امتحان کنید.`,
  needsName: "نیازمند نام است",
  needsConnection: "نیازمند اتصال به شبکه است",
  draftNameLabel: "نام پیش‌نویس",
  pagesOption: "صفحه‌ها",
  scenesOption: "صحنه‌ها",
  revisedPagesOnly: "فقط صفحه‌های بازنگری‌شده",
  pagesRange: (first: number, last: number): string =>
    `صفحه‌های ${faCount(first)} تا ${faCount(last)}`,
  scenesRange: (first: number, last: number): string =>
    `صحنه‌های ${faCount(first)} تا ${faCount(last)}`,
  firstPage: "صفحهٔ اول",
  lastPage: "صفحهٔ آخر",
  firstScene: "صحنهٔ اول",
  lastScene: "صحنهٔ آخر",
  fullDraft: "پیش‌نویس کامل",
  changedPages: "صفحه‌های تغییریافته",
  markedAgainstLastSent: (name: string): string =>
    `با ستاره در مقایسه با ${q(name)}، آخرین پیش‌نویس ارسال‌شده.`,
  asterisksAgainst: "ستاره‌ها در مقایسه با",
  pdfWithAsterisksAgainst: "فایل PDF با ستاره‌ها در مقایسه با",
  watermark: "واترمارک",
  watermarkLine:
    "نام هر خواننده روی هر صفحه، هم در نمایشگر و هم در فایل PDF او دیده می‌شود.",
  watermarkLockedLine:
    "یکی از گروه‌های انتخاب‌شده آن را الزامی کرده است. نام هر خواننده روی هر صفحه نمایش داده می‌شود.",
  addPlaceholder: "افزودن شخص یا گروه",
  anyoneWithThisLink: "هرکسی که این پیوند را دارد",
  expires: "انقضا",
  askWhoTheyAre: "پرسش دربارهٔ هویت خواننده",
  askWhoTheyAreLine:
    "خوانندگان پیش از باز کردن پیش‌نویس نام خود را انتخاب می‌کنند تا بتوانند دیدگاه بگذارند و بازدیدشان ثبت شود.",
  nobodyFileOnly: "هیچ‌کس — فقط فایل",
  noEmailLine:
    "Manent هنوز پیش‌نویس‌ها را با ایمیل ارسال نمی‌کند. پیوند پیش‌نویس یا فایل را برای هر خواننده بفرستید.",
  groupCount: (name: string, count: number): string =>
    `${iso(name)} (${faCount(count)})`,
  groupCountWatermarked: (name: string, count: number): string =>
    `${iso(name)} (${faCount(count)}، با واترمارک)`,
  peopleCount: (count: number): string => faCounted(count, "نفر"),
  groupsHeading: "گروه‌ها",
  peopleHeading: "افراد",
  removeName: (name: string): string => `حذف ${iso(name)}`,
  noMatches: "موردی یافت نشد",
  sentToPeople: (name: string, people: number): string =>
    `${q(name)} به ${faCounted(people, "نفر")} ارسال شد.`,
  sentByLink: (name: string): string => `${q(name)} از طریق پیوند ارسال شد.`,
  sentToBoth: (name: string, people: number): string =>
    `${q(name)} به ${faCounted(people, "نفر")} و از طریق پیوند ارسال شد.`,
  sentAsFile: (name: string): string => `${q(name)} به‌صورت فایل آماده شد.`,
  copyDraftLink: "کپی پیوند پیش‌نویس",
  sentHistoryRow: (input: {
    readonly groups: readonly SentDraftGroupCount[];
    readonly recipientCount: number;
    readonly directRecipientCount?: number | null;
    readonly openedCount: number;
    readonly totalOpens: number;
    readonly hasLink: boolean;
  }): string => {
    const {
      groups,
      recipientCount,
      directRecipientCount,
      openedCount,
      totalOpens,
      hasLink,
    } = input;
    if (groups.length === 0 && recipientCount === 0) {
      return hasLink
        ? `ارسال‌شده با پیوند · ${faCounted(totalOpens, "بار")} باز شده`
        : "ارسال‌شده به‌صورت فایل";
    }
    const target = formatSentRecipients(
      groups,
      recipientCount,
      hasLink,
      directRecipientCount,
    );
    return `ارسال‌شده به ${target} · ${faCount(openedCount)} از ${faCount(recipientCount)} باز کرده‌اند`;
  },
  sentHistoryOpenedBy: (names: readonly string[]): string =>
    `بازشده توسط ${faJoin(names.map(iso))}`,
  sentHistoryNotOpenedYet: "هنوز باز نشده است",
});

export const FA_SEND: UiWordTables["send"] = Object.freeze({
  checks: "بررسی‌ها",
  name: "نام",
  what: "محتوا",
  as: "در قالب",
  to: "به",
  colour: "رنگ",
  memo: "نامهٔ همراه",
  credits: "صفحهٔ عنوان",
  includeCredits: "افزودن",
  omitCredits: "حذف از نسخه",
  originalCredits: "اصلی",
  keepOriginal:
    "فایل صفحهٔ عنوان اصلی را همراه با جزئیاتی که اینجا دیده نمی‌شوند نگه می‌دارد.",
  omitPdf: "بدون صفحهٔ عنوان، سربرگ و پابرگ. نام‌ها را در متن بررسی کنید.",
  omitSource:
    "بدون صفحهٔ عنوان، یادداشت‌ها و جزئیات دیگر فایل. نام‌ها را در متن بررسی کنید.",
  includePage: "صفحهٔ عنوانی که اینجا می‌بینید در فایل می‌آید.",
  withoutCredits: "فیلم‌نامه",
  pagesRegion: "صفحه‌ها همان‌گونه که ارسال می‌شوند",
  back: (place: string): string => iso(place),
  unavailableTitle: "در دسترس نیست",
  issueNeedsLock: "پیش از صدور بازنگری، شمارهٔ صفحه‌ها را قفل کنید.",
  issueNoPermission:
    "فقط افرادی که اجازهٔ صدور بازنگری دارند می‌توانند این صفحه را باز کنند.",
  recallClosed: "بازنگری صادرشدهٔ بازی برای پس‌گرفتن وجود ندارد.",
  recallNoPermission:
    "فقط افرادی که اجازهٔ صدور بازنگری دارند می‌توانند بازنگری صادرشده را پس بگیرند.",
  formUnavailable: "این گزینه برای این متن در دسترس نیست.",
  backToScript: "بازگشت به متن",
});

export const FA_READER: UiWordTables["reader"] = Object.freeze({
  canComment: "فقط خواندنی — می‌توانید دیدگاه بگذارید",
  sinceLastRead: "تغییرات از آخرین خواندن شما",
  needsEarlierRead: "نیازمند پیش‌نویسی است که پیش‌تر خوانده‌اید",
  sinceLastReadUnavailable:
    "تغییرات از آخرین خواندن شما — نیازمند پیش‌نویسی است که پیش‌تر خوانده‌اید",
  sinceLastReadReasonMessage:
    "نمایش تغییرات از آخرین خواندن نیازمند پیش‌نویسی است که پیش‌تر خوانده‌اید.",
  linkExpired:
    "اعتبار این پیوند به پایان رسیده است. از فرستنده پیوند تازه‌ای بخواهید.",
  linkRevoked: "این پیوند دیگر فعال نیست. از فرستنده پیوند تازه‌ای بخواهید.",
  notSent:
    "این پیش‌نویس برای شما ارسال نشده است. از فرستنده بخواهید آن را ارسال کند.",
  noChangesSinceLastRead: "از آخرین خواندن شما تغییری رخ نداده است.",
  pagesChangedSinceLastRead: (pages: readonly string[]): string => {
    if (pages.length === 0) return "از آخرین خواندن شما تغییری رخ نداده است.";
    if (pages.length === 1) {
      return `از آخرین خواندن شما ۱ صفحه تغییر کرده است: ص. ${iso(pages[0] ?? "")}.`;
    }
    return `از آخرین خواندن شما ${faCounted(pages.length, "صفحه")} تغییر کرده است: ص. ${faJoin(pages.map(iso))}.`;
  },
  offlineCopy: (dayDate: string): string =>
    `آفلاین — نمایش نسخه‌ای که در ${dayDate} باز کردید`,
  chooseToComment: (title: string): string =>
    `برای ثبت دیدگاه دربارهٔ ${q(title)}، نام خود را انتخاب کنید.`,
  addAnotherComment: "دیدگاه تازه",
  inkDraft: (name: string, date: string): string => `${iso(name)}، ${date}`,
  inkProblemsTitle: (count: number): string =>
    `این پیش‌نویس ${faCounted(count, "ایراد")} دارد`,
  inkCompileProblemDetail:
    "این پیش‌نویس ایراد دارد و هنوز قابل اجرا نیست. از فرستنده پیش‌نویس تازه‌ای بخواهید.",
  inkEmptyDetail:
    "این پیش‌نویس هنوز سطری از داستان ندارد. از فرستنده پیش‌نویس تازه‌ای بخواهید.",
  inkWatermark: (name: string): string => `واترمارک با نام ${iso(name)}`,
});
