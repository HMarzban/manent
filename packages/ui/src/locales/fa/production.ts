// Native Persian (fa) UI catalogs: production revisions/locks and production outputs (sides).
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { faCount, faCounted, faJoin, faRevColour, iso } from "./helpers.ts";

const corrected = (name: string): string => `${faRevColour(name)} (اصلاح‌شده)`;

const waitingReason = (n: number): string =>
  `نیازمند همگام‌سازی ${faCounted(n, "تغییر")} در انتظار روی این دستگاه است`;

export const FA_PRODUCTION: UiWordTables["production"] = Object.freeze({
  lockTitle: "قفل برای تولید",
  lockButton: "قفل برای تولید",
  unlockedHint:
    "شمارهٔ صفحه‌ها را قفل کنید تا بازنگری‌ها و صدور صفحه‌های تغییریافته آغاز شود.",
  lockBody: (script: string, next: string): string =>
    `شمارهٔ صفحه‌ها و صحنه‌ها برای همه در ${iso(script)} ثابت می‌ماند. متن همچنان قابل ویرایش است و تغییرها از این پس به‌عنوان بازنگری با رنگ ${faRevColour(next)} نشانه‌گذاری می‌شوند.`,
  lockDefaults: (numbering: string, order: string): string =>
    `شمارهٔ صحنه‌ها ${iso(numbering)} · ${order}`,
  locked: (next: string): string =>
    `شمارهٔ صفحه‌ها و صحنه‌ها قفل شد. تغییرها اکنون با رنگ ${faRevColour(next)} نشانه‌گذاری می‌شوند.`,
  change: "تغییر",
  numberingChoices: { suffix: "12A", prefix: "A12" },
  lockTooltip: (next: string): string =>
    `شمارهٔ صفحه‌ها قفل است. همچنان می‌توانید ویرایش کنید؛ متن سرریز به ${iso(next)} می‌رود.`,
  lockMarkerName: "شمارهٔ صفحه قفل است",
  pagesTab: "صفحه‌ها",
  omittedMessage: (scene: string): string =>
    `صحنهٔ ${iso(scene)} حذف شد. شماره‌اش باقی می‌ماند و با برچسب «حذف‌شده» نشان داده می‌شود.`,
  broughtBack: (scene: string): string =>
    `صحنهٔ ${iso(scene)} برگردانده شد و به‌عنوان بازنگری‌شده نشانه‌گذاری شد.`,
  bringBackScene: "برگرداندن صحنه",
  unlockTitle: "باز کردن قفل شمارهٔ صفحه‌ها؟",
  unlockButton: "باز کردن قفل شمارهٔ صفحه‌ها",
  unlockBody: (script: string): string =>
    `شمارهٔ صفحه‌ها با تغییر ${iso(script)} دوباره برای همه جابه‌جا می‌شود. شمارهٔ صحنه‌ها، بازنگری‌ها و چیدمان ثابت باقی می‌مانند و متن کنونی با نام «پیش از باز کردن قفل» نگهداری می‌شود.`,
  endTitle: "پایان تولید؟",
  endButton: "پایان تولید",
  endBody: (active: string, script: string): string =>
    `قفل شمارهٔ صفحه‌ها و صحنه‌ها متوقف می‌شود و بازنگری ${faRevColour(active)} بدون صدور برای همه در ${iso(script)} پایان می‌یابد. تنظیمات متن دوباره قابل ویرایش می‌شود و متن کنونی با نام «پیش از پایان تولید» نگهداری می‌شود.`,
  changeLayoutTitle: (what: string): string => `تغییر ${what}؟`,
  changeLayoutButton: (what: string): string => `تغییر ${what}`,
  changeLayoutBody: (gain: number, short: number, active: string): string => {
    const parts = [
      gain === 0 ? null : `${faCounted(gain, "صفحه")} صفحهٔ A می‌گیرد`,
      short === 0 ? null : `${faCounted(short, "صفحه")} زودتر پایان می‌یابد`,
    ].filter((part): part is string => part !== null);
    const stays = `شمارهٔ صفحه‌ها و صحنه‌ها قفل می‌ماند و هر صفحهٔ متأثر با رنگ ${faRevColour(active)} نشانه‌گذاری می‌شود.`;
    return parts.length === 0 ? stays : `${parts.join(" و ")}. ${stays}`;
  },
  tintInFile: "رنگ‌آمیزی صفحه‌های بازنگری‌شده درون فایل",
  issueTitle: (name: string): string => `صدور ${faRevColour(name)}`,
  recallTitle: (name: string): string => `پس‌گرفتن ${faRevColour(name)}`,
  lastIssued: (nameCaps: string, when: string): string =>
    `آخرین صدور: ${faRevColour(nameCaps)}، ${when}`,
  checkNumbersUnchanged: "شمارهٔ صحنه‌ها بدون تغییر است",
  checkPagesIntact: "شمارهٔ صفحه‌های قفل‌شده دست‌نخورده است",
  checkNumbersChanged: (scenes: string): string =>
    `شمارهٔ صحنه‌های تغییریافته: ${iso(scenes)}`,
  checkPagesChanged: (pages: string): string =>
    `شمارهٔ صفحه‌های قفل‌شدهٔ تغییریافته: ${iso(pages)}`,
  checkOverflow: (page: string, next: string): string =>
    `ص. ${iso(page)} سرریز دارد ← صفحهٔ ${iso(next)} ساخته می‌شود`,
  checkFragments: (first: string, last: string): string =>
    `ص. ${iso(first)} تا ${iso(last)} تکه‌تکه است ← یکپارچه‌سازی در ${iso(first)}؟`,
  checkOmitted: (scenes: readonly string[]): string =>
    scenes.length === 1
      ? `حذف‌شده: صحنهٔ ${iso(scenes[0] ?? "")}`
      : `حذف‌شده: صحنه‌های ${faJoin(scenes.map(iso))}`,
  checkEmpty: (page: string): string =>
    `ص. ${iso(page)} اکنون خالی است ← به‌عنوان صفحهٔ حذف‌شده چاپ می‌شود`,
  seePage: "مشاهدهٔ صفحه",
  consolidate: "یکپارچه‌سازی",
  changedPages: (n: number, scenes: number, added: string): string =>
    `صفحه‌های تغییریافته (${faCount(n)}) · ${faCounted(scenes, "صحنه")}${added === "" ? "" : ` · افزوده‌شده: ${iso(added)}`}`,
  nothingSince: (name: string): string =>
    `از بازنگری ${faRevColour(name)} تغییری رخ نداده است.`,
  fullDraft: (name: string): string => {
    const colour = faRevColour(name);
    return colour !== iso(name)
      ? `پیش‌نویس کامل ${colour}`
      : `پیش‌نویس کامل: ${iso(name)}`;
  },
  pdfMarked: "فایل PDF با ستاره‌های بازنگری",
  pdfClean: "فایل PDF پاکیزه",
  people: (n: number): string => faCounted(n, "نفر"),
  colourLine: (nameCaps: string, order: string): string =>
    `${faRevColour(nameCaps)}      ترتیب: ${order}`,
  startsNext: (name: string, next: string): string =>
    `صدور ${faRevColour(name)} بازنگری ${faRevColour(next)} را آغاز می‌کند: تغییرهای بعدی با رنگ ${faRevColour(next)} نشانه‌گذاری می‌شوند.`,
  edit: "ویرایش",
  packet: (pages: number, name: string): string =>
    `بستهٔ بازنگری · نامهٔ همراه + ${faCounted(pages, "صفحه")} · ${faRevColour(name)}`,
  issueButton: (name: string): string => `صدور ${faRevColour(name)}`,
  issuingButton: (name: string): string => `در حال صدور ${faRevColour(name)}…`,
  issued: (name: string, n: number): string =>
    `بازنگری ${faRevColour(name)} برای ${faCounted(n, "نفر")} صادر شد.`,
  alreadyIssued: (
    byName: string,
    name: string,
    time: string,
    next: string,
  ): string =>
    `${iso(byName)} در ساعت ${time} بازنگری ${faRevColour(name)} را صادر کرده است. تغییرهای پس از آن را بررسی کنید و سپس ${faRevColour(next)} را صادر کنید.`,
  waitingReason,
  connectionReason: "نیازمند اتصال به شبکه است",
  recallButton: (name: string): string => `پس‌گرفتن ${faRevColour(name)}`,
  recallingButton: (name: string): string =>
    `در حال پس‌گرفتن ${faRevColour(name)}…`,
  corrected,
  sentCorrected: (name: string, n: number): string =>
    `نسخهٔ ${corrected(name)} برای ${faCounted(n, "نفر")} ارسال شد.`,
  recallRow: (
    name: string,
    byName: string,
    time: string,
    pages: number,
  ): string =>
    `${faRevColour(name)} · پس‌گرفته‌شده توسط ${iso(byName)} در ${time} · ${faCounted(pages, "صفحه")} اصلاح شد`,
  issuedOffline: (byName: string, name: string, active: string): string =>
    `هنگامی که آفلاین بودید، ${iso(byName)} بازنگری ${faRevColour(name)} را صادر کرد. تغییرهای بعدی شما با رنگ ${faRevColour(active)} نشانه‌گذاری می‌شوند.`,
  frozenRow: (day: string): string =>
    `هنگام قفل شدن شمارهٔ صفحه‌ها در ${day} ثابت شد.`,
  askToChangeLayout:
    "از شخصی که اجازهٔ صدور بازنگری دارد بخواهید چیدمان را تغییر دهد.",
  lockingButton: "در حال قفل کردن شمارهٔ صفحه‌ها…",
  unlockingButton: "در حال باز کردن قفل شمارهٔ صفحه‌ها…",
  endingButton: "در حال پایان دادن به تولید…",
  changingLayoutButton: (what: string): string => `در حال تغییر ${what}…`,
  lockRefused: "قفل کردن شمارهٔ صفحه‌ها انجام نشد.",
  unlockRefused: "باز کردن قفل شمارهٔ صفحه‌ها انجام نشد.",
  endRefused: "پایان دادن به تولید انجام نشد.",
  changeLayoutRefused: (what: string): string => `تغییر ${what} انجام نشد.`,
  issueRefused: (name: string): string =>
    `صدور ${faRevColour(name)} انجام نشد.`,
  recallRefused: (name: string): string =>
    `پس‌گرفتن ${faRevColour(name)} انجام نشد.`,
  groupTitle: "تولید",
  revisionRow: (
    name: string,
    date: string,
    mark: string,
    fullDraft: boolean,
  ): string =>
    `${faRevColour(name)} · ${date} · ${mark}${fullDraft ? " · پیش‌نویس کامل" : ""}`,
  revisedDescription: (name: string): string =>
    `بازنگری‌شده، ${faRevColour(name)}`,
  selectedCount: (n: number): string => `${faCount(n)} انتخاب‌شده`,
  clearSelection: "پاک کردن انتخاب",
  activeRevision: "فعال",
  applyLayoutValue: "اعمال",
  cancelLayoutValue: "انصراف",
  invalidLayoutValue: "عدد دیگری در بازهٔ مجاز وارد کنید.",
  layoutCountsUpdated:
    "سرور تعداد صفحه‌های به‌روزتری دارد. پیش از تغییر، شمارش تازه را بررسی کنید.",
  pagesGainingAPages: (pages: string): string =>
    `صفحه‌های دارای صفحهٔ A: ${iso(pages)}`,
  pagesEndingEarly: (pages: string): string =>
    `صفحه‌های کوتاه‌شده: ${iso(pages)}`,
});

export const FA_PRODUCTION_OUTPUTS: UiWordTables["productionOutputs"] =
  Object.freeze({
    sides: "صفحات فیلم‌برداری",
    rangeOfScenes: "بازهٔ صحنه‌ها",
    firstScene: "صحنهٔ اول",
    lastScene: "صحنهٔ آخر",
    sceneChoice: (number: string, heading: string): string =>
      heading === ""
        ? `صحنهٔ ${iso(number)}`
        : `صحنهٔ ${iso(number)} · ${iso(heading)}`,
    sidesFileName: (title: string, first: string, last: string): string =>
      first === last
        ? `${iso(title)} — صفحات فیلم‌برداری ${iso(first)}`
        : `${iso(title)} — صفحات فیلم‌برداری ${iso(first)}–${iso(last)}`,
    includeInSides: "گنجاندن در صفحات فیلم‌برداری…",
    noScenesForSides: "هنوز صحنه‌ای برای انتخاب وجود ندارد.",
  });
