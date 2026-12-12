// Native Persian (fa) UI catalog: version history.
import type { I18nFormatters } from "@manent/i18n";
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import {
  faCount,
  faCounted,
  faDayGroup,
  faPosition,
  iso,
  q,
} from "./helpers.ts";

const SAVED_BY_YOU = "ذخیره‌شده توسط شما";
const BEFORE_RESTORE = "پیش از بازگردانی";
const BEFORE_RECONNECT = "پیش از اتصال دوباره — این دستگاه";
const RECOVERED = "بازیابی‌شده — این دستگاه";
const KEPT = "متن پیشین با نام «پیش از بازگردانی» نگهداری شد.";
const SERIES_LADDER = [
  "پیش‌نویس اول نویسنده",
  "استودیو",
  "شبکه",
  "روخوانی میز",
  "سفید",
] as const;

export const FA_HISTORY: UiWordTables["history"] = Object.freeze({
  empty: (keys: string): string =>
    `نسخه‌ها هم‌زمان با نوشتن شما نگهداری می‌شوند. برای نام‌گذاری این نسخه ${iso(keys)} را فشار دهید.`,
  problem:
    "بارگذاری نسخه‌های قدیمی‌تر انجام نشد. موارد ذخیره‌شده روی این دستگاه نمایش داده می‌شود.",
  working: (name: string, when: string): string =>
    `نسخهٔ کاری — ${iso(name)}، ${when}`,
  workingLabel: "نسخهٔ کاری",
  dayGroup: (at: number, now: number, fmt?: I18nFormatters): string =>
    faDayGroup(at, now, fmt),
  summary: (changes: number, scenes: number): string =>
    scenes === 0
      ? faCounted(changes, "تغییر")
      : `${faCounted(changes, "تغییر")}، ${faCounted(scenes, "صحنه")}`,
  namedBy: (name: string, time: string): string =>
    `نام‌گذاری توسط ${iso(name)} در ${time}`,
  onDevice: "روی این دستگاه",
  savedByYou: SAVED_BY_YOU,
  beforeRestore: BEFORE_RESTORE,
  beforeReconnect: BEFORE_RECONNECT,
  recovered: RECOVERED,
  changesSince: "تغییرات از",
  chooseBaseline: "نسخه‌ای انتخاب کنید",
  show: "نمایش",
  modes: ["روی صفحه", "در کنار هم", "فقط ستاره‌ها", "همان‌گونه که بود"],
  compareNewer:
    "تغییرات فقط بر پایهٔ متن و عنصر نمایش داده می‌شوند: یکی از این دو نسخه با نسخهٔ جدیدتری از Manent نوشته شده است.",
  compareEngines:
    "تغییرات فقط بر پایهٔ متن و عنصر نمایش داده می‌شوند: این دو نسخه با موتورهای چیدمان متفاوتی چیده شده‌اند و ممکن است صفحه‌شکن‌ها تفاوت داشته باشند.",
  filter: "فیلتر",
  allScenes: "همهٔ صحنه‌ها",
  allPeople: "همهٔ افراد",
  previousChange: "تغییر قبلی",
  nextChange: "تغییر بعدی",
  noChangesSince: (name: string): string =>
    `از ${iso(name)} تغییری رخ نداده است.`,
  stepName: (i: number, n: number): string => `تغییر ${faPosition(i, n)}`,
  draftsOnly: "فقط پیش‌نویس‌ها",
  allVersions: "همه",
  currentVersion: "اکنون",
  versionFilter: "فیلتر نسخه‌ها",
  backToScript: "بازگشت به متن",
  backToRundown: "بازگشت به جدول پخش",
  readOnlyReview: "فقط خواندنی",
  workingPreview: "نسخهٔ کاری — فقط خواندنی",
  minimapLabel: "طرح کلی سابقه",
  minimapHeading: "طرح کلی",
  allItems: "همه",
  changedOnly: "تغییریافته",
  changedScenesCount: (changed: number, total: number): string =>
    `${faCount(changed)} از ${faCount(total)} تغییر یافته`,
  sceneChangesLabel: (changes: number): string => faCounted(changes, "تغییر"),
  noChangedScenes: "هیچ صحنهٔ تغییریافته‌ای وجود ندارد.",
  noChangedRows: "هیچ ردیف تغییریافته‌ای وجود ندارد.",
  viewingVersion: (ref: string): string => `مشاهدهٔ ${ref}`,
  showingChangesSince: (ref: string): string => `نمایش تغییرات از ${ref}`,
  restoreTitle: (ref: string): string => `بازگردانی ${ref}؟`,
  restoreBody: "متن کنونی با نام «پیش از بازگردانی» نگهداری می‌شود.",
  restore: "بازگردانی",
  restoreButton: (ref: string): string => `بازگردانی ${ref}`,
  restoreSceneTitle: (scene: string, ref: string): string =>
    `بازگردانی صحنهٔ ${iso(scene)} از ${ref}؟`,
  restoreSceneBody: (scene: string): string =>
    `صحنهٔ ${iso(scene)} به شکل کنونی در «پیش از بازگردانی» نگهداری می‌شود و بقیهٔ متن بی‌تغییر می‌ماند.`,
  restoreSceneButton: (scene: string): string =>
    `بازگردانی صحنهٔ ${iso(scene)}`,
  restoredYou: (ref: string): string => `${ref} بازگردانی شد. ${KEPT}`,
  restoredSceneYou: (scene: string, ref: string): string =>
    `صحنهٔ ${iso(scene)} از ${ref} بازگردانی شد. ${KEPT}`,
  restoredBy: (name: string, ref: string, time: string): string =>
    `${iso(name)} در ساعت ${time} نسخهٔ ${ref} را بازگردانی کرد. تغییرهای بعدی شما محفوظ است.`,
  restoredSceneBy: (
    name: string,
    scene: string,
    ref: string,
    time: string,
  ): string =>
    `${iso(name)} در ساعت ${time} صحنهٔ ${iso(scene)} را از ${ref} بازگردانی کرد. تغییرهای بعدی شما محفوظ است.`,
  refused: (ref: string): string =>
    `بازگردانی ${ref} انجام نشد: این نسخه دیگر قابل بازگردانی نیست. آن را در حالت «همان‌گونه که بود» باز کنید و بخش مورد نیازتان را کپی کنید.`,
  savedYou: "توسط شما ذخیره شد.",
  namedByOther: (name: string, draft: string): string =>
    `${iso(name)} پیش‌نویسی را نام‌گذاری کرد: ${q(draft)}.`,
  saveUnconfirmed:
    "تأیید این نسخه ممکن نشد. پیش از تلاش دوباره، تاریخچهٔ نسخه‌ها را بررسی کنید.",
  restoreUnavailable:
    "بازیابی متوقف شد چون ذخیرهٔ یک کپی از نسخهٔ فعلی تأیید نشد. تغییرات خود را بررسی کنید و دوباره تلاش کنید.",
  restoreUnconfirmed:
    "پیش از تلاش دوباره، تاریخچهٔ نسخه‌ها را بررسی کنید. ممکن است بازیابی انجام شده باشد.",
  rundownOffline:
    "برای ذخیره، نام‌گذاری یا بازیابی یک نسخه از جدول پخش به شبکه وصل شوید.",
  nameFailed: "نام‌گذاری این پیش‌نویس انجام نشد.",
  tryAgain: "دوباره امتحان کنید",
  writtenBy: (name: string, when: string, previous: string | null): string =>
    previous === null
      ? `نوشتهٔ ${iso(name)}، ${when}`
      : `نوشتهٔ ${iso(name)}، ${when} · پیش‌تر ${previous}`,
  writtenBefore: (name: string, when: string): string =>
    `نوشتهٔ ${iso(name)}، پیش از ${when}`,
  noAuthor:
    "نویسنده‌ای ثبت نشده است: این متن از ورودی آمده یا پیش از ثبت سابقه نوشته شده است.",
  nameField: "نام‌گذاری این پیش‌نویس",
  ordinals: [
    "پیش‌نویس اول",
    "پیش‌نویس دوم",
    "پیش‌نویس سوم",
    "پیش‌نویس چهارم",
    "پیش‌نویس پنجم",
    "پیش‌نویس ششم",
    "پیش‌نویس هفتم",
    "پیش‌نویس هشتم",
    "پیش‌نویس نهم",
    "پیش‌نویس دهم",
  ],
  draftNumber: (n: number): string => `پیش‌نویس ${faCount(n)}`,
  versionFrom: (timestamp: string): string => `نسخهٔ ${timestamp}`,
  quoteRef: (label: string): string => q(label),
  seeWhatChanged: "مشاهدهٔ تغییرات",
  seriesLadder: SERIES_LADDER,
  animationLadder: [...SERIES_LADDER, "ضبط صدا", "انیماتیک", "نسخهٔ منطبق"],
});
