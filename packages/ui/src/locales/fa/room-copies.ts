// Native Persian (fa) UI catalogs: writers' room, room log, Present screen and copies/start-from.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { faCount, faCounted, faJoin, iso, q } from "./helpers.ts";

type StartFromTarget = "film" | "episode" | "stage_play";

const TARGET_NOUN: Readonly<Record<StartFromTarget, string>> = Object.freeze({
  film: "فیلم",
  episode: "قسمت",
  stage_play: "نمایش‌نامه",
});

const TARGET_INDEF: Readonly<Record<StartFromTarget, string>> = Object.freeze({
  film: "یک فیلم",
  episode: "یک قسمت",
  stage_play: "یک نمایش‌نامه",
});

export const FA_ROOM: UiWordTables["room"] = Object.freeze({
  stoppedFollowing: (name: string): string =>
    `همراهی با ${iso(name)} متوقف شد.`,
  followedLeft: (name: string): string =>
    `همراهی با ${iso(name)} متوقف شد؛ او دیگر در این متن نیست.`,
  takeKeysAction: "برعهده گرفتن کنترل",
  takeKeysLost: (name: string): string =>
    `کنترل به دست نیامد؛ ${iso(name)} پیش‌تر آن را برعهده گرفت.`,
  driverTookKeys: (name: string): string =>
    `${iso(name)} کنترل را برعهده گرفت. پنجرهٔ اتاق اکنون همراه ${iso(name)} است.`,
  driverStoppedPresenting: (name: string): string =>
    `${iso(name)} ارائه را متوقف کرد.`,
  pitchAction: "پیشنهاد سطر",
  pitchFieldLabel: "پیشنهاد سطر جایگزین",
  pitchFieldPlaceholder:
    "صورت دیگری برای این سطر بنویسید. برای ثبت Enter بزنید.",
  pitchNeedsSpeech: (name: string): string =>
    `نیازمند قرار گرفتن مکان‌نمای ${iso(name)} درون یک دیالوگ`,
  noDriverHint:
    "در متن گزینهٔ «برعهده گرفتن کنترل» را انتخاب کنید تا این پنجره مکان‌نمای شما را دنبال کند.",
});

export const FA_ROOM_LOG_TAG: UiWordTables["roomLogTag"] = Object.freeze({
  landed: "پذیرفته‌شده",
  showrunner: "سرپرست نویسندگان",
  joke: "شوخی",
  future: "برای بعد",
});

export const FA_ROOM_LOG: UiWordTables["roomLog"] = Object.freeze({
  entry: "دفتر اتاق",
  title: (episodeTitle: string): string => `${iso(episodeTitle)} · دفتر اتاق`,
  empty:
    "آنچه در اتاق گفته می‌شود بنویسید. ابتدای سطر را با ‎/landed، ‎/showrunner، ‎/joke یا ‎/future برچسب بزنید.",
  tagsGroup: "برچسب‌ها",
  tagButton: (tag: keyof typeof FA_ROOM_LOG_TAG): string =>
    `برچسب: ${FA_ROOM_LOG_TAG[tag]}`,
  tags: FA_ROOM_LOG_TAG,
  linkCommand: "پیوند به گام یا صحنه",
  unlinkCommand: "حذف پیوند",
  sceneMarker: (sceneNumber: string): string => `صحنهٔ ${iso(sceneNumber)}`,
  linkedScene: (sceneNumber: string): string =>
    `پیوندخورده به صحنهٔ ${iso(sceneNumber)}`,
  linkedBeat: (beatText: string): string => `پیوندخورده به گام ${q(beatText)}`,
  tagged: (tags: readonly string[]): string => `برچسب‌خورده: ${faJoin(tags)}`,
  needsLine: "نیازمند قرار گرفتن مکان‌نما روی یک سطر",
});

export const FA_PRESENT: UiWordTables["present"] = Object.freeze({
  roomWindowTitle: (title: string): string => `پنجرهٔ اتاق — ${iso(title)}`,
  backToScript: "بازگشت به متن",
  backToBook: "بازگشت به کتاب",
  outline: "طرح کلی",
  minimapLabel: "طرح کلی متن",
  toggleOutline: "نمایش طرح کلی متن",
  pinOutline: "باز نگه داشتن طرح کلی",
  filterScenes: "فیلتر صحنه‌ها",
  filterPlaceholder: "پرش به صحنه…",
  noMatchingScenes: "صحنهٔ هم‌خوانی یافت نشد",
  sceneCount: (n: number): string => faCounted(n, "صحنه"),
  following: (name: string): string => `همراه ${iso(name)}`,
  roomView: "پنجرهٔ اتاق",
  jumpTo: (label: string): string => `پرش به ${iso(label)}`,
  progressPercent: (pct: number): string => `${faCount(pct)}٪`,
  sceneProgress: (current: number, total: number): string =>
    `صحنهٔ ${faCount(current)} از ${faCount(total)}`,
  chapterProgress: (current: number, total: number): string =>
    `فصل ${faCount(current)} از ${faCount(total)}`,
  previousScene: "صحنهٔ قبلی",
  nextScene: "صحنهٔ بعدی",
  previousChapter: "فصل قبلی",
  nextChapter: "فصل بعدی",
});

export const FA_COPIES: UiWordTables["copies"] = Object.freeze({
  copyTitle: (title: string): string => `${iso(title)} — رونوشت`,
  notSaved: (title: string): string =>
    `افزودن ${q(title)} به کتابخانه انجام نشد. دوباره تلاش کنید.`,
  tryOnCopy: "ابتدا روی یک رونوشت بیازمایید",
  copying: "در حال تهیهٔ رونوشت…",
  copyLocked: (title: string): string =>
    `رونوشتی با نام ${q(title)} ساخته شد و شماره‌های صفحه‌اش قفل شدند. نسخهٔ اصلی دست‌نخورده ماند.`,
  openBeside: "باز کردن در کنار متن",
  copyLockRefused: (title: string): string =>
    `قفل کردن شماره‌های صفحهٔ این رونوشت انجام نشد. رونوشت همچنان با نام ${q(title)} ذخیره شده است.`,
  startFromTitle: (title: string, target: StartFromTarget): string =>
    `${iso(title)} — ${TARGET_NOUN[target]}`,
  startedFromBook: (
    target: StartFromTarget,
    sourceTitle: string,
    chapters: number,
  ): string =>
    `${TARGET_INDEF[target]} از ${q(sourceTitle)} آغاز شد: ${faCounted(chapters, "سرصحنه")}، یک سرصحنه برای هر فصل. کتاب اصلی دست‌نخورده ماند.`,
  startedFromScript: (target: StartFromTarget, sourceTitle: string): string =>
    `${TARGET_INDEF[target]} از ${q(sourceTitle)} آغاز شد. نسخهٔ اصلی دست‌نخورده ماند.`,
  startFromRefused: (target: StartFromTarget, sourceTitle: string): string =>
    `آغاز ${TARGET_NOUN[target]} از ${q(sourceTitle)} انجام نشد. دوباره تلاش کنید.`,
  sourceReadOnly: "اینجا فقط خواندنی است — برای ویرایش باز کنید",
});
