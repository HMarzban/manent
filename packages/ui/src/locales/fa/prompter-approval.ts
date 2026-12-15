// Native Persian (fa) UI words for a rundown whose stories need approval before they reach the prompter.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { faCounted, iso } from "./helpers.ts";

export const FA_PROMPTER_APPROVAL: UiWordTables["prompterApproval"] =
  Object.freeze({
    ruleLabel: "خبرها نیازمند تأیید هستند",
    ruleHint:
      "هر خبر فقط وقتی به پرامپتر می‌رسد که کسی که اجازهٔ ارسال به آن را دارد تأییدش کند. پس از تغییر، متن تأییدشده می‌ماند تا خبر دوباره تأیید شود.",
    ruleTakesOff:
      "با روشن کردن این گزینه، خبرهایی که خودکار ارسال شده‌اند تا زمان تأیید از پرامپتر برداشته می‌شوند.",
    ruleNeedsConnection: "تغییر این گزینه نیازمند اتصال به شبکه است.",
    ruleNeedsAccess:
      "تغییر این گزینه نیازمند مجوز ویرایش جدول پخش و ارسال به پرامپتر است.",
    ruleOnAir: "این گزینه تغییر نکرد: بازهٔ پخش باز است.",
    ruleUnchanged: "این گزینه تغییر نکرد. دوباره امتحان کنید.",
    approve: "تأیید",
    approveRowLabel: (title: string): string =>
      `تأیید ${iso(title)} برای پرامپتر`,
    approveAndSend: "تأیید و ارسال به پرامپتر",
    approved: "تأییدشده",
    notApproved: "تأییدنشده",
    changed: "تغییریافته پس از تأیید",
    approvedBy: (name: string, time: string): string =>
      `تأیید ${iso(name)} در ساعت ${time}`,
    approvedAt: (time: string): string => `تأییدشده در ساعت ${time}`,
    changedDetail: "پرامپتر همچنان متن تأییدشده را نشان می‌دهد.",
    needApproval: (count: number): string =>
      `${faCounted(count, "خبر")} نیازمند تأیید`,
    approvedAndSent: (title: string, time: string): string =>
      `${iso(title)} تأیید شد و ساعت ${time} روی پرامپتر رفت`,
    approveNeedsSync: (count: number): string =>
      `برای تأیید، ابتدا باید ${faCounted(count, "تغییر")} در انتظار این دستگاه همگام شود.`,
    approveNeedsConnection: (title: string): string =>
      `${iso(title)} تأیید نشد: این دستگاه آفلاین است. پس از اتصال دوباره تأیید کنید.`,
    noneApprovedBefore: (title: string): string =>
      `نسخهٔ قبلی ${iso(title)} ارسال نشد: هیچ نسخهٔ پیشین تأییدشده‌ای وجود ندارد.`,
    leftOutOfText: (count: number): string =>
      `${faCounted(count, "خبر")} تأیید نشده است و در متن پرامپتر نمی‌آید.`,
    textNeedsConnection:
      "متن پرامپتر نوشته نشد: متن تأییدشده از سرور می‌آید و این دستگاه به آن دسترسی ندارد. پس از اتصال دوباره امتحان کنید.",
  });
