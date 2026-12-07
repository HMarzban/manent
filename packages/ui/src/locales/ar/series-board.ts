// GCC Arabic UI catalogs: Series view and Series Board.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { arCount, arPlural, iso, nounForms } from "./helpers.ts";

const AR_EPISODES_NOM = nounForms({
  zero: "0 حلقات",
  one: "حلقة واحدة",
  two: "حلقتان",
  few: "حلقات",
  many: "حلقة",
  other: "حلقة",
});

const AR_OPEN_NOTES_NOM = nounForms({
  zero: "0 ملاحظات مفتوحة",
  one: "ملاحظة مفتوحة واحدة",
  two: "ملاحظتان مفتوحتان",
  few: "ملاحظات مفتوحة",
  many: "ملاحظة مفتوحة",
  other: "ملاحظة مفتوحة",
});

const AR_BOARD_CARDS_NOM = nounForms({
  zero: "0 بطاقات لوحة",
  one: "بطاقة لوحة واحدة",
  two: "بطاقتا لوحة",
  few: "بطاقات لوحة",
  many: "بطاقة لوحة",
  other: "بطاقة لوحة",
});

const AR_CARDS_NOM = nounForms({
  zero: "0 بطاقات",
  one: "بطاقة واحدة",
  two: "بطاقتان",
  few: "بطاقات",
  many: "بطاقة",
  other: "بطاقة",
});

const AR_STORYLINES_NOM = nounForms({
  zero: "0 خطوط درامية",
  one: "خط درامي واحد",
  two: "خطان دراميان",
  few: "خطوط درامية",
  many: "خط درامي",
  other: "خط درامي",
});

export const AR_SERIES: UiWordTables["series"] = Object.freeze({
  columns: Object.freeze({
    ep: "الحلقة",
    title: "العنوان",
    writer: "الكاتب",
    stage: "المرحلة",
    due: "الموعد",
    pages: "الصفحات",
    lastEdited: "آخر تعديل",
  }),
  stages: Object.freeze({
    outline: "المخطط",
    board: "اللوحة",
    writersFirst: "المسودة الأولى للكاتب",
    studio: "الاستوديو",
    network: "المحطة",
    table: "قراءة الطاولة",
    white: "المسودة البيضاء",
    record: "تسجيل صوتي",
    animatic: "الأنيماتيك",
    conformed: "النسخة المطابَقة",
  }),
  seasonHeading: (title: string | null, season: number): string =>
    title === null
      ? `الموسم ${arCount(season)}`
      : `${iso(title)} · الموسم ${arCount(season)}`,
  empty: "لا توجد حلقات بعد",
  emptySeasonTag: "فارغ",
  newEpisode: "حلقة جديدة",
  newSeason: "موسم جديد",
  projectSettings: "إعدادات المشروع",
  untitledEpisode: "حلقة بلا عنوان",
  seasonName: (season: number): string => `الموسم ${arCount(season)}`,
  seasonShort: (season: number): string => `م${arCount(season)}`,
  renameSeason: "إعادة تسمية الموسم",
  seasonTitlePlaceholder: "عنوان الموسم (اختياري)",
  collapseSeason: (heading: string): string => `طيّ ${iso(heading)}`,
  expandSeason: (heading: string): string => `توسيع ${iso(heading)}`,
  jumpToSeason: (heading: string): string => `الانتقال إلى ${iso(heading)}`,
  episodeCount: (count: number): string => arPlural(count, AR_EPISODES_NOM),
  lockedCount: (count: number): string => `${arCount(count)} مقفلة`,
  openNotesCount: (count: number): string => arPlural(count, AR_OPEN_NOTES_NOM),
  targetPagesLabel: (pages: number): string => `الهدف ${arCount(pages)} ص.`,
  boardCardsCount: (count: number): string =>
    arPlural(count, AR_BOARD_CARDS_NOM),
  pagesOfTarget: (pages: number, target: number): string =>
    `${arCount(pages)} من ${arCount(target)} صفحة`,
  pagesLocked: "الصفحات مقفلة",
  openEpisode: (episode: string): string => `فتح ${iso(episode)}`,
  openScript: "فتح النص",
  openOutline: "فتح المخطط",
  openRoomLog: "فتح سجل الغرفة",
  openOnBoard: "فتح في اللوحة",
  renameEpisode: "إعادة تسمية الحلقة",
  changeNumber: "تغيير رقم الحلقة",
  clearStage: "بلا مرحلة",
  clearDue: "مسح موعد التسليم",
  dueOverdue: "متأخرة",
  dueSoon: "قريبة الموعد",
  filterPlaceholder: "تصفية الحلقات…",
  filterLabel: "تصفية الحلقات",
  allWriters: "كل الكُتّاب",
  allStages: "كل المراحل",
  needsAttention: "تحتاج متابعة",
  needsAttentionLabel:
    "عرض الحلقات ذات الملاحظات المفتوحة أو المواعيد المتأخرة أو الصفحات الزائدة عن الهدف",
  clearFilters: "مسح التصفيات",
  noFilterMatches: "لا توجد حلقات تطابق هذه التصفية.",
  filterCount: (shown: number, total: number): string =>
    `${arCount(shown)} من ${arCount(total)} حلقة`,
  cellLabel: (column: string, episode: string): string =>
    `${column} للحلقة ${iso(episode)}`,
  draftOpen: (name: string, open: number): string =>
    `${iso(name)} · ${arCount(open)} مفتوحة`,
  blank: "—",
  changedCount: (count: number): string => `▲${arCount(count)}`,
  changedSinceOpened: "تغيّرت منذ آخر فتح",
});

export const AR_BOARD: UiWordTables["board"] = Object.freeze({
  board: "اللوحة",
  title: (projectTitle: string): string => `${iso(projectTitle)} · اللوحة`,
  seasonLabel: "الموسم",
  seasonOption: (season: number): string => `الموسم ${arCount(season)}`,
  seasonOptionWithTitle: (season: number, title: string): string =>
    `الموسم ${arCount(season)} · ${iso(title)}`,
  empty: "ابدأ بإضافة خط درامي، ثم أضف بطاقة في كل حلقة يمر بها.",
  noEpisodesTitle: "لا توجد حلقات في هذا الموسم",
  noEpisodesDescription:
    "أضف حلقات إلى هذا الموسم في المكتبة لتظهر على اللوحة.",
  noFilterMatches: "لا توجد بطاقات تطابق هذه التصفية.",
  addStoryline: "إضافة خط درامي",
  addCard: "إضافة بطاقة",
  addCardInCell: (storylineTitle: string, episodeNumber: number): string =>
    `إضافة بطاقة — ${iso(storylineTitle)} · ${arCount(episodeNumber)}`,
  add: "إضافة",
  cancel: "إلغاء",
  enterToAdd: "Enter للإضافة · ⌘/Ctrl+Enter لإضافة أخرى",
  printBoard: "طباعة اللوحة",
  printedOn: (date: string): string => `طُبعت في ${date}`,
  printFilteredNote: "عرض مُصفّى",
  duplicateCard: "تكرار البطاقة",
  duplicatedCard: (text: string): string => `تم تكرار البطاقة: ${iso(text)}`,
  flagCard: "تمييز للغرفة",
  clearFlag: "إزالة التمييز",
  flaggedBadge: "مميزة للغرفة",
  flaggedOnly: "المميزة",
  flaggedOnlyLabel: "عرض البطاقات المميزة للغرفة",
  previewScene: "قراءة المشهد",
  sceneOmitted: "محذوف",
  sceneNoExcerpt: "لم تُكتب أي سطور بعد.",
  sceneCharactersLabel: "الشخصيات",
  noUnlinkedCards: "جميع البطاقات على هذه اللوحة مرتبطة بمشهد.",
  storylinePlaceholder: "خط درامي — مثلاً: مراجعة الرخصة",
  cardPlaceholder: "بطاقة — ما الذي يحدث في هذه الحلقة",
  storylinesHeading: "الخطوط الدرامية",
  filterPlaceholder: "تصفية البطاقات…",
  filterLabel: "تصفية بطاقات اللوحة",
  filterScenesPlaceholder: "تصفية المشاهد…",
  clearFilters: "مسح التصفيات",
  allStorylines: "كل الخطوط الدرامية",
  storylinesSelected: (count: number): string =>
    arPlural(count, AR_STORYLINES_NOM),
  showAllStorylines: "عرض كل الخطوط الدرامية",
  unlinkedOnly: "غير مرتبطة",
  unlinkedOnlyLabel: "عرض البطاقات غير المرتبطة بمشهد",
  densityLabel: "حجم البطاقة",
  densityComfortable: "قياسي",
  densityCompact: "أصغر",
  densityFit: "ملاءمة",
  episodesJumpLabel: "الحلقات",
  scrollLeft: "التمرير يميناً نحو الحلقات التالية",
  scrollRight: "التمرير يساراً نحو الحلقات السابقة",
  jumpToEpisode: (episodeNumber: number, title: string): string =>
    `الانتقال إلى ${arCount(episodeNumber)} · ${iso(title)}`,
  openEpisodeScript: (episodeNumber: number, title: string): string =>
    `فتح نص ${arCount(episodeNumber)} · ${iso(title)}`,
  openEpisodeOutline: (episodeNumber: number, title: string): string =>
    `فتح مخطط ${arCount(episodeNumber)} · ${iso(title)}`,
  openScript: "فتح النص",
  openOutline: "فتح المخطط",
  openRoomLog: "فتح سجل الغرفة",
  openScene: "فتح المشهد",
  episodeActions: (episodeNumber: number, title: string): string =>
    `خيارات ${arCount(episodeNumber)} · ${iso(title)}`,
  episodeLocked: "الصفحات مقفلة",
  pagesCount: (pages: number): string => `${arCount(pages)} ص.`,
  cardCount: (count: number): string =>
    count === 0 ? "بلا بطاقات" : arPlural(count, AR_CARDS_NOM),
  unlinkedCount: (count: number): string => `${arCount(count)} غير مرتبطة`,
  editCard: "تعديل البطاقة",
  linkToScene: "ربط بمشهد",
  changeScene: "تغيير المشهد",
  removeLink: "إزالة الرابط",
  loadingScenes: "جارٍ فتح المشاهد…",
  scenesUnavailable: "تعذّر فتح مشاهد هذه الحلقة.",
  sceneMissing: "أُزيل المشهد · أعد الربط",
  openLinkedScene: (episodeNumber: number): string =>
    `${arCount(episodeNumber)} · …`,
  moveToEpisode: "نقل إلى حلقة",
  moveToStoryline: "نقل إلى خط درامي",
  moveStorylineUp: "نقل الخط الدرامي للأعلى",
  moveStorylineDown: "نقل الخط الدرامي للأسفل",
  laneColour: "لون الخط الدرامي",
  laneColourAuto: "افتراضي",
  laneColourOption: (index: number): string => `اللون ${arCount(index)}`,
  collapseStoryline: (title: string): string => `إخفاء ${iso(title)}`,
  expandStoryline: (title: string): string => `إظهار ${iso(title)}`,
  collapseAll: "إخفاء كل البطاقات",
  expandAll: "إظهار كل البطاقات",
  remove: "إزالة",
  rename: "إعادة تسمية",
  linkedPlace: (episodeNumber: number, sceneNumber: string): string =>
    `${arCount(episodeNumber)} · مشهد ${iso(sceneNumber)}`,
  needsScript: (episodeNumber: number): string =>
    `يتطلب نصاً للحلقة ${arCount(episodeNumber)}`,
  moveCardUp: "نقل البطاقة للأعلى",
  moveCardDown: "نقل البطاقة للأسفل",
  dragInstructions:
    "لالتقاط بطاقة، اضغط Space. استخدم مفاتيح الأسهم لنقلها، وSpace لإفلاتها، وEsc لإعادتها إلى موضعها. واضغط Enter لفتح نصها.",
  cardLabel: (
    text: string,
    episodeNumber: number,
    storylineTitle: string,
  ): string =>
    `${iso(text)}، ${arCount(episodeNumber)}، ${iso(storylineTitle)}`,
  cellLabel: (storylineTitle: string, episodeNumber: number): string =>
    `${iso(storylineTitle)} · ${arCount(episodeNumber)}`,
  removedStoryline: (title: string, cardCount: number): string =>
    cardCount === 0
      ? `أُزيل الخط الدرامي ${iso(title)}.`
      : `أُزيل الخط الدرامي ${iso(title)} ومعه ${arPlural(cardCount, AR_CARDS_NOM)}.`,
  removedCard: (text: string): string => `أُزيلت البطاقة: ${iso(text)}`,
  movedCardClearedLink: (episodeNumber: number): string =>
    `نُقلت البطاقة إلى الحلقة ${arCount(episodeNumber)} وأُزيل ربطها بالمشهد.`,
  movedStoryline: (title: string, position: number, count: number): string =>
    `نُقل الخط الدرامي ${iso(title)} إلى الموضع ${arCount(position)} من ${arCount(count)}.`,
  movedToList: (
    label: string,
    position: number,
    count: number,
    listLabel: string,
  ): string =>
    `نُقل ${iso(label)} إلى الموضع ${arCount(position)} من ${arCount(count)} في ${iso(listLabel)}.`,
  filterCount: (shown: number, total: number): string =>
    `${arCount(shown)} من ${arCount(total)} بطاقة`,
  statusSummary: (
    storylines: number,
    episodes: number,
    cards: number,
    linked: number,
  ): string => {
    const s = arPlural(storylines, AR_STORYLINES_NOM);
    const e = arPlural(episodes, AR_EPISODES_NOM);
    const c = arPlural(cards, AR_CARDS_NOM);
    return cards > 0
      ? `${s} · ${e} · ${c} · ${arCount(linked)} مرتبطة`
      : `${s} · ${e} · ${c}`;
  },
});
