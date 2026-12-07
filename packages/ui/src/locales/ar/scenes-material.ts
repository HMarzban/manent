// GCC Arabic UI catalogs: scenes, scene moves/cards, assignment, alternates/cuts material and sortable screen-reader announcements.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import {
  AR_ELEMENTS_OBL,
  AR_SCENES_NOM,
  arCount,
  arPlural,
  iso,
  nounForms,
  q,
} from "./helpers.ts";

type Kind =
  | "film"
  | "series"
  | "show"
  | "news"
  | "podcast"
  | "book"
  | "game"
  | "stage_play";

const AR_CHAPTERS_NOM = nounForms({
  zero: "0 فصول",
  one: "فصل واحد",
  two: "فصلان",
  few: "فصول",
  many: "فصلاً",
  other: "فصل",
});

const AR_KNOTS_NOM = nounForms({
  zero: "0 عُقد",
  one: "عقدة واحدة",
  two: "عقدتان",
  few: "عُقد",
  many: "عقدة",
  other: "عقدة",
});

const AR_SEGMENTS_NOM = nounForms({
  zero: "0 فقرات",
  one: "فقرة واحدة",
  two: "فقرتان",
  few: "فقرات",
  many: "فقرة",
  other: "فقرة",
});

const AR_SLUGS_NOM = nounForms({
  zero: "0 بنود",
  one: "بند واحد",
  two: "بندان",
  few: "بنود",
  many: "بنداً",
  other: "بند",
});

function unitForms(format: string, kind: Kind | null) {
  if (format === "manuscript") return AR_CHAPTERS_NOM;
  if (format === "ink") return AR_KNOTS_NOM;
  if (format === "variety" && kind === "podcast") return AR_SEGMENTS_NOM;
  if (format === "variety") return AR_SLUGS_NOM;
  return AR_SCENES_NOM;
}

function describeFor(format: string, kind: Kind | null): string {
  if (format === "manuscript") return "ضع عنواناً لفصل جديد لإضافته إلى كتابك.";
  if (format === "variety" && kind === "podcast") {
    return "صِف فقرة لتصبح فقرة عند كتابتها.";
  }
  if (format === "variety") return "صِف بنداً ليصبح بنداً عند كتابته.";
  return "صِف مشهداً ليصبح عنوان مشهد عند كتابته.";
}

function newCardTitle(format: string, kind: Kind | null): string {
  if (format === "manuscript") return "فصل جديد";
  if (format === "ink") return "عقدة جديدة";
  if (format === "variety" && kind === "podcast") return "فقرة جديدة";
  if (format === "variety") return "بند جديد";
  return "مشهد جديد";
}

function countLabel(
  shown: number,
  total: number,
  format: string,
  kind: Kind | null,
): string {
  if (shown !== total) return `${arCount(shown)} من ${arCount(total)}`;
  return arPlural(total, unitForms(format, kind));
}

function noMatches(format: string, kind: Kind | null): string {
  if (format === "manuscript") return "لا توجد فصول مطابقة.";
  if (format === "ink") return "لا توجد عُقد مطابقة.";
  if (format === "variety" && kind === "podcast")
    return "لا توجد فقرات مطابقة.";
  if (format === "variety") return "لا توجد بنود مطابقة.";
  return "لا توجد مشاهد مطابقة.";
}

const sceneLength = (eighths: number): string => {
  const pages = Math.floor(eighths / 8);
  const rest = eighths % 8;
  if (rest === 0) return arCount(pages);
  return pages === 0
    ? `\u2066${rest}/8\u2069`
    : `\u2066${arCount(pages)} ${rest}/8\u2069`;
};

const EXCERPT_LIMIT = 40;
function excerptOf(text: string): string {
  const trimmed = text.trim();
  if (trimmed.length <= EXCERPT_LIMIT) return trimmed;
  return `${trimmed.slice(0, EXCERPT_LIMIT).trimEnd()}…`;
}

export const AR_SCENES: UiWordTables["scenes"] = Object.freeze({
  synopsis: "ملخص المشهد",
  synopsisPlaceholder: "ملخص المشهد…",
  omitted: "محذوف",
  length: sceneLength,
  lengthPages: (eighths: number): string =>
    eighths === 8 ? "صفحة واحدة" : `${sceneLength(eighths)} صفحة`,
  chapterPages: (eighths: number): string => {
    const pages = Math.max(1, Math.round(eighths / 8));
    return `${arCount(pages)} ص.`;
  },
});

export const AR_SCENE_MOVE: UiWordTables["sceneMove"] = Object.freeze({
  move: "نقل",
  moveUp: "نقل للأعلى",
  moveDown: "نقل للأسفل",
  moveToStart: "نقل إلى البداية",
  moveToEnd: "نقل إلى النهاية",
  noScene: "يتطلب تحديد مشهد في تبويب المشاهد",
  moved: (scene: string): string => `نُقل ${iso(scene)}.`,
  movedGainingPage: (scene: string, page: string): string =>
    `نُقل ${iso(scene)}. تكتسب الصفحة ${iso(page)} صفحة A.`,
  movedGainingPages: (scene: string, first: string, last: string): string =>
    `نُقل ${iso(scene)}. تكتسب الصفحات من ${iso(first)} إلى ${iso(last)} صفحات A.`,
  scene: (number: string): string => `المشهد ${iso(number)}`,
  named: (place: string, length: string): string =>
    `${iso(place)}، ${iso(length)} صفحة`,
  namedOnePage: (place: string): string => `${iso(place)}، صفحة واحدة`,
  showAs: "عرض المشاهد كقائمة أو بطاقات",
  list: "قائمة",
  cards: "بطاقات",
  noPages: "بلا صفحات بعد",
  clearFilter: "مسح التصفية",
  addCard: "إضافة",
  addSynopsis: "أضف ملخصاً…",
  editSynopsis: "تعديل الملخص",
  describeFor,
  newCardTitle,
  countLabel,
  noMatches,
  shortScene: (number: string): string => `مشهد ${iso(number)}`,
  viewing: (place: string): string => `تُعرض الآن ${iso(place)}`,
  backTo: (place: string): string => `العودة إلى ${iso(place)}`,
});

export const AR_ASSIGNMENT: UiWordTables["assignment"] = Object.freeze({
  writer: "الكاتب",
  noWriter: "بلا كاتب",
  progress: "التقدم",
  progressNames: Object.freeze({
    not_started: "لم يبدأ",
    drafting: "قيد الكتابة",
    handed_in: "مُسلَّم",
  }),
  sceneMark: (name: string, progress: string): string =>
    `${iso(name)} · ${progress}`,
});

export const AR_MATERIAL: UiWordTables["material"] = Object.freeze({
  alternates: "بدائل",
  closeAlternates: "إغلاق البدائل",
  addAlternate: "إضافة",
  useThis: "اعتماد هذا",
  pitched: "مقترح من الغرفة",
  anotherWay: "اكتب صياغة أخرى لهذا السطر. اضغط Enter لاعتمادها.",
  anotherWayName: "صياغة أخرى لهذا السطر",
  marker: (count: number): string => `1/${arCount(count + 1)}`,
  markerName: (count: number): string => `بدائل، 1 من ${arCount(count + 1)}`,
  swapped: (name: string | null): string =>
    name === null ? "تم اعتماد بديلك." : `تم اعتماد بديل ${iso(name)}.`,
  printWithAlternates: "طباعة مع البدائل",
  printedMark: "(بديل)",
  moveToCuts: "نقل إلى القصاصات",
  cuts: "القصاصات",
  filter: "تصفية…",
  clearFilter: "مسح التصفية",
  cutsEmpty: "تظهر المقاطع المحذوفة هنا حتى تتمكن من استعادتها لاحقاً.",
  cutsNoMatches: "لا توجد قصاصات تطابق هذه التصفية.",
  cutsMatchCount: (shown: number, total: number): string =>
    `${arCount(shown)} من ${arCount(total)}`,
  beforeFirstScene: "قبل المشهد الأول",
  movedToCuts: (count: number): string =>
    `نُقل ${arPlural(count, AR_ELEMENTS_OBL)} إلى القصاصات.`,
  movedSceneToCuts: (scene: string): string =>
    `نُقل المشهد ${iso(scene)} إلى القصاصات.`,
  movedChapterToCuts: "نُقل الفصل إلى القصاصات.",
  cannotCutOnly: "لا يمكن نقل النص كاملاً إلى القصاصات.",
  restoredFromCuts: (count: number, originGone: boolean): string =>
    originGone
      ? `استُعيد ${arPlural(count, AR_ELEMENTS_OBL)} من القصاصات في نهاية النص لأن موضعه الأصلي لم يعد موجوداً.`
      : `استُعيد ${arPlural(count, AR_ELEMENTS_OBL)} من القصاصات.`,
  elementCount: (count: number): string => arPlural(count, AR_ELEMENTS_OBL),
  cutMeta: (sceneHeading: string, count: number): string =>
    `${iso(sceneHeading)} · ${arPlural(count, AR_ELEMENTS_OBL)}`,
  cutMetaBeforeFirst: (count: number): string =>
    `قبل المشهد الأول · ${arPlural(count, AR_ELEMENTS_OBL)}`,
  restore: "استعادة",
  restoreName: (firstLine: string): string => {
    const excerpt = excerptOf(firstLine);
    return excerpt === "" ? "استعادة" : `استعادة ${q(excerpt)}`;
  },
});

export const AR_SORTABLE: UiWordTables["sortable"] = Object.freeze({
  instructions:
    "لالتقاط عنصر، اضغط Space أو Enter. استخدم مفاتيح الأسهم لنقله، وSpace أو Enter لإفلاته، وEsc لإعادته إلى موضعه.",
  pickedUp: (label: string, position: number, count: number): string =>
    `تم التقاط ${iso(label)}، في الموضع ${arCount(position)} من ${arCount(count)}.`,
  moved: (label: string, position: number, count: number): string =>
    `نُقل ${iso(label)} إلى الموضع ${arCount(position)} من ${arCount(count)}.`,
  movedToList: (
    label: string,
    position: number,
    count: number,
    listLabel: string,
  ): string =>
    `نُقل ${iso(label)} إلى الموضع ${arCount(position)} من ${arCount(count)} في ${iso(listLabel)}.`,
  dropped: (label: string, position: number, count: number): string =>
    `أُفلت ${iso(label)} في الموضع ${arCount(position)} من ${arCount(count)}.`,
  droppedInList: (
    label: string,
    position: number,
    count: number,
    listLabel: string,
  ): string =>
    `أُفلت ${iso(label)} في الموضع ${arCount(position)} من ${arCount(count)} في ${iso(listLabel)}.`,
  cancelled: (label: string, position: number, count: number): string =>
    `أُعيد ${iso(label)} إلى الموضع ${arCount(position)} من ${arCount(count)}.`,
});
