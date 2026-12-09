// GCC Arabic UI catalogs: comments, notes, review rounds and suggestions.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import {
  AR_COMMENTS_NOM,
  AR_NOTES_NOM,
  arCount,
  arPlural,
  iso,
  nounForms,
  q,
} from "./helpers.ts";

const AR_EARLIER_REPLIES = nounForms({
  zero: "عرض 0 ردود سابقة",
  one: "عرض رد سابق واحد",
  two: "عرض ردَّين سابقَين",
  few: "ردود سابقة",
  many: "رداً سابقاً",
  other: "رد سابق",
});

const inScene = (scene: string | null, text: string): string =>
  scene === null ? text : `${iso(scene)} · ${text}`;

export const AR_COMMENTS: UiWordTables["comments"] = Object.freeze({
  tab: "التعليقات",
  commentLabel: "تعليق",
  commentOnSceneCommand: "التعليق على هذا المشهد",
  commentOnScriptCommand: "التعليق على النص",
  addressed: "تمت المعالجة",
  declined: "مرفوض",
  writersOnly: "للكُتّاب فقط",
  composerPlaceholder: "تعليق — اكتب @ للإشارة إلى شخص",
  replyPlaceholder: "رد — اكتب @ للإشارة إلى شخص",
  reply: "رد",
  resolve: "إغلاق",
  reason: "السبب",
  reasonPlaceholder: "السبب — ما الذي تغيّر، أو لماذا لم يتغيّر",
  needsSelection: "يتطلب التعليق تحديد نص.",
  resolvedMessage: (
    authorFirst: string | null,
    outcome: "addressed" | "declined" | null,
  ): string => {
    const target =
      authorFirst === null ? "تعليقك" : `تعليق ${iso(authorFirst)}`;
    if (outcome === "addressed") return `أُغلق ${target} بحالة «تمت المعالجة».`;
    if (outcome === "declined") return `أُغلق ${target} بحالة «مرفوض».`;
    return `أُغلق ${target}.`;
  },
  reopenedMessage: (authorFirst: string | null): string =>
    authorFirst === null
      ? "أُعيد فتح تعليقك."
      : `أُعيد فتح تعليق ${iso(authorFirst)}.`,
  undo: "تراجع",
  reopen: "إعادة فتح",
  resolvedLine: (
    outcome: "addressed" | "declined" | null,
    fullName: string,
    dayTime: string,
  ): string => {
    const action =
      outcome === "addressed"
        ? "عالجه"
        : outcome === "declined"
          ? "رفضه"
          : "أغلقه";
    return `${action} ${iso(fullName)} · ${dayTime}`;
  },
  pagePlace: (page: string): string => `ص. ${iso(page)}`,
  scenePlace: (scene: string): string => `مشهد ${iso(scene)}`,
  wholeScript: "النص كاملاً",
  noMatches: "لا توجد نتائج",
  peopleOffline: "يظهر الأشخاص للإشارة إليهم عند الاتصال بالشبكة.",
  mention: (fullName: string): string => `@${iso(fullName)}`,
  flaggedForYou: (byFirst: string): string => `أشار إليك ${iso(byFirst)}`,
  flaggedForOther: (forFirst: string, byFirst: string): string =>
    `أشار ${iso(byFirst)} إلى ${iso(forFirst)}`,
  noteLabel: "ملاحظة",
  notePlaceholder: "ملاحظة — يراها الكُتّاب فقط",
  filterOpen: "مفتوحة",
  filterMine: "موجّهة لي",
  filterAll: "الكل",
  filterResolved: "مغلقة",
  filterWithCount: (label: string, count: number): string =>
    count > 0 ? `${label} (${arCount(count)})` : label,
  showOpen: "عرض المفتوحة",
  emptyMine: "لا توجد تعليقات موجّهة إليك بعد.",
  emptyRoundOpen: "أُغلقت جميع التعليقات في هذه الجولة.",
  emptyRoundResolved: "لا توجد تعليقات مغلقة في هذه الجولة بعد.",
  emptyRoundAll: "لا توجد تعليقات في هذه الجولة بعد.",
  earlierReplies: (count: number): string =>
    count <= 2
      ? arPlural(count, AR_EARLIER_REPLIES)
      : `عرض ${arPlural(count, AR_EARLIER_REPLIES)}`,
  roundProgress: (resolved: number, total: number): string =>
    `أُغلق ${arCount(resolved)} من ${arCount(total)}`,
  roundOpenCount: (open: number, total: number): string =>
    `${arCount(open)}/${arCount(total)}`,
  loadingComments: "جارٍ فتح التعليقات…",
  loadingPeople: "جارٍ فتح قائمة الأشخاص…",
  roundTitle: (name: string, dayDate: string): string =>
    `${iso(name)} · ${dayDate}`,
  rename: "إعادة تسمية",
  roundNameField: "اسم الجولة",
  roundRenamedMessage: (name: string): string =>
    `أُعيدت تسمية الجولة إلى ${q(name)}.`,
  emptyMac: "حدّد نصاً واضغط ⌘⌥M. اكتب [[ لإضافة ملاحظة يراها الكُتّاب فقط.",
  emptyOther:
    "حدّد نصاً واختر تعليق. اكتب [[ لإضافة ملاحظة يراها الكُتّاب فقط.",
  emptyVarietyMac:
    "حدّد نصاً واضغط ⌘⌥M، أو اضغط ⌘⌥N لإضافة ملاحظة يراها الكُتّاب فقط.",
  emptyVarietyOther:
    "حدّد نصاً واختر تعليق، أو ملاحظة لإضافة ملاحظة يراها الكُتّاب فقط.",
  sceneOpen: (n: number): string => `${arCount(n)} مفتوحة`,
  sceneOpenLabel: "مفتوحة",
  textRemoved: "أُزيل النص",
  gutterLabel: (comments: number, notes = 0): string => {
    const commentPart =
      comments === 0 ? null : arPlural(comments, AR_COMMENTS_NOM);
    const notePart = notes === 0 ? null : arPlural(notes, AR_NOTES_NOM);
    if (commentPart !== null && notePart !== null) {
      return `${commentPart}، ${notePart}`;
    }
    return commentPart ?? notePart ?? "0 تعليقات";
  },
  positionOf: (current: number, total: number): string =>
    `${arCount(current)} من ${arCount(total)}`,
  blockAnnotations: "التعليقات والملاحظات على هذا السطر",
  blockItemLabel: (
    kind: "comment" | "note",
    indexInKind: number,
    countOfKind: number,
  ): string => {
    const noun = kind === "note" ? "ملاحظة" : "تعليق";
    return countOfKind > 1 ? `${noun} ${arCount(indexInKind + 1)}` : noun;
  },
  previous: "السابق",
  next: "التالي",
  metaLine: (dayTime: string, place: string | null): string =>
    place === null ? dayTime : `${dayTime} · ${place}`,
  authorMeta: (name: string, dayTime: string): string =>
    `${iso(name)} · ${dayTime}`,
  loadProblem: "تعذّر تحميل التعليقات. يتم عرض ما هو محفوظ على هذا الجهاز.",
});

export const AR_SUGGESTIONS: UiWordTables["suggestions"] = Object.freeze({
  useThis: "اعتماد هذا",
  keepAsItWas: "الإبقاء كما كان",
  beforeLabel: "قبل",
  suggestedLabel: "مقترح",
  undo: "تراجع",
  suggested: (scene: string | null, name: string | null): string =>
    inScene(scene, name === null ? "اقترحت هذا" : `اقترح ${iso(name)} هذا`),
  used: (name: string, scene: string | null): string =>
    scene === null
      ? `تم اعتماد اقتراح ${iso(name)}.`
      : `تم اعتماد اقتراح ${iso(name)} في ${iso(scene)}.`,
  kept: (scene: string | null): string =>
    scene === null ? "أُبقي كما كان." : `أُبقي ${iso(scene)} كما كان.`,
});
