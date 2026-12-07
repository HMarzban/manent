// Native Persian (fa) UI catalogs: Series view and Series Board.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { faCount, faCounted, iso } from "./helpers.ts";

export const FA_SERIES: UiWordTables["series"] = Object.freeze({
  columns: Object.freeze({
    ep: "قسمت",
    title: "عنوان",
    writer: "نویسنده",
    stage: "مرحله",
    due: "موعد",
    pages: "صفحه‌ها",
    lastEdited: "آخرین ویرایش",
  }),
  stages: Object.freeze({
    outline: "طرح کلی",
    board: "تخته",
    writersFirst: "پیش‌نویس اول نویسنده",
    studio: "استودیو",
    network: "شبکه",
    table: "میزخوانی",
    white: "پیش‌نویس سفید",
    record: "ضبط صدا",
    animatic: "انیماتیک",
    conformed: "نسخهٔ منطبق",
  }),
  seasonHeading: (title: string | null, season: number): string =>
    title === null
      ? `فصل ${faCount(season)}`
      : `${iso(title)} · فصل ${faCount(season)}`,
  empty: "هنوز قسمتی وجود ندارد",
  emptySeasonTag: "خالی",
  newEpisode: "قسمت جدید",
  newSeason: "فصل جدید",
  projectSettings: "تنظیمات پروژه",
  untitledEpisode: "قسمت بی‌عنوان",
  seasonName: (season: number): string => `فصل ${faCount(season)}`,
  seasonShort: (season: number): string => `ف${faCount(season)}`,
  renameSeason: "تغییر نام فصل",
  seasonTitlePlaceholder: "عنوان فصل (اختیاری)",
  collapseSeason: (heading: string): string => `جمع کردن ${iso(heading)}`,
  expandSeason: (heading: string): string => `گشودن ${iso(heading)}`,
  jumpToSeason: (heading: string): string => `پرش به ${iso(heading)}`,
  episodeCount: (count: number): string => faCounted(count, "قسمت"),
  lockedCount: (count: number): string => `${faCount(count)} قفل‌شده`,
  openNotesCount: (count: number): string => faCounted(count, "یادداشت باز"),
  targetPagesLabel: (pages: number): string => `هدف ${faCount(pages)} ص.`,
  boardCardsCount: (count: number): string => faCounted(count, "کارت تخته"),
  pagesOfTarget: (pages: number, target: number): string =>
    `${faCount(pages)} از ${faCount(target)} صفحه`,
  pagesLocked: "صفحه‌ها قفل شده‌اند",
  openEpisode: (episode: string): string => `باز کردن ${iso(episode)}`,
  openScript: "باز کردن متن",
  openOutline: "باز کردن طرح کلی",
  openRoomLog: "باز کردن دفتر اتاق",
  openOnBoard: "باز کردن روی تخته",
  renameEpisode: "تغییر نام قسمت",
  changeNumber: "تغییر شمارهٔ قسمت",
  clearStage: "بدون مرحله",
  clearDue: "پاک کردن موعد تحویل",
  dueOverdue: "گذشته از موعد",
  dueSoon: "نزدیک به موعد",
  filterPlaceholder: "فیلتر قسمت‌ها…",
  filterLabel: "فیلتر قسمت‌ها",
  allWriters: "همهٔ نویسندگان",
  allStages: "همهٔ مراحل",
  needsAttention: "نیازمند پیگیری",
  needsAttentionLabel:
    "نمایش قسمت‌های دارای یادداشت باز، گذشته از موعد یا بیش از هدف صفحه",
  clearFilters: "پاک کردن فیلترها",
  noFilterMatches: "قسمتی با این فیلتر هم‌خوان نیست.",
  filterCount: (shown: number, total: number): string =>
    `${faCount(shown)} از ${faCount(total)} قسمت`,
  cellLabel: (column: string, episode: string): string =>
    `${column} برای ${iso(episode)}`,
  draftOpen: (name: string, open: number): string =>
    `${iso(name)} · ${faCount(open)} باز`,
  blank: "—",
  changedCount: (count: number): string => `▲${faCount(count)}`,
  changedSinceOpened: "تغییریافته از آخرین گشودن",
});

export const FA_BOARD: UiWordTables["board"] = Object.freeze({
  board: "تخته",
  title: (projectTitle: string): string => `${iso(projectTitle)} · تخته`,
  seasonLabel: "فصل",
  seasonOption: (season: number): string => `فصل ${faCount(season)}`,
  seasonOptionWithTitle: (season: number, title: string): string =>
    `فصل ${faCount(season)} · ${iso(title)}`,
  empty:
    "با افزودن یک خط داستانی آغاز کنید، سپس برای هر قسمتی که در آن حضور دارد کارتی بیفزایید.",
  noEpisodesTitle: "این فصل هنوز قسمتی ندارد",
  noEpisodesDescription:
    "در کتابخانه به این فصل قسمت بیفزایید تا روی تخته نمایش داده شوند.",
  noFilterMatches: "کارتی با این فیلتر هم‌خوان نیست.",
  addStoryline: "افزودن خط داستانی",
  addCard: "افزودن کارت",
  addCardInCell: (storylineTitle: string, episodeNumber: number): string =>
    `افزودن کارت — ${iso(storylineTitle)} · ${faCount(episodeNumber)}`,
  add: "افزودن",
  cancel: "انصراف",
  enterToAdd: "Enter برای افزودن · ⌘/Ctrl+Enter برای افزودن بعدی",
  printBoard: "چاپ تخته",
  printedOn: (date: string): string => `چاپ‌شده در ${date}`,
  printFilteredNote: "نمای فیلترشده",
  duplicateCard: "تکثیر کارت",
  duplicatedCard: (text: string): string => `کارت تکثیر شد: ${iso(text)}`,
  flagCard: "نشانه‌گذاری برای اتاق",
  clearFlag: "برداشتن نشانه",
  flaggedBadge: "نشانه‌گذاری‌شده برای اتاق",
  flaggedOnly: "نشانه‌گذاری‌شده",
  flaggedOnlyLabel: "نمایش کارت‌های نشانه‌گذاری‌شده برای اتاق",
  previewScene: "خواندن صحنه",
  sceneOmitted: "حذف‌شده",
  sceneNoExcerpt: "هنوز سطری نوشته نشده است.",
  sceneCharactersLabel: "شخصیت‌ها",
  noUnlinkedCards: "همهٔ کارت‌های این تخته به صحنه‌ای پیوند دارند.",
  storylinePlaceholder: "خط داستانی — برای نمونه: بررسی مجوز",
  cardPlaceholder: "کارت — در این قسمت چه رخ می‌دهد",
  storylinesHeading: "خطوط داستانی",
  filterPlaceholder: "فیلتر کارت‌ها…",
  filterLabel: "فیلتر کارت‌های تخته",
  filterScenesPlaceholder: "فیلتر صحنه‌ها…",
  clearFilters: "پاک کردن فیلترها",
  allStorylines: "همهٔ خطوط داستانی",
  storylinesSelected: (count: number): string => faCounted(count, "خط داستانی"),
  showAllStorylines: "نمایش همهٔ خطوط داستانی",
  unlinkedOnly: "بدون پیوند",
  unlinkedOnlyLabel: "نمایش کارت‌های بدون پیوند به صحنه",
  densityLabel: "اندازهٔ کارت",
  densityComfortable: "استاندارد",
  densityCompact: "فشرده",
  densityFit: "تطبیق",
  episodesJumpLabel: "قسمت‌ها",
  scrollLeft: "پیمایش به راست به سمت قسمت‌های بعدی",
  scrollRight: "پیمایش به چپ به سمت قسمت‌های قبلی",
  jumpToEpisode: (episodeNumber: number, title: string): string =>
    `پرش به ${faCount(episodeNumber)} · ${iso(title)}`,
  openEpisodeScript: (episodeNumber: number, title: string): string =>
    `باز کردن متن ${faCount(episodeNumber)} · ${iso(title)}`,
  openEpisodeOutline: (episodeNumber: number, title: string): string =>
    `باز کردن طرح کلی ${faCount(episodeNumber)} · ${iso(title)}`,
  openScript: "باز کردن متن",
  openOutline: "باز کردن طرح کلی",
  openRoomLog: "باز کردن دفتر اتاق",
  openScene: "باز کردن صحنه",
  episodeActions: (episodeNumber: number, title: string): string =>
    `گزینه‌های ${faCount(episodeNumber)} · ${iso(title)}`,
  episodeLocked: "صفحه‌ها قفل شده‌اند",
  pagesCount: (pages: number): string => `${faCount(pages)} ص.`,
  cardCount: (count: number): string =>
    count === 0 ? "بدون کارت" : faCounted(count, "کارت"),
  unlinkedCount: (count: number): string => `${faCount(count)} بدون پیوند`,
  editCard: "ویرایش کارت",
  linkToScene: "پیوند به صحنه",
  changeScene: "تغییر صحنه",
  removeLink: "حذف پیوند",
  loadingScenes: "در حال باز کردن صحنه‌ها…",
  scenesUnavailable: "باز کردن صحنه‌های این قسمت ممکن نشد.",
  sceneMissing: "صحنه حذف شده · پیوند دوباره",
  openLinkedScene: (episodeNumber: number): string =>
    `${faCount(episodeNumber)} · …`,
  moveToEpisode: "انتقال به قسمت",
  moveToStoryline: "انتقال به خط داستانی",
  moveStorylineUp: "انتقال خط داستانی به بالا",
  moveStorylineDown: "انتقال خط داستانی به پایین",
  laneColour: "رنگ خط داستانی",
  laneColourAuto: "پیش‌فرض",
  laneColourOption: (index: number): string => `رنگ ${faCount(index)}`,
  collapseStoryline: (title: string): string => `پنهان کردن ${iso(title)}`,
  expandStoryline: (title: string): string => `نمایش ${iso(title)}`,
  collapseAll: "پنهان کردن همهٔ کارت‌ها",
  expandAll: "نمایش همهٔ کارت‌ها",
  remove: "حذف",
  rename: "تغییر نام",
  linkedPlace: (episodeNumber: number, sceneNumber: string): string =>
    `${faCount(episodeNumber)} · صحنهٔ ${iso(sceneNumber)}`,
  needsScript: (episodeNumber: number): string =>
    `نیازمند متن برای قسمت ${faCount(episodeNumber)}`,
  moveCardUp: "انتقال کارت به بالا",
  moveCardDown: "انتقال کارت به پایین",
  dragInstructions:
    "برای برداشتن کارت Space بزنید. با کلیدهای جهت‌دار جابه‌جا کنید، با Space رها کنید و با Esc به جای اول برگردانید. برای باز کردن متن آن Enter بزنید.",
  cardLabel: (
    text: string,
    episodeNumber: number,
    storylineTitle: string,
  ): string =>
    `${iso(text)}، ${faCount(episodeNumber)}، ${iso(storylineTitle)}`,
  cellLabel: (storylineTitle: string, episodeNumber: number): string =>
    `${iso(storylineTitle)} · ${faCount(episodeNumber)}`,
  removedStoryline: (title: string, cardCount: number): string =>
    cardCount === 0
      ? `خط داستانی ${iso(title)} حذف شد.`
      : `خط داستانی ${iso(title)} همراه با ${faCounted(cardCount, "کارت")} حذف شد.`,
  removedCard: (text: string): string => `کارت حذف شد: ${iso(text)}`,
  movedCardClearedLink: (episodeNumber: number): string =>
    `کارت به قسمت ${faCount(episodeNumber)} منتقل شد و پیوندش به صحنه برداشته شد.`,
  movedStoryline: (title: string, position: number, count: number): string =>
    `خط داستانی ${iso(title)} به جایگاه ${faCount(position)} از ${faCount(count)} منتقل شد.`,
  movedToList: (
    label: string,
    position: number,
    count: number,
    listLabel: string,
  ): string =>
    `${iso(label)} به جایگاه ${faCount(position)} از ${faCount(count)} در ${iso(listLabel)} منتقل شد.`,
  filterCount: (shown: number, total: number): string =>
    `${faCount(shown)} از ${faCount(total)} کارت`,
  statusSummary: (
    storylines: number,
    episodes: number,
    cards: number,
    linked: number,
  ): string => {
    const s = faCounted(storylines, "خط داستانی");
    const e = faCounted(episodes, "قسمت");
    const c = faCounted(cards, "کارت");
    return cards > 0
      ? `${s} · ${e} · ${c} · ${faCount(linked)} پیوندخورده`
      : `${s} · ${e} · ${c}`;
  },
});
