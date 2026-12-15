// GCC Arabic UI words for a rundown whose stories need approval before they reach the prompter.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { arCount, arPlural, iso, nounForms } from "./helpers.ts";

const AR_STORIES_NOM = nounForms({
  zero: "0 أخبار",
  one: "خبر واحد",
  two: "خبران",
  few: "أخبار",
  many: "خبراً",
  other: "خبر",
});

export const AR_PROMPTER_APPROVAL: UiWordTables["prompterApproval"] =
  Object.freeze({
    ruleLabel: "الأخبار تحتاج إلى موافقة",
    ruleHint:
      "لا يصل الخبر إلى الملقّن إلا بعد موافقة شخص يحق له الإرسال إليه. وبعد أي تعديل يبقى النص الموافَق عليه حتى تتم الموافقة على الخبر من جديد.",
    ruleTakesOff:
      "تشغيل هذا الخيار يزيل عن الملقّن الأخبار التي أُرسلت تلقائياً إلى أن تتم الموافقة عليها.",
    ruleNeedsConnection: "يتطلب تغيير هذا الخيار اتصالاً بالشبكة.",
    ruleNeedsAccess:
      "يتطلب تغيير هذا الخيار صلاحية تعديل جدول البث والإرسال إلى الملقّن.",
    ruleOnAir: "تعذّر تغيير هذا الخيار: نافذة البث مفتوحة.",
    ruleUnchanged: "تعذّر تغيير هذا الخيار. حاول مجدداً.",
    approve: "موافقة",
    approveRowLabel: (title: string): string =>
      `الموافقة على ${iso(title)} للملقّن`,
    approveAndSend: "موافقة وإرسال إلى الملقّن",
    approved: "تمت الموافقة",
    notApproved: "دون موافقة",
    changed: "تغيّر بعد الموافقة",
    approvedBy: (name: string, time: string): string =>
      `وافق ${iso(name)} عند ${time}`,
    approvedAt: (time: string): string => `تمت الموافقة عند ${time}`,
    changedDetail: "لا يزال الملقّن يعرض النص الموافَق عليه.",
    needApproval: (count: number): string =>
      `بانتظار الموافقة: ${arPlural(count, AR_STORIES_NOM)}`,
    approvedAndSent: (title: string, time: string): string =>
      `تمت الموافقة على ${iso(title)}، على الملقّن عند ${time}`,
    approveNeedsSync: (count: number): string =>
      `تتطلب الموافقة مزامنة التعديلات المنتظرة على هذا الجهاز أولاً، وعددها ${arCount(count)}.`,
    approveNeedsConnection: (title: string): string =>
      `تعذّرت الموافقة على ${iso(title)}: هذا الجهاز غير متصل. أعد الموافقة بعد عودة الاتصال.`,
    noneApprovedBefore: (title: string): string =>
      `تعذّر إرسال النسخة السابقة من ${iso(title)}: لم تتم الموافقة على أي نسخة سابقة.`,
    leftOutOfText: (count: number): string =>
      `أخبار دون موافقة لا يضمها نص الملقّن: ${arPlural(count, AR_STORIES_NOM)}.`,
    textNeedsConnection:
      "تعذّرت كتابة نص الملقّن: يأتي النص الموافَق عليه من الخادم، وهذا الجهاز لا يصل إليه. حاول مجدداً بعد عودة الاتصال.",
  });
