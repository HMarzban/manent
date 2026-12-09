// GCC Arabic UI catalog: trust messages and reconnect receipts.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import {
  AR_CHANGES_NOM,
  AR_CHANGES_OBL,
  arCount,
  arJoin,
  arPlural,
  iso,
  nounForms,
  q,
} from "./helpers.ts";

const AR_PASSAGES_NOM = nounForms({
  zero: "0 مقاطع",
  one: "مقطع واحد",
  two: "مقطعان",
  few: "مقاطع",
  many: "مقطعاً",
  other: "مقطع",
});

const AR_SCRIPTS_NOM = nounForms({
  zero: "0 نصوص متزامنة",
  one: "نص متزامن واحد",
  two: "نصان متزامنان",
  few: "نصوص متزامنة",
  many: "نصاً متزامناً",
  other: "نص متزامن",
});

const AR_PREFS_OBL = nounForms({
  zero: "0 تفضيلات",
  one: "تفضيل واحد",
  two: "تفضيلين",
  few: "تفضيلات",
  many: "تفضيلاً",
  other: "تفضيل",
});

const pagesTransition = (
  before: number | null,
  after: number | null,
): string =>
  before === null || after === null
    ? ""
    : ` · من ${arCount(before)} إلى ${arCount(after)} صفحة`;

const USED_OTHER = "استُخدمت الصياغة الأخرى";

export const AR_MESSAGES: UiWordTables["messages"] = Object.freeze({
  receipt: Object.freeze({
    synced: (n: number): string => `تمت مزامنة ${arPlural(n, AR_CHANGES_OBL)}`,
    overlaps: (n: number): string =>
      n === 1
        ? "مقطع واحد متداخل — للمراجعة"
        : n === 2
          ? "مقطعان متداخلان — للمراجعة"
          : `${arPlural(n, AR_PASSAGES_NOM)} متداخلة — للمراجعة`,
    unplaced: (n: number): string =>
      `تعذّر وضع ${arCount(n)} — محفوظة في النص المستعاد`,
  }),
  actions: Object.freeze({
    review: "مراجعة",
    seeWhatChanged: "عرض ما تغيّر",
    openBeside: "فتح بجانب النص",
    openThem: "فتحها",
    exportCopy: "تصدير",
    scriptSettings: "إعدادات النص",
    undo: "تراجع",
  }),
  offlineDataCleared: (
    restored: number,
    lostTitles: readonly string[],
  ): string => {
    const back =
      restored === 1
        ? "عاد نص متزامن واحد."
        : restored === 2
          ? "عاد نصان متزامنان."
          : `عادت ${arPlural(restored, AR_SCRIPTS_NOM)}.`;
    if (lostTitles.length === 0) {
      return `مسح هذا المتصفح بيانات Manent المحفوظة دون اتصال. ${back}`;
    }
    const quoted = lostTitles.map((title) => q(title));
    return `مسح هذا المتصفح بيانات Manent المحفوظة دون اتصال. ${back} كانت ${arJoin(quoted)} محفوظة هنا فقط ولا يمكن استعادتها.`;
  },
  rebuiltNone:
    "أعاد Manent تنظيم طريقة حفظ هذا النص. يبدأ سجل التراجع لهذا النص من جديد ابتداءً من الآن.",
  rebuiltReapplied: (reapplied: number): string =>
    `أعاد Manent تنظيم طريقة حفظ هذا النص أثناء غيابك. أُعيد تطبيق ${arPlural(reapplied, AR_CHANGES_OBL)}. يبدأ سجل التراجع لهذا النص من جديد ابتداءً من الآن.`,
  oldOfflineWork: (before: string | null): string =>
    before === null
      ? "تعذّر دمج التغييرات التي أجريتها دون اتصال تلقائياً. حُفظت باسم «مستعاد — هذا الجهاز»."
      : `تعذّر دمج التغييرات التي أجريتها دون اتصال منذ ${before} تلقائياً. حُفظت باسم «مستعاد — هذا الجهاز، ${before}».`,
  accessRemoved: (title: string, notSent: number): string =>
    `لم يعد لديك وصول إلى ${q(title)}. حُفظت ${arPlural(notSent, AR_CHANGES_NOM)} التي لم تُرسل على هذا الجهاز.`,
  deletedWhileOffline: (
    title: string,
    byName: string,
    on: string,
    notSent: number,
  ): string =>
    `حذف ${iso(byName)} ${q(title)} في ${on}. حُفظت ${arPlural(notSent, AR_CHANGES_NOM)} التي لم تُرسل على هذا الجهاز.`,
  changesRefusedAll:
    "لم يتمكن Manent من قبول تغييرات هذا الجهاز. حُفظت باسم «مستعاد — هذا الجهاز».",
  changesRefusedSome:
    "لم يتمكن Manent من قبول بعض تغييرات هذا الجهاز. حُفظت باسم «مستعاد — هذا الجهاز» وأُعيد تطبيق البقية.",
  crashRecovered: (count: number): string =>
    count === 1
      ? "كان آخر تغيير واحد محفوظاً بالفعل."
      : `كانت آخر ${arPlural(count, AR_CHANGES_OBL)} محفوظة بالفعل.`,
  settingChangedByOther: (
    byName: string,
    noun: string,
    valueLabel: string,
    pagesBefore: number | null,
    pagesAfter: number | null,
  ): string =>
    `غيّر ${iso(byName)} ${noun} إلى ${valueLabel}${pagesTransition(pagesBefore, pagesAfter)}.`,
  settingChangedByYou: (
    noun: string,
    valueLabel: string,
    pagesBefore: number | null,
    pagesAfter: number | null,
  ): string =>
    `أصبح ${noun} الآن ${valueLabel}${pagesTransition(pagesBefore, pagesAfter)}.`,
  settingRefused: (noun: string): string =>
    `أُجري تعديلك على ${noun} قبل إقفال أرقام الصفحات ولم يُطبّق.`,
  preferencesReset: (count: number): string =>
    `تمت إعادة تعيين ${arPlural(count, AR_PREFS_OBL)}.`,
  reviewSettled: (
    choice: "theirs" | "other" | "mine" | "merged" | "recovered",
    names: string | null,
    scene: string | null,
  ): string => {
    const action =
      choice === "theirs"
        ? names === null
          ? USED_OTHER
          : `استُخدمت صياغة ${iso(names)}`
        : choice === "other"
          ? USED_OTHER
          : choice === "mine"
            ? "استُخدمت صياغتك"
            : choice === "merged"
              ? "أُبقي على الصياغة المدمجة"
              : "أُعيد النص المستعاد";
    return scene === null ? `${action}.` : `${action} في ${iso(scene)}.`;
  },
});
