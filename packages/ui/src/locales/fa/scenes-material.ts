// Native Persian (fa) UI catalogs: scenes, scene moves/cards, assignment, alternates/cuts material and sortable screen-reader announcements.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { faCount, faCounted, iso, q } from "./helpers.ts";

type Kind =
  | "film"
  | "series"
  | "show"
  | "news"
  | "podcast"
  | "book"
  | "game"
  | "stage_play";

function unitSingular(format: string, kind: Kind | null): string {
  if (format === "manuscript") return "فصل";
  if (format === "ink") return "گره";
  if (format === "variety" && kind === "podcast") return "آیتم";
  if (format === "variety") return "بند";
  return "صحنه";
}

function describeFor(format: string, kind: Kind | null): string {
  if (format === "manuscript")
    return "برای افزودن به کتاب، عنوانی برای فصل جدید بنویسید.";
  if (format === "variety" && kind === "podcast") {
    return "آیتمی را توصیف کنید تا هنگام نوشتن به آیتم تبدیل شود.";
  }
  if (format === "variety") {
    return "بندی را توصیف کنید تا هنگام نوشتن به بند تبدیل شود.";
  }
  return "صحنه‌ای را توصیف کنید تا هنگام نوشتن به عنوان صحنه تبدیل شود.";
}

function newCardTitle(format: string, kind: Kind | null): string {
  if (format === "manuscript") return "فصل جدید";
  if (format === "ink") return "گرهٔ جدید";
  if (format === "variety" && kind === "podcast") return "آیتم جدید";
  if (format === "variety") return "بند جدید";
  return "صحنهٔ جدید";
}

function countLabel(
  shown: number,
  total: number,
  format: string,
  kind: Kind | null,
): string {
  if (shown !== total) return `${faCount(shown)} از ${faCount(total)}`;
  return faCounted(total, unitSingular(format, kind));
}

function noMatches(format: string, kind: Kind | null): string {
  if (format === "manuscript") return "هیچ فصلی هم‌خوانی ندارد.";
  if (format === "ink") return "هیچ گره‌ای هم‌خوانی ندارد.";
  if (format === "variety" && kind === "podcast") {
    return "هیچ آیتمی هم‌خوانی ندارد.";
  }
  if (format === "variety") return "هیچ بندی هم‌خوانی ندارد.";
  return "هیچ صحنه‌ای هم‌خوانی ندارد.";
}

const sceneLength = (eighths: number): string => {
  const pages = Math.floor(eighths / 8);
  const rest = eighths % 8;
  if (rest === 0) return String(pages);
  return pages === 0
    ? `\u2066${rest}/8\u2069`
    : `\u2066${pages} ${rest}/8\u2069`;
};

const EXCERPT_LIMIT = 40;
function excerptOf(text: string): string {
  const trimmed = text.trim();
  if (trimmed.length <= EXCERPT_LIMIT) return trimmed;
  return `${trimmed.slice(0, EXCERPT_LIMIT).trimEnd()}…`;
}

export const FA_SCENES: UiWordTables["scenes"] = Object.freeze({
  synopsis: "خلاصهٔ صحنه",
  synopsisPlaceholder: "خلاصهٔ صحنه…",
  omitted: "حذف‌شده",
  length: sceneLength,
  lengthPages: (eighths: number): string =>
    eighths === 8 ? "۱ صفحه" : `${sceneLength(eighths)} صفحه`,
  chapterPages: (eighths: number): string => {
    const pages = Math.max(1, Math.round(eighths / 8));
    return `${faCount(pages)} ص.`;
  },
});

export const FA_SCENE_MOVE: UiWordTables["sceneMove"] = Object.freeze({
  move: "جابه‌جایی",
  moveUp: "انتقال به بالا",
  moveDown: "انتقال به پایین",
  moveToStart: "انتقال به ابتدا",
  moveToEnd: "انتقال به انتها",
  noScene: "نیازمند انتخاب صحنه‌ای در زبانهٔ صحنه‌ها است",
  moved: (scene: string): string => `${iso(scene)} جابه‌جا شد.`,
  movedGainingPage: (scene: string, page: string): string =>
    `${iso(scene)} جابه‌جا شد. صفحهٔ ${iso(page)} یک صفحهٔ A گرفت.`,
  movedGainingPages: (scene: string, first: string, last: string): string =>
    `${iso(scene)} جابه‌جا شد. صفحه‌های ${iso(first)} تا ${iso(last)} صفحه‌های A گرفتند.`,
  scene: (number: string): string => `صحنهٔ ${iso(number)}`,
  named: (place: string, length: string): string =>
    `${iso(place)}، ${iso(length)} صفحه`,
  namedOnePage: (place: string): string => `${iso(place)}، ۱ صفحه`,
  showAs: "نمایش صحنه‌ها به‌صورت فهرست یا کارت",
  list: "فهرست",
  cards: "کارت‌ها",
  noPages: "هنوز صفحه‌ای ندارد",
  clearFilter: "پاک کردن فیلتر",
  addCard: "افزودن",
  addSynopsis: "خلاصه‌ای بنویسید…",
  editSynopsis: "ویرایش خلاصه",
  describeFor,
  newCardTitle,
  countLabel,
  noMatches,
  shortScene: (number: string): string => `صحنهٔ ${iso(number)}`,
  viewing: (place: string): string => `در حال مشاهدهٔ ${iso(place)}`,
  backTo: (place: string): string => `بازگشت به ${iso(place)}`,
});

export const FA_ASSIGNMENT: UiWordTables["assignment"] = Object.freeze({
  writer: "نویسنده",
  noWriter: "بدون نویسنده",
  progress: "پیشرفت",
  progressNames: Object.freeze({
    not_started: "آغاز نشده",
    drafting: "در حال نگارش",
    handed_in: "تحویل‌شده",
  }),
  sceneMark: (name: string, progress: string): string =>
    `${iso(name)} · ${progress}`,
});

export const FA_MATERIAL: UiWordTables["material"] = Object.freeze({
  alternates: "جایگزین‌ها",
  closeAlternates: "بستن جایگزین‌ها",
  addAlternate: "افزودن",
  useThis: "انتخاب این سطر",
  pitched: "پیشنهاد اتاق",
  anotherWay: "بیان دیگری برای این سطر بنویسید. Enter را بزنید تا ثبت شود.",
  anotherWayName: "بیان دیگر برای این سطر",
  marker: (count: number): string => `\u20661/${count + 1}\u2069`,
  markerName: (count: number): string =>
    `جایگزین‌ها، ۱ از ${faCount(count + 1)}`,
  swapped: (name: string | null): string =>
    name === null
      ? "جایگزین شما انتخاب شد."
      : `جایگزین ${iso(name)} انتخاب شد.`,
  printWithAlternates: "چاپ همراه با جایگزین‌ها",
  printedMark: "(جایگزین)",
  moveToCuts: "انتقال به بریده‌ها",
  cuts: "بریده‌ها",
  filter: "فیلتر…",
  clearFilter: "پاک کردن فیلتر",
  cutsEmpty:
    "بخش‌هایی که از متن بریده می‌شوند اینجا می‌مانند تا هر زمان بخواهید آن‌ها را برگردانید.",
  cutsNoMatches: "هیچ بریده‌ای با این فیلتر هم‌خوانی ندارد.",
  cutsMatchCount: (shown: number, total: number): string =>
    `${faCount(shown)} از ${faCount(total)}`,
  beforeFirstScene: "پیش از صحنهٔ اول",
  movedToCuts: (count: number): string =>
    `${faCounted(count, "عنصر")} به بریده‌ها منتقل شد.`,
  movedSceneToCuts: (scene: string): string =>
    `صحنهٔ ${iso(scene)} به بریده‌ها منتقل شد.`,
  movedChapterToCuts: "فصل به بریده‌ها منتقل شد.",
  cannotCutOnly: "نمی‌توان کل متن را به بریده‌ها منتقل کرد.",
  restoredFromCuts: (count: number, originGone: boolean): string =>
    originGone
      ? `${faCounted(count, "عنصر")} از بریده‌ها به انتهای متن بازگردانده شد، زیرا جایگاه قبلی آن دیگر وجود نداشت.`
      : `${faCounted(count, "عنصر")} از بریده‌ها بازگردانده شد.`,
  elementCount: (count: number): string => faCounted(count, "عنصر"),
  cutMeta: (sceneHeading: string, count: number): string =>
    `${iso(sceneHeading)} · ${faCounted(count, "عنصر")}`,
  cutMetaBeforeFirst: (count: number): string =>
    `پیش از صحنهٔ اول · ${faCounted(count, "عنصر")}`,
  restore: "بازگردانی",
  restoreName: (firstLine: string): string => {
    const excerpt = excerptOf(firstLine);
    return excerpt === "" ? "بازگردانی" : `بازگردانی ${q(excerpt)}`;
  },
});

export const FA_SORTABLE: UiWordTables["sortable"] = Object.freeze({
  instructions:
    "برای برداشتن یک مورد، Space یا Enter را فشار دهید. با کلیدهای جهت‌نما آن را جابه‌جا کنید، با Space یا Enter رها کنید و با Esc به جای اولش برگردانید.",
  pickedUp: (label: string, position: number, count: number): string =>
    `${iso(label)} برداشته شد، در جایگاه ${faCount(position)} از ${faCount(count)}.`,
  moved: (label: string, position: number, count: number): string =>
    `${iso(label)} به جایگاه ${faCount(position)} از ${faCount(count)} منتقل شد.`,
  movedToList: (
    label: string,
    position: number,
    count: number,
    listLabel: string,
  ): string =>
    `${iso(label)} به جایگاه ${faCount(position)} از ${faCount(count)} در ${iso(listLabel)} منتقل شد.`,
  dropped: (label: string, position: number, count: number): string =>
    `${iso(label)} در جایگاه ${faCount(position)} از ${faCount(count)} قرار گرفت.`,
  droppedInList: (
    label: string,
    position: number,
    count: number,
    listLabel: string,
  ): string =>
    `${iso(label)} در جایگاه ${faCount(position)} از ${faCount(count)} در ${iso(listLabel)} قرار گرفت.`,
  cancelled: (label: string, position: number, count: number): string =>
    `${iso(label)} به جایگاه ${faCount(position)} از ${faCount(count)} بازگردانده شد.`,
});
