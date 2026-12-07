// GCC Arabic UI catalogs: writers' room, room log, Present screen and copies/start-from.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import {
  AR_SCENES_NOM,
  arCount,
  arJoin,
  arPlural,
  iso,
  nounForms,
  q,
} from "./helpers.ts";

type StartFromTarget = "film" | "episode" | "stage_play";

const AR_HEADINGS_NOM = nounForms({
  zero: "0 عناوين مشاهد",
  one: "عنوان مشهد واحد",
  two: "عنوانا مشهد",
  few: "عناوين مشاهد",
  many: "عنوان مشهد",
  other: "عنوان مشهد",
});

const TARGET_NOUN: Readonly<Record<StartFromTarget, string>> = Object.freeze({
  film: "فيلم",
  episode: "حلقة",
  stage_play: "مسرحية",
});

export const AR_ROOM: UiWordTables["room"] = Object.freeze({
  stoppedFollowing: (name: string): string => `توقفت متابعة ${iso(name)}.`,
  followedLeft: (name: string): string =>
    `توقفت متابعة ${iso(name)} لأنه لم يعد في هذا النص.`,
  takeKeysAction: "تولّي التحكم",
  takeKeysLost: (name: string): string =>
    `تعذّر تولّي التحكم؛ فقد سبقك ${iso(name)} إلى ذلك.`,
  driverTookKeys: (name: string): string =>
    `تولّى ${iso(name)} التحكم. تتبع نافذة الغرفة ${iso(name)} الآن.`,
  driverStoppedPresenting: (name: string): string =>
    `توقف ${iso(name)} عن العرض.`,
  pitchAction: "طرح سطر",
  pitchFieldLabel: "طرح سطر بديل",
  pitchFieldPlaceholder: "اكتب صياغة أخرى لهذا السطر. اضغط Enter لطرحها.",
  pitchNeedsSpeech: (name: string): string =>
    `يتطلب وجود مؤشر ${iso(name)} داخل حوار`,
  noDriverHint: "اختر «تولّي التحكم» في النص لتتبع هذه النافذة مؤشرك.",
});

export const AR_ROOM_LOG_TAG: UiWordTables["roomLogTag"] = Object.freeze({
  landed: "معتمد",
  showrunner: "المشرف الدرامي",
  joke: "نكتة",
  future: "لاحقاً",
});

export const AR_ROOM_LOG: UiWordTables["roomLog"] = Object.freeze({
  entry: "سجل الغرفة",
  title: (episodeTitle: string): string => `${iso(episodeTitle)} · سجل الغرفة`,
  empty:
    "دوّن ما يقال في الغرفة. ابدأ السطر بوسم /landed أو /showrunner أو /joke أو /future لوسمه.",
  tagsGroup: "الوسوم",
  tagButton: (tag: keyof typeof AR_ROOM_LOG_TAG): string =>
    `وسم: ${AR_ROOM_LOG_TAG[tag]}`,
  tags: AR_ROOM_LOG_TAG,
  linkCommand: "ربط بنبضة أو مشهد",
  unlinkCommand: "إزالة الرابط",
  sceneMarker: (sceneNumber: string): string => `مشهد ${iso(sceneNumber)}`,
  linkedScene: (sceneNumber: string): string =>
    `مرتبط بالمشهد ${iso(sceneNumber)}`,
  linkedBeat: (beatText: string): string => `مرتبط بالنبضة ${q(beatText)}`,
  tagged: (tags: readonly string[]): string => `موسوم: ${arJoin(tags)}`,
  needsLine: "يتطلب وضع المؤشر على سطر",
});

export const AR_PRESENT: UiWordTables["present"] = Object.freeze({
  roomWindowTitle: (title: string): string => `نافذة الغرفة — ${iso(title)}`,
  backToScript: "العودة إلى النص",
  backToBook: "العودة إلى الكتاب",
  outline: "المخطط",
  minimapLabel: "مخطط النص",
  toggleOutline: "إظهار مخطط النص",
  pinOutline: "إبقاء المخطط مفتوحاً",
  filterScenes: "تصفية المشاهد",
  filterPlaceholder: "الانتقال إلى مشهد…",
  noMatchingScenes: "لا توجد مشاهد مطابقة",
  sceneCount: (n: number): string => arPlural(n, AR_SCENES_NOM),
  following: (name: string): string => `تتابع ${iso(name)}`,
  roomView: "نافذة الغرفة",
  jumpTo: (label: string): string => `الانتقال إلى ${iso(label)}`,
  progressPercent: (pct: number): string => `${arCount(pct)}%`,
  sceneProgress: (current: number, total: number): string =>
    `المشهد ${arCount(current)} من ${arCount(total)}`,
  chapterProgress: (current: number, total: number): string =>
    `الفصل ${arCount(current)} من ${arCount(total)}`,
  previousScene: "المشهد السابق",
  nextScene: "المشهد التالي",
  previousChapter: "الفصل السابق",
  nextChapter: "الفصل التالي",
});

export const AR_COPIES: UiWordTables["copies"] = Object.freeze({
  copyTitle: (title: string): string => `${iso(title)} — نسخة`,
  notSaved: (title: string): string =>
    `تعذّرت إضافة ${q(title)} إلى المكتبة. حاول مجدداً.`,
  tryOnCopy: "جرّب على نسخة أولاً",
  copying: "جارٍ النسخ…",
  copyLocked: (title: string): string =>
    `أُنشئت نسخة باسم ${q(title)} وأُقفلت أرقام صفحاتها. وبقي الأصل دون تغيير.`,
  openBeside: "فتح بجانب النص",
  copyLockRefused: (title: string): string =>
    `تعذّر إقفال أرقام صفحات النسخة. تبقى النسخة محفوظة باسم ${q(title)}.`,
  startFromTitle: (title: string, target: StartFromTarget): string =>
    `${iso(title)} — ${TARGET_NOUN[target]}`,
  startedFromBook: (
    target: StartFromTarget,
    sourceTitle: string,
    chapters: number,
  ): string =>
    `بدأ إنشاء ${TARGET_NOUN[target]} من ${q(sourceTitle)}: ${arPlural(chapters, AR_HEADINGS_NOM)}، عنوان لكل فصل. وبقي الكتاب دون تغيير.`,
  startedFromScript: (target: StartFromTarget, sourceTitle: string): string =>
    `بدأ إنشاء ${TARGET_NOUN[target]} من ${q(sourceTitle)}. وبقي الأصل دون تغيير.`,
  startFromRefused: (target: StartFromTarget, sourceTitle: string): string =>
    `تعذّر بدء ${TARGET_NOUN[target]} من ${q(sourceTitle)}. حاول مجدداً.`,
  sourceReadOnly: "للقراءة فقط هنا — افتحه للتحرير",
});
