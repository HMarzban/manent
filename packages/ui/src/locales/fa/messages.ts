// Native Persian (fa) UI catalog: trust messages and reconnect receipts.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { faCount, faCounted, faJoin, iso, q } from "./helpers.ts";

const pagesTransition = (
  before: number | null,
  after: number | null,
): string =>
  before === null || after === null
    ? ""
    : ` · از ${faCount(before)} به ${faCount(after)} صفحه`;

const USED_OTHER = "متن دیگر به‌کار رفت";

export const FA_MESSAGES: UiWordTables["messages"] = Object.freeze({
  receipt: Object.freeze({
    synced: (n: number): string => `${faCounted(n, "تغییر")} همگام شد`,
    overlaps: (n: number): string =>
      `${faCounted(n, "بخش")} هم‌پوشانی دارد — بازبینی`,
    unplaced: (n: number): string =>
      `${faCount(n)} مورد جای‌گذاری نشد — در متن بازیابی‌شده نگهداری شد`,
  }),
  actions: Object.freeze({
    review: "بازبینی",
    seeWhatChanged: "مشاهدهٔ تغییرات",
    openBeside: "باز کردن در کنار متن",
    openThem: "باز کردن آن‌ها",
    exportCopy: "خروجی گرفتن",
    scriptSettings: "تنظیمات متن",
    undo: "واگرد",
  }),
  offlineDataCleared: (
    restored: number,
    lostTitles: readonly string[],
  ): string => {
    const back = `${faCounted(restored, "متن همگام‌شده")} بازگردانده شد.`;
    if (lostTitles.length === 0) {
      return `این مرورگر داده‌های آفلاین Manent را پاک کرد. ${back}`;
    }
    const quoted = lostTitles.map((title) => q(title));
    return `این مرورگر داده‌های آفلاین Manent را پاک کرد. ${back} ${faJoin(quoted)} فقط اینجا بود و قابل بازیابی نیست.`;
  },
  rebuiltNone:
    "Manent شیوهٔ ذخیرهٔ این متن را بازچینی کرد. سابقهٔ واگرد برای این متن از همین حالا از نو آغاز می‌شود.",
  rebuiltReapplied: (reapplied: number): string =>
    `Manent هنگام نبود شما شیوهٔ ذخیرهٔ این متن را بازچینی کرد. ${faCounted(reapplied, "تغییر")} شما دوباره اعمال شد. سابقهٔ واگرد برای این متن از همین حالا از نو آغاز می‌شود.`,
  oldOfflineWork: (before: string | null): string =>
    before === null
      ? "تغییرات آفلاین شما به‌طور خودکار ادغام نشد. این تغییرات با نام «بازیابی‌شده — این دستگاه» ذخیره شدند."
      : `تغییرات آفلاین شما از ${before} به بعد به‌طور خودکار ادغام نشد. این تغییرات با نام «بازیابی‌شده — این دستگاه، ${before}» ذخیره شدند.`,
  accessRemoved: (title: string, notSent: number): string =>
    `دیگر به ${q(title)} دسترسی ندارید. ${faCounted(notSent, "تغییر")} ارسال‌نشدهٔ شما روی این دستگاه نگهداری می‌شود.`,
  deletedWhileOffline: (
    title: string,
    byName: string,
    on: string,
    notSent: number,
  ): string =>
    `${q(title)} در تاریخ ${on} توسط ${iso(byName)} حذف شد. ${faCounted(notSent, "تغییر")} ارسال‌نشدهٔ شما روی این دستگاه نگهداری می‌شود.`,
  changesRefusedAll:
    "Manent نتوانست تغییرات این دستگاه را بپذیرد. این تغییرات با نام «بازیابی‌شده — این دستگاه» ذخیره شدند.",
  changesRefusedSome:
    "Manent نتوانست برخی از تغییرات این دستگاه را بپذیرد. آن‌ها با نام «بازیابی‌شده — این دستگاه» ذخیره شدند و بقیه دوباره اعمال شدند.",
  crashRecovered: (count: number): string =>
    `${faCounted(count, "تغییر")} آخر شما از پیش ذخیره شده بود.`,
  settingChangedByOther: (
    byName: string,
    noun: string,
    valueLabel: string,
    pagesBefore: number | null,
    pagesAfter: number | null,
  ): string =>
    `${iso(byName)} تنظیم ${noun} را به ${valueLabel} تغییر داد${pagesTransition(pagesBefore, pagesAfter)}.`,
  settingChangedByYou: (
    noun: string,
    valueLabel: string,
    pagesBefore: number | null,
    pagesAfter: number | null,
  ): string =>
    `${noun} اکنون ${valueLabel} است${pagesTransition(pagesBefore, pagesAfter)}.`,
  settingRefused: (noun: string): string =>
    `تغییر شما در ${noun} پیش از قفل شدن شمارهٔ صفحه‌ها انجام شده بود و اعمال نشد.`,
  preferencesReset: (count: number): string =>
    `${faCounted(count, "ترجیح")} بازنشانی شد.`,
  reviewSettled: (
    choice: "theirs" | "other" | "mine" | "merged" | "recovered",
    names: string | null,
    scene: string | null,
  ): string => {
    const action =
      choice === "theirs"
        ? names === null
          ? USED_OTHER
          : `متن ${iso(names)} به‌کار رفت`
        : choice === "other"
          ? USED_OTHER
          : choice === "mine"
            ? "متن شما به‌کار رفت"
            : choice === "merged"
              ? "متن ادغام‌شده حفظ شد"
              : "متن بازیابی‌شده بازگردانده شد";
    return scene === null ? `${action}.` : `${action} در ${iso(scene)}.`;
  },
});
