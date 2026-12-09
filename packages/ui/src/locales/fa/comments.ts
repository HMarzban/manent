// Native Persian (fa) UI catalogs: comments, writers-only notes, review rounds and suggestions.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { faCount, faCounted, iso, q } from "./helpers.ts";

const inScene = (scene: string | null, text: string): string =>
  scene === null ? text : `${iso(scene)} · ${text}`;

export const FA_COMMENTS: UiWordTables["comments"] = Object.freeze({
  tab: "دیدگاه‌ها",
  commentLabel: "دیدگاه",
  commentOnSceneCommand: "دیدگاه دربارهٔ این صحنه",
  commentOnScriptCommand: "دیدگاه دربارهٔ متن",
  addressed: "اعمال شد",
  declined: "رد شد",
  writersOnly: "فقط برای نویسندگان",
  composerPlaceholder: "دیدگاه — برای اشاره به کسی @ بنویسید",
  replyPlaceholder: "پاسخ — برای اشاره به کسی @ بنویسید",
  reply: "پاسخ",
  resolve: "بستن",
  reason: "دلیل",
  reasonPlaceholder: "دلیل — چه تغییری انجام شد یا چرا تغییری داده نشد",
  needsSelection: "ثبت دیدگاه نیازمند انتخاب بخشی از متن است.",
  resolvedMessage: (
    authorFirst: string | null,
    outcome: "addressed" | "declined" | null,
  ): string => {
    const target =
      authorFirst === null ? "دیدگاه شما" : `دیدگاه ${iso(authorFirst)}`;
    if (outcome === "addressed")
      return `${target} با وضعیت «اعمال شد» بسته شد.`;
    if (outcome === "declined") return `${target} با وضعیت «رد شد» بسته شد.`;
    return `${target} بسته شد.`;
  },
  reopenedMessage: (authorFirst: string | null): string =>
    authorFirst === null
      ? "دیدگاه شما دوباره باز شد."
      : `دیدگاه ${iso(authorFirst)} دوباره باز شد.`,
  undo: "واگرد",
  reopen: "باز کردن دوباره",
  resolvedLine: (
    outcome: "addressed" | "declined" | null,
    fullName: string,
    dayTime: string,
  ): string => {
    const action =
      outcome === "addressed"
        ? "اعمال‌شده توسط"
        : outcome === "declined"
          ? "ردشده توسط"
          : "بسته‌شده توسط";
    return `${action} ${iso(fullName)} · ${dayTime}`;
  },
  pagePlace: (page: string): string => `ص. ${iso(page)}`,
  scenePlace: (scene: string): string => `صحنهٔ ${iso(scene)}`,
  wholeScript: "کل متن",
  noMatches: "موردی یافت نشد",
  peopleOffline: "پس از اتصال به شبکه، نام افراد برای اشاره نمایش داده می‌شود.",
  mention: (fullName: string): string => `@${iso(fullName)}`,
  flaggedForYou: (byFirst: string): string =>
    `${iso(byFirst)} به شما اشاره کرده است`,
  flaggedForOther: (forFirst: string, byFirst: string): string =>
    `${iso(byFirst)} به ${iso(forFirst)} اشاره کرده است`,
  noteLabel: "یادداشت",
  notePlaceholder: "یادداشت — فقط نویسندگان آن را می‌بینند",
  filterOpen: "باز",
  filterMine: "برای من",
  filterAll: "همه",
  filterResolved: "بسته",
  filterWithCount: (label: string, count: number): string =>
    count > 0 ? `${label} (${faCount(count)})` : label,
  showOpen: "نمایش موارد باز",
  emptyMine: "هنوز دیدگاهی برای شما ثبت نشده است.",
  emptyRoundOpen: "همهٔ دیدگاه‌های این دور بسته شده‌اند.",
  emptyRoundResolved: "هنوز دیدگاه بسته‌ای در این دور وجود ندارد.",
  emptyRoundAll: "هنوز دیدگاهی در این دور ثبت نشده است.",
  earlierReplies: (count: number): string =>
    `نمایش ${faCounted(count, "پاسخ قبلی")}`,
  roundProgress: (resolved: number, total: number): string =>
    `${faCount(resolved)} از ${faCount(total)} بسته شد`,
  roundOpenCount: (open: number, total: number): string =>
    `${faCount(open)}/${faCount(total)}`,
  loadingComments: "در حال باز کردن دیدگاه‌ها…",
  loadingPeople: "در حال باز کردن فهرست افراد…",
  roundTitle: (name: string, dayDate: string): string =>
    `${iso(name)} · ${dayDate}`,
  rename: "تغییر نام",
  roundNameField: "نام دور بازبینی",
  roundRenamedMessage: (name: string): string =>
    `نام دور بازبینی به ${q(name)} تغییر یافت.`,
  emptyMac:
    "بخشی از متن را انتخاب کنید و ⌘⌥M بزنید. برای یادداشت ویژهٔ نویسندگان [[ بنویسید.",
  emptyOther:
    "بخشی از متن را انتخاب کنید و «دیدگاه» را بزنید. برای یادداشت ویژهٔ نویسندگان [[ بنویسید.",
  emptyVarietyMac:
    "بخشی از متن را انتخاب کنید و ⌘⌥M بزنید. برای یادداشت ویژهٔ نویسندگان ⌘⌥N بزنید.",
  emptyVarietyOther:
    "بخشی از متن را انتخاب کنید و «دیدگاه»، یا برای یادداشت ویژهٔ نویسندگان «یادداشت» را انتخاب کنید.",
  sceneOpen: (n: number): string => `${faCount(n)} باز`,
  sceneOpenLabel: "باز",
  textRemoved: "متن حذف شد",
  gutterLabel: (comments: number, notes = 0): string => {
    const commentPart = comments === 0 ? null : faCounted(comments, "دیدگاه");
    const notePart = notes === 0 ? null : faCounted(notes, "یادداشت");
    if (commentPart !== null && notePart !== null) {
      return `${commentPart}، ${notePart}`;
    }
    return commentPart ?? notePart ?? faCounted(0, "دیدگاه");
  },
  positionOf: (current: number, total: number): string =>
    `${faCount(current)} از ${faCount(total)}`,
  blockAnnotations: "دیدگاه‌ها و یادداشت‌های این سطر",
  blockItemLabel: (
    kind: "comment" | "note",
    indexInKind: number,
    countOfKind: number,
  ): string => {
    const noun = kind === "note" ? "یادداشت" : "دیدگاه";
    return countOfKind > 1 ? `${noun} ${faCount(indexInKind + 1)}` : noun;
  },
  previous: "قبلی",
  next: "بعدی",
  metaLine: (dayTime: string, place: string | null): string =>
    place === null ? dayTime : `${dayTime} · ${place}`,
  authorMeta: (name: string, dayTime: string): string =>
    `${iso(name)} · ${dayTime}`,
  loadProblem:
    "بارگذاری دیدگاه‌ها انجام نشد. موارد ذخیره‌شده روی این دستگاه نمایش داده می‌شود.",
});

export const FA_SUGGESTIONS: UiWordTables["suggestions"] = Object.freeze({
  useThis: "پذیرش این متن",
  keepAsItWas: "حفظ متن قبلی",
  beforeLabel: "پیش از تغییر",
  suggestedLabel: "پیشنهادی",
  undo: "واگرد",
  suggested: (scene: string | null, name: string | null): string =>
    inScene(
      scene,
      name === null
        ? "پیشنهاد شما"
        : `${iso(name)} این تغییر را پیشنهاد کرده است`,
    ),
  used: (name: string, scene: string | null): string =>
    scene === null
      ? `پیشنهاد ${iso(name)} اعمال شد.`
      : `پیشنهاد ${iso(name)} در ${iso(scene)} اعمال شد.`,
  kept: (scene: string | null): string =>
    scene === null ? "متن قبلی حفظ شد." : `${iso(scene)} به شکل قبلی حفظ شد.`,
});
