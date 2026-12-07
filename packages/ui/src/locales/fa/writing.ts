// Native Persian (fa) UI catalogs: Writing switch, Hand in, Rename character, Read aloud, goals, sprints, Numbers and reports.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { faCount, faCounted, faJoin, iso, q } from "./helpers.ts";

const sprintWords = (n: number): string =>
  n === 0 ? "بدون واژه" : faCounted(n, "واژه");

const goalCount = (
  done: number,
  target: number,
  kind: "pages" | "words",
): string => {
  const unit = kind === "pages" ? "صفحه" : "واژه";
  return `${faCount(done)} از ${faCount(target)} ${unit}`;
};

export const FA_WRITING: UiWordTables["writing"] = Object.freeze({
  positions: Object.freeze({
    everyone: "برای همه",
    suggestions: "به‌صورت پیشنهاد",
    private: "خصوصی",
  }),
  positionLines: Object.freeze({
    everyone: "همه آنچه می‌نویسید را هم‌زمان می‌بینند.",
    suggestions:
      "همه آنچه می‌نویسید را به‌صورت پیشنهاد قابل پذیرش یا رد می‌بینند.",
    private: "تا زمانی که تحویل ندهید، تنها شما آن را می‌بینید.",
  }),
  switchLabel: (position: string): string => `نگارش: ${position}`,
  needsSynced: "نیازمند همگام‌سازی این متن",
  needsConnection: "نیازمند اتصال شبکه",
  lockedBack:
    "شماره‌های صفحه قفل شدند و نگارش دوباره به حالت «برای همه» برگشت. پیشنهادهای باز همچنان در «برای بازبینی» می‌مانند.",
  leftPrivately: (n: number): string =>
    `اکنون برای همه می‌نویسید. ویرایش‌های خصوصی شما در ${faCounted(n, "صحنه")} محفوظ مانده است؛ برای بازگشت به آن‌ها «خصوصی» را انتخاب کنید.`,
  handInHeading: "تغییرات آمادهٔ تحویل",
  handInLoading: "در حال بررسی تغییرات آمادهٔ تحویل…",
  tryAgain: "تلاش دوباره",
  handInLine: (n: number): string =>
    `از آغاز نگارش خصوصی، ${faCounted(n, "صحنه")} تغییر کرده است.`,
  handInRow: (scene: string, n: number): string =>
    `صحنهٔ ${iso(scene)} · ${faCounted(n, "تغییر")}`,
  handIn: "تحویل",
  keepWriting: "ادامهٔ نگارش",
  nothingToHandIn: "هنوز چیزی برای تحویل وجود ندارد.",
  handInUnavailable:
    "مقایسهٔ نسخهٔ خصوصی شما اکنون ممکن نشد. به نوشتن ادامه دهید یا کمی بعد دوباره تلاش کنید.",
  needsChange: "نیازمند دست‌کم یک تغییر",
  handInTitle: (n: number): string => `تحویل ${faCounted(n, "صحنه")}؟`,
  handInBody: (n: number, title: string): string =>
    `ویرایش‌های شما در ${faCounted(n, "صحنه")} در برابر همه به ${q(title)} می‌پیوندد. متن کنونی با نام «پیش از تحویل» ذخیره می‌شود و هر بخشی که دیگری نیز تغییر داده باشد در «برای بازبینی» قرار می‌گیرد.`,
  handInAction: (n: number): string => `تحویل ${faCounted(n, "صحنه")}`,
  handingIn: (n: number): string => `در حال تحویل ${faCounted(n, "صحنه")}…`,
  handInRefusals: Object.freeze({
    failed: "تحویل ویرایش‌های شما انجام نشد. دوباره تلاش کنید.",
    already_handed_in:
      "تحویل انجام نشد: این ویرایش‌ها پیش‌تر تحویل داده شده‌اند.",
    no_private_copy: "تحویل انجام نشد: چیزی در انتظار تحویل نیست.",
  }),
  handedIn: (n: number, overlaps: number): string =>
    overlaps === 0
      ? `${faCounted(n, "صحنه")} تحویل داده شد. متن پیشین با نام «پیش از تحویل» ذخیره شد.`
      : `${faCounted(n, "صحنه")} تحویل داده شد. ${faCounted(overlaps, "بخش")} در «برای بازبینی» قرار گرفت و متن پیشین با نام «پیش از تحویل» ذخیره شد.`,
  restoreBeforeHandIn: "بازگردانی «پیش از تحویل»",
  beforeHandIn: "پیش از تحویل",
  review: "بازبینی",
  handedInBy: (name: string, n: number): string =>
    `${iso(name)} ${faCounted(n, "صحنه")} را تحویل داد.`,
  seeWhatChanged: "مشاهدهٔ تغییرات",
  rowLine: (n: number): string =>
    n === 0
      ? "نگارش خصوصی"
      : `نگارش خصوصی · ${faCounted(n, "صحنه")} تغییریافته`,
  notOnDeviceBody: "این متن روی این دستگاه ذخیره نشده است.",
  choosePerson: "انتخاب شخص",
  backToLibrary: "بازگشت به کتابخانه",
  reviewRounds: "دورهای بازبینی",
});

export const FA_WRITING_TOOLS: UiWordTables["writingTools"] = Object.freeze({
  renameCharacter: "تغییر نام شخصیت",
  renameWhich: "کدام شخصیت را تغییر نام می‌دهید؟",
  renameNewName: (name: string): string => `نام تازه به‌جای ${iso(name)}`,
  renamed: (from: string, to: string, count: number): string =>
    `نام ${iso(from)} در ${faCounted(count, "جایگاه")} به ${iso(to)} تغییر کرد.`,
  needsCharacter: "نیازمند وجود شخصیتی در متن",
  undo: "واگرد",
  readAloud: "روخوانی",
  readAloudNoVoice: "نیازمند صدای نصب‌شده روی این دستگاه",
  goal: "هدف نگارش",
  goalScope: "فقط برای شما، روی این متن",
  goalEmpty:
    "هنوز هدفی تعیین نشده است. تعداد صفحه یا واژهٔ روزانه را مشخص کنید تا نوار وضعیت پیشرفت شما را دنبال کند.",
  goalEachDay: "در روز",
  goalPages: "صفحه",
  goalWords: "واژه",
  goalRemove: "حذف هدف",
  goalReached: "هدف به دست آمد",
  goalReadout: goalCount,
  goalTooltip: (
    done: number,
    target: number,
    kind: "pages" | "words",
  ): string => `هدف امروز: ${goalCount(done, target, kind)}`,
  sprintStart: "آغاز نشست نگارش",
  sprintRemaining: (time: string): string => `نشست نگارش · ${time}`,
  sprintEnd: "پایان",
  sprintPrompt: "نشست نگارش چند دقیقه باشد؟",
  sprintChoice: (minutes: number): string => faCounted(minutes, "دقیقه"),
  sprintOver: (words: number, duration: string): string =>
    `نشست نگارش به پایان رسید: ${sprintWords(words)} در ${duration}.`,
  sprintEnded: (words: number, elapsed: string): string =>
    `نشست نگارش پایان یافت: ${sprintWords(words)} در ${elapsed}.`,
  sprintAlreadyOn: "در حین برگزاری نشست نگارش در دسترس نیست",
  sprintStartDisabled:
    "آغاز نشست نگارش هنگام اجرای یک نشست فعال در دسترس نیست.",
  numbers: "آمار",
  reports: "گزارش‌ها…",
  numbersPages: "صفحه‌ها",
  numbersScenes: "صحنه‌ها",
  numbersChapters: "فصل‌ها",
  numbersWords: "واژه‌ها",
  numbersEstimatedRuntime: "مدت زمان برآوردی",
  numbersRuntimeNote: "برآورد تقریبی: یک دقیقه برای هر صفحه.",
  numbersReadingTimeNote: (duration: string): string =>
    `زمان خواندن برآوردی: ${duration} (بر پایهٔ ۲۵۰ واژه در دقیقه).`,
  numbersEighths: "یک‌هشتم‌ها",
  numbersChapterTargets: "هدف فصل‌ها",
  numbersChaptersOnTarget: (done: number, total: number): string =>
    `${faCount(done)} از ${faCount(total)} در حد هدف`,
  numbersChapterProgress: (words: number, target: number): string =>
    `${faCount(words)} / ${faCount(target)}`,
  numbersScene: (number: string): string => `صحنهٔ ${iso(number)}`,
  numbersDialogueByCharacter: "دیالوگ بر پایهٔ شخصیت",
  numbersCharacterSummary: (speeches: number, words: number): string =>
    `${faCounted(speeches, "نوبت گفتار")} · ${faCounted(words, "واژه")}`,
  numbersNoDialogue: "هنوز دیالوگی وجود ندارد",
  numbersShowAll: (count: number): string => `نمایش همه (${faCount(count)})`,
  numbersShowFewer: "نمایش کمتر",
  characterReportCsv: "گزارش شخصیت‌ها (CSV)",
  characterReportPdf: "گزارش شخصیت‌ها (PDF)",
  sceneReportCsv: "گزارش صحنه‌ها (CSV)",
  sceneReportPdf: "گزارش صحنه‌ها (PDF)",
  locationReportCsv: "گزارش لوکیشن‌ها (CSV)",
  locationReportPdf: "گزارش لوکیشن‌ها (PDF)",
  reportColName: "نام",
  reportColSpeeches: "نوبت‌های گفتار",
  reportColDialogueWords: "واژه‌های دیالوگ",
  reportColScenes: "صحنه‌ها",
  reportColFirstPage: "نخستین صفحه",
  reportColNumber: "شماره",
  reportColHeading: "سرصحنه",
  reportColPage: "صفحه",
  reportColLength: "طول",
  reportColCharacters: "شخصیت‌ها",
  reportColLocation: "لوکیشن",
  reportColInteriorOrExterior: "داخلی یا خارجی",
  reportColPages: "صفحه‌ها",
  reportHeadingCharacters: (title: string): string => `شخصیت‌ها در ${q(title)}`,
  reportHeadingScenes: (title: string): string => `صحنه‌ها در ${q(title)}`,
  reportHeadingLocations: (title: string): string => `لوکیشن‌ها در ${q(title)}`,
  nearDuplicateLocations: (spellings: readonly string[]): string =>
    `به نظر می‌رسد ${faJoin(spellings.map(iso))} یک لوکیشن واحد باشند`,
  merge: "ادغام",
  mergedLocations: (
    froms: readonly string[],
    to: string,
    count: number,
  ): string =>
    `${faJoin(froms.map(iso))} در ${faCounted(count, "سرصحنه")} با ${iso(to)} ادغام شد.`,
  pickupLinesCsv: "سطرهای ضبط مجدد (CSV)",
  pickupLinesNeedsRecord:
    "سطرهای ضبط مجدد (CSV) — نیازمند پیش‌نویسی با نام «ضبط صدا» (Record)",
  pickupColCharacter: "شخصیت",
  pickupColLine: "سطر",
  pickupColPage: "صفحه",
  pickupLinesNoneChanged: (draftName: string): string =>
    `از پیش‌نویس ${q(draftName)} تاکنون دیالوگی تغییر نکرده است`,
});
