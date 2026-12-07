// Native Persian (fa) UI catalogs: project names, pinned facts, pre-send checks, outline, find bar and place readouts.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { faCount, faCounted, iso, q } from "./helpers.ts";

const FA_NAME_KINDS = Object.freeze({
  character: Object.freeze({
    heading: "شخصیت‌ها",
    add: "افزودن شخصیت",
    placeholder: "شخصیت — نامی که بالای دیالوگ‌ها می‌آید",
    choice: "شخصیت",
    list: "شخصیت‌ها",
  }),
  set: Object.freeze({
    heading: "لوکیشن‌ها",
    add: "افزودن لوکیشن",
    placeholder: "لوکیشن — مکانی که در عنوان صحنه‌ها می‌آید",
    choice: "لوکیشن",
    list: "لوکیشن‌ها",
  }),
  term: Object.freeze({
    heading: "واژگان",
    add: "افزودن واژه",
    placeholder: "واژه — کلمه‌ای که باید با املای یکسان نوشته شود",
    choice: "واژه",
    list: "واژگان",
  }),
});

export const FA_NAMES: UiWordTables["names"] = Object.freeze({
  kinds: FA_NAME_KINDS,
  rename: "تغییر نام",
  remove: "حذف",
  save: "ذخیره",
  cancel: "انصراف",
  filterPlaceholder: "فیلتر نام‌ها…",
  clearFilter: "پاک کردن فیلتر",
  noMatches: "هیچ نامی با این فیلتر هم‌خوانی ندارد.",
  alreadyListed: (name: string): string => `${q(name)} هم‌اکنون در فهرست هست.`,
  empty:
    "نام‌های ثبت‌شده اینجا هنگام نوشتن پیشنهاد می‌شوند و زیر نام‌های نزدیک به آن‌ها خط کشیده می‌شود.",
  nearlyMatches: (name: string): string =>
    `نزدیک به ${q(name)} در نام‌های پروژه است`,
  reasons: Object.freeze({
    useListed: "نیازمند قرار گرفتن مکان‌نما روی نام زیرخط‌دار است",
    addToProject: "نیازمند قرار گرفتن مکان‌نما روی یک کلمه است",
  }),
  added: (name: string, kind: keyof typeof FA_NAME_KINDS): string =>
    `${q(name)} به فهرست ${FA_NAME_KINDS[kind].list} پروژه افزوده شد.`,
});

export const FA_FACTS: UiWordTables["facts"] = Object.freeze({
  heading: "نکته‌ها",
  listLabel: "نکته‌های سنجاق‌شده",
  pin: "سنجاق در نکته‌های پروژه",
  pinned: "در نکته‌های پروژه سنجاق شد.",
  projectSettings: "تنظیمات پروژه",
  empty:
    "سطری را انتخاب کنید و «سنجاق در نکته‌های پروژه» را بزنید تا اینجا نگه داشته شود.",
  remove: "حذف",
  textRemoved: "متن حذف شد",
  place: (
    episodeNumber: number | null,
    sceneLabel: string | null,
  ): string | null => {
    if (episodeNumber !== null && sceneLabel !== null) {
      return `${faCount(episodeNumber)} · صحنهٔ ${iso(sceneLabel)}`;
    }
    if (episodeNumber !== null) return `${faCount(episodeNumber)}`;
    if (sceneLabel !== null) return `صحنهٔ ${iso(sceneLabel)}`;
    return null;
  },
});

export const FA_CHECKS: UiWordTables["checks"] = Object.freeze({
  heading: (n: number): string =>
    n > 0 ? `بررسی‌ها (${faCount(n)})` : "بررسی‌ها",
  summary: (n: number): string => `${faCounted(n, "مورد")} برای بازبینی`,
  showAll: "نمایش همه",
  hide: "پنهان کردن",
  refresh: "بررسی دوباره",
  jumpToLine: "رفتن به سطر",
  nothing: "پیش از ارسال، موردی برای بازبینی وجود ندارد.",
  newName: (name: string): string =>
    `${q(name)} تازه است و در نام‌های پروژه نیست`,
  nearMatch: (found: string, listed: string): string =>
    `${q(found)} شبیه ${q(listed)} در نام‌های پروژه است`,
  overusedWord: (word: string, count: number): string =>
    `${q(word)} ${faCounted(count, "بار")} تکرار شده است`,
  pagesOverTarget: (pages: number, over: number, target: number): string =>
    `${faCounted(pages, "صفحه")}، ${faCount(over)} صفحه بیش از هدف ${faCount(target)}`,
  newProperNounSince: (word: string, draftName: string): string =>
    `${q(word)} از پیش‌نویس ${q(draftName)} تازه است`,
  emptyFootnote: (ordinal: number): string =>
    `پاورقی ${faCount(ordinal)} بدون متن است`,
  figureMissingAlt: (label: string): string => `${q(label)} توضیح ندارد`,
  chapterUnderTarget: (title: string, words: number, target: number): string =>
    `${q(title)} در ${faCount(words)} از ${faCount(target)} کلمه`,
  unbalancedQuotes: (snippet: string): string =>
    `نقل‌قول باز و بسته‌نشده در ${q(snippet)}`,
  flag: "علامت‌گذاری",
  flagHeading: "علامت‌گذاری برای شخص",
  flagEmpty: "شخص دیگری با دسترسی دیدگاه روی این متن وجود ندارد.",
  flaggedFor: (firstName: string): string =>
    `علامت‌گذاری‌شده برای ${iso(firstName)}`,
  flaggedMessage: (subject: string, firstName: string): string =>
    `${q(subject)} برای ${iso(firstName)} علامت‌گذاری شد.`,
});

export const FA_OUTLINE: UiWordTables["outline"] = Object.freeze({
  outline: "طرح کلی",
  besideTitle: (title: string): string => `${iso(title)} · طرح کلی`,
  empty: "قسمت را به نثر بنویسید. هر گام یک عنوان صحنه و خلاصهٔ آن است.",
  startScript: "شروع متن از طرح کلی",
  stateBar: (beats: number): string =>
    `طرح کلی این متن ${faCounted(beats, "گام")} دارد`,
  started: (count: number): string =>
    `متن از طرح کلی آغاز شد: ${faCounted(count, "عنوان صحنه")}.`,
  undo: "واگرد",
  startReason: "نیازمند متن خالی است که طرح کلی آن گام داشته باشد",
});

export const FA_FIND: UiWordTables["find"] = Object.freeze({
  find: "جست‌وجو",
  replace: "جایگزینی",
  replaceWith: "جایگزین با",
  replaceAll: "جایگزینی همه",
  previous: "نتیجهٔ قبلی",
  next: "نتیجهٔ بعدی",
  close: "بستن نوار جست‌وجو",
  clearFind: "پاک کردن جست‌وجو",
  count: (current: number | null, count: number): string =>
    count === 0
      ? "موردی یافت نشد"
      : `${faCount(current ?? 0)} از ${faCount(count)}`,
});

export const FA_PLACE: UiWordTables["place"] = Object.freeze({
  scene: (number: string, heading: string): string =>
    `صحنهٔ ${iso(number)} · ${iso(heading)}`,
  nextLine: (name: string): string => `سطر بعدی برای ${iso(name)}`,
  whereAmI: (parts: readonly string[]): string => parts.join(" · "),
});
