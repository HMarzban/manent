// Native Persian (fa) UI catalog: Project settings.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { faCount, faCounted, iso } from "./helpers.ts";

const LOCKED_NOUNS = Object.freeze({
  film: "متن",
  series: "قسمت",
  show: "آیتم",
  news: "خبر",
  podcast: "قسمت",
  book: "دست‌نویس",
  game: "متن",
  stage_play: "متن",
});

const RENAME = "تغییر نام";
const REMOVE = "حذف";
const AS_FORMAT = "مطابق قالب";

export const FA_PROJECT: UiWordTables["project"] = Object.freeze({
  heading: "تنظیمات پروژه",
  groups: Object.freeze({
    format_style: "قالب و سبک",
    names_facts: "نام‌ها و نکته‌ها",
    people: "افراد",
    drafts: "پیش‌نویس‌ها",
  }),
  scopeLine: Object.freeze({
    film: (title: string): string =>
      `مشترک میان همهٔ متن‌های ${iso(title)} که شمارهٔ صفحه‌هایشان قفل نیست.`,
    series: (title: string): string =>
      `مشترک میان همهٔ قسمت‌های ${iso(title)} که شمارهٔ صفحه‌هایشان قفل نیست.`,
    show: (title: string): string =>
      `مشترک میان همهٔ آیتم‌های ${iso(title)} که شمارهٔ صفحه‌هایشان قفل نیست.`,
    news: (title: string): string =>
      `مشترک میان همهٔ خبرهای ${iso(title)} که شمارهٔ صفحه‌هایشان قفل نیست.`,
    podcast: (title: string): string =>
      `مشترک میان همهٔ قسمت‌های ${iso(title)} که شمارهٔ صفحه‌هایشان قفل نیست.`,
    book: (title: string): string =>
      `مشترک میان همهٔ دست‌نویس‌های ${iso(title)} که شمارهٔ صفحه‌هایشان قفل نیست.`,
    game: (title: string): string =>
      `مشترک میان همهٔ متن‌های ${iso(title)} که شمارهٔ صفحه‌هایشان قفل نیست.`,
    stage_play: (title: string): string =>
      `مشترک میان همهٔ متن‌های ${iso(title)} که شمارهٔ صفحه‌هایشان قفل نیست.`,
  }),
  lockedLine: (
    kind: keyof typeof LOCKED_NOUNS,
    locked: number,
    total: number,
  ): string =>
    `${faCount(locked)} از ${faCount(total)} ${LOCKED_NOUNS[kind]} شمارهٔ صفحه‌هایشان قفل است و سبک زمان قفل شدن را حفظ می‌کنند.`,
  ownerOnly: "فقط مالک پروژه می‌تواند این تنظیمات را تغییر دهد.",
  editorsOnly: "فقط ویراستاران می‌توانند نام‌ها و نکته‌ها را تغییر دهند.",
  acts: Object.freeze({
    add: "افزودن پرده",
    rename: RENAME,
    remove: REMOVE,
    empty: "بدون پرده: صحنه‌ها پیوسته پشت سر هم می‌آیند.",
  }),
  ladder: Object.freeze({
    add: "افزودن نام",
    rename: RENAME,
    remove: REMOVE,
    empty:
      "بدون رده‌بندی پیش‌نویس. فرمان «نام‌گذاری این پیش‌نویس…» نام‌های پیش‌نویس اول، پیش‌نویس دوم و مانند آن را پیشنهاد می‌دهد.",
  }),
  groupRoles: Object.freeze({
    edit: "مجاز به ویرایش",
    comment: "مجاز به دیدگاه",
  }),
  groupRow: (name: string, role: string | null, members: number): string =>
    [
      iso(name),
      ...(role === null ? [] : [role]),
      faCounted(members, "نفر"),
    ].join(" · "),
  watermark: "واترمارک",
  watermarkLine:
    "نام هر خواننده روی هر صفحه، هم در نمایشگر و هم در فایل PDF او دیده می‌شود.",
  fromProjectSettings: (title: string): string =>
    `از تنظیمات پروژهٔ ${iso(title)}`,
  openProjectSettings: "باز کردن تنظیمات پروژه",
  frozenWhenLocked: (date: string): string =>
    `هنگام قفل شدن شمارهٔ صفحه‌ها در ${date} ثابت شد.`,
  applyToEvery: (element: string): string => `اعمال بر همهٔ ${element}`,
  paletteScope: "این پروژه",
  templateForEpisodes: "قسمت‌های تازه از این الگو آغاز می‌شوند.",
  templateForScripts: "متن‌های تازه از این الگو آغاز می‌شوند.",
  templateDiffers: (name: string): string =>
    `برخی ردیف‌ها با ${iso(name)} تفاوت دارند.`,
  styleFields: Object.freeze({
    capitals: "حروف بزرگ",
    spaceBefore: "فاصله پیش از بند",
    indent: "تورفتگی",
    width: "عرض",
  }),
  styleCapitals: Object.freeze({
    on: "روشن",
    off: "خاموش",
    asFormat: AS_FORMAT,
  }),
  styleLines: (count: number): string => faCounted(count, "سطر"),
  styleInches: (inches: string): string => `${iso(inches)} اینچ`,
  styleAsFormat: AS_FORMAT,
  styleFormatDefault: "پیش‌فرض قالب",
  styleDefaultValue: (value: string): string => `پیش‌فرض: ${value}`,
  styleChangedCount: (n: number): string => `${faCount(n)} تغییریافته`,
  styleValueCapitals: (on: boolean): string =>
    on ? "حروف بزرگ: روشن" : "حروف بزرگ: خاموش",
  styleValueSpaceBefore: (count: number): string =>
    `فاصله پیش از بند: ${faCounted(count, "سطر")}`,
  styleValueIndent: (inches: string): string => `تورفتگی: ${iso(inches)} اینچ`,
  styleValueWidth: (inches: string): string => `عرض: ${iso(inches)} اینچ`,
  styleReset: "بازنشانی",
  styleResetAll: "بازنشانی همه",
  targetNone: "بدون هدف",
  targetPages: (count: number): string => faCounted(count, "صفحه"),
  ladderFromTemplate: (name: string): string => `از الگوی ${iso(name)}.`,
  ownStyleChanged: (element: string, pages: string | null): string =>
    pages === null
      ? `سبک ${element} تغییر کرد.`
      : `سبک ${element} تغییر کرد · ${pages}.`,
  otherSettingChanged: (
    byName: string,
    noun: string,
    value: string,
    title: string,
  ): string =>
    `${iso(byName)} تنظیم ${noun} را در تنظیمات پروژهٔ ${iso(title)} به ${value} تغییر داد.`,
  otherStyleChanged: (
    byName: string,
    element: string,
    title: string,
    pages: string | null,
  ): string =>
    pages === null
      ? `${iso(byName)} سبک ${element} را در تنظیمات پروژهٔ ${iso(title)} تغییر داد.`
      : `${iso(byName)} سبک ${element} را در تنظیمات پروژهٔ ${iso(title)} تغییر داد · ${pages}.`,
  settingRefusedOwnerOnly: (title: string): string =>
    `تغییر شما در تنظیمات پروژهٔ ${iso(title)} اعمال نشد: فقط مالک پروژه می‌تواند آن‌ها را تغییر دهد.`,
  appliedToEvery: (element: string): string => `بر همهٔ ${element} اعمال شد.`,
});
