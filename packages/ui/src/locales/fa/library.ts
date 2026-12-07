// Native Persian (fa) UI catalogs: library, library files/folders/trash, project cards, search and archive.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { faBreadcrumbs, faCount, faCounted, iso, q } from "./helpers.ts";

export const FA_NEW_PROJECT_CARDS: UiWordTables["newProjectCards"] = [
  { kind: "film", label: "فیلم", description: "یک فیلم‌نامه و طرح کلی آن" },
  { kind: "series", label: "سریال", description: "فصل‌ها و قسمت‌ها" },
  { kind: "show", label: "برنامه", description: "جدول پخش برای هر روز اجرا" },
  { kind: "news", label: "اخبار", description: "جدول پخش برای هر بخش خبری" },
  {
    kind: "podcast",
    label: "پادکست",
    description: "قسمت‌ها همراه با زمان اجرا",
  },
  { kind: "book", label: "کتاب", description: "یک دست‌نویس با فصل‌ها" },
  { kind: "game", label: "بازی", description: "متن بازی و Ink" },
  {
    kind: "stage_play",
    label: "نمایش‌نامه",
    description: "متنی برای صحنه و طرح کلی آن",
  },
];

const UNTITLED_PROJECT: Readonly<Record<string, string>> = Object.freeze({
  film: "فیلم بی‌عنوان",
  series: "سریال بی‌عنوان",
  show: "برنامهٔ بی‌عنوان",
  news: "پروژهٔ خبری بی‌عنوان",
  podcast: "پادکست بی‌عنوان",
  book: "کتاب بی‌عنوان",
  game: "بازی بی‌عنوان",
  stage_play: "نمایش‌نامهٔ بی‌عنوان",
});

const seeding = (done: number, total: number): string =>
  `در حال آماده‌سازی، ${faCount(done)} از ${faCount(total)} پروژه`;

export const FA_LIBRARY: UiWordTables["library"] = Object.freeze({
  title: "کتابخانه",
  continueHeading: "ادامه",
  favouritesHeading: "برگزیده‌ها",
  privateHeading: "خصوصی",
  trashHeading: "زباله‌دان",
  favouritesEmpty:
    "متن‌هایی که برگزیده می‌کنید اینجا دیده می‌شوند و فقط خودتان آن‌ها را می‌بینید. بخش «ادامه» آخرین متن‌هایی را که باز کرده‌اید نشان می‌دهد.",
  privateEmpty:
    "متن‌هایی که در پوشهٔ خصوصی خود نگه می‌دارید اینجا هستند و فقط خودتان آن‌ها را می‌بینید. متن‌های فضای کار زیر «پروژه‌ها» قرار دارند.",
  trashEmpty:
    "متن‌های منتقل‌شده به زباله‌دان به مدت ۳۰ روز اینجا می‌مانند و در این مدت قابل بازگردانی هستند.",
  search: "جست‌وجو در این فضای کار",
  searchPlaceholder: "جست‌وجو در این فضای کار…",
  clearSearch: "پاک کردن جست‌وجو",
  searchHeading: (query: string): string => `نتایج برای ${q(query)}`,
  searchNone: (query: string): string =>
    `هیچ پروژه‌ای در این فضای کار ${q(query)} را در نام خود ندارد. املا را بررسی کنید یا جست‌وجو را پاک کنید تا همهٔ پروژه‌ها دیده شوند.`,
  projectsHeading: "پروژه‌ها",
  projectsRegion: "پروژه‌ها",
  kindColumn: "نوع",
  lastEditedColumn: "آخرین ویرایش",
  statusColumn: "وضعیت",
  empty: "هنوز متنی وجود ندارد",
  problem:
    "بارگذاری فهرست انجام نشد. موارد ذخیره‌شده روی این دستگاه نمایش داده می‌شود.",
  notOnDevice: "روی این دستگاه نیست",
  changedSinceOpened: "از آخرین بار که باز کردید تغییر کرده",
  onDevice: (n: number, m: number): string =>
    `${faCount(n)} از ${faCount(m)} پروژه روی این دستگاه است`,
  seeding,
  gettingReady: (workspace: string, done: number, total: number): string =>
    `${iso(workspace)} ${seeding(done, total)}.`,
  workspaceLine: (count: number, lastTitle: string | null): string => {
    const projects = faCounted(count, "پروژه");
    return lastTitle === null ? projects : `${projects} · ${iso(lastTitle)}`;
  },
  yourDesk: "میز شما",
  newScript: "متن جدید",
  newProject: "پروژهٔ جدید",
  addPart: "افزودن بخش",
  bookPart: (n: number): string => `بخش ${faCount(n)}`,
  untitledScript: "متن بی‌عنوان",
  untitledProject: (kind, n = 1): string => {
    const base = UNTITLED_PROJECT[kind] ?? "پروژهٔ بی‌عنوان";
    return n === 1 ? base : `${base} ${faCount(n)}`;
  },
  edited: (name: string, when: string): string => `${iso(name)}، ${when}`,
  synced: "همگام",
  onServer: "روی سرور",
  waiting: (n: number): string => `${faCount(n)} در انتظار`,
  neverSynced: (desktop: boolean): string =>
    desktop ? "فقط روی این دستگاه" : "فقط در این مرورگر",
  signIn: "ورود برای همگام‌سازی",
  navigation: "منوی کتابخانه",
  closeNavigation: "بستن منوی کتابخانه",
  otherWorkspaces: "فضاهای کار دیگر",
  localeStudioBanner: (studio: string): string =>
    `${iso(studio)} به این زبان آماده است.`,
  openStudio: (studio: string): string => `باز کردن ${iso(studio)}`,
  dismissNotice: "بستن",
  preparingStudio: (studio: string): string =>
    `در حال آماده‌سازی ${iso(studio)}…`,
});

export const FA_LIBRARY_FILES: UiWordTables["libraryFiles"] = Object.freeze({
  continueHeading: "ادامه",
  continueHint: "آخرین متن‌هایی که باز کرده‌اید",
  continueNote: "آخرین موارد بازشده",
  favouritesHeading: "برگزیده‌ها",
  favouritesHint:
    "پروژه‌ها و متن‌هایی که برگزیده می‌کنید — فقط خودتان آن‌ها را می‌بینید",
  favouritesNote:
    "پروژه‌ها و متن‌هایی که برگزیده می‌کنید — فقط خودتان آن‌ها را می‌بینید.",
  privateHeading: "خصوصی",
  privateHint:
    "متن‌ها و پروژه‌های خصوصی — تا زمانی که به اشتراک نگذارید فقط خودتان آن‌ها را می‌بینید",
  projectsHeading: "پروژه‌ها",
  trashHeading: "زباله‌دان",
  trashHint: "متن‌های منتقل‌شده به زباله‌دان — نگهداری به مدت ۳۰ روز",
  trashNote:
    "متن‌های منتقل‌شده به زباله‌دان به مدت ۳۰ روز باقی می‌مانند و تا پیش از آن قابل بازگردانی هستند.",
  folderSummary: (folders: number, projects: number): string => {
    if (folders === 0 && projects === 0) return "خالی";
    if (folders === 0) return faCounted(projects, "پروژه");
    if (projects === 0) return faCounted(folders, "پوشه");
    return `${faCounted(folders, "پوشه")} · ${faCounted(projects, "پروژه")}`;
  },
  folderPath: faBreadcrumbs,
  newFolder: "پوشهٔ جدید",
  untitledFolder: "پوشهٔ بی‌عنوان",
  renameFolder: "تغییر نام",
  moveToFolder: "انتقال به پوشه",
  noFolder: "بدون پوشه",
  movedToFolder: (title: string, folder: string): string =>
    `${q(title)} به ${iso(folder)} منتقل شد.`,
  movedOutOfFolder: (title: string, folder: string): string =>
    `${q(title)} از ${iso(folder)} خارج شد.`,
  undo: "واگرد",
  renameEmpty: (name: string): string =>
    `تغییر نام ${q(name)} انجام نشد: پوشه به یک نام نیاز دارد.`,
  renameTooLong: (name: string): string =>
    `تغییر نام ${q(name)} انجام نشد: نام پوشه حداکثر ۲۰۰ نویسه می‌پذیرد.`,
  makeFolderRefused: "ساخت پوشه انجام نشد. دوباره امتحان کنید.",
  moveRefused: (title: string): string =>
    `انتقال ${q(title)} انجام نشد. دوباره امتحان کنید.`,
  folderEmptyTitle: "این پوشه خالی است",
  folderEmpty:
    "پروژه‌ای را اینجا بکشید، یا از منوی ردیف آن گزینهٔ «انتقال به پوشه» را انتخاب کنید.",
  dropToRemoveFromFolder: "برای خروج از پوشه اینجا رها کنید",
  moveOutOfFolderLabel: "پروژه‌ها",
  favourite: "افزودن به برگزیده‌ها",
  removeFromFavourites: "حذف از برگزیده‌ها",
  favouritesProjects: "پروژه‌ها",
  favouritesScripts: "متن‌ها",
  favouritesEmpty:
    "منوی ردیف یک پروژه یا متن را باز کنید و «برگزیده» را بزنید تا اینجا نگه داشته شود.",
  privateNote:
    "تا زمانی که به اشتراک نگذارید، فقط خودتان آنچه را اینجا شروع می‌کنید می‌بینید.",
  privateEmpty:
    "هنوز چیزی اینجا نیست. «متن جدید» یا «پروژهٔ جدید» را انتخاب کنید تا کاری ویژهٔ خودتان آغاز کنید.",
  moveToTrash: "انتقال به زباله‌دان",
  moveToTrashOfflineReason: "نیازمند اتصال به شبکه است",
  moveToTrashNeverSyncedReason: "نیازمند همگام‌سازی این متن پیش از آن است",
  moveToTrashTitle: (title: string): string =>
    `انتقال ${q(title)} به زباله‌دان؟`,
  moveToTrashBody: (people: string): string =>
    `${iso(people)} تا زمانی که در زباله‌دان است نمی‌توانند آن را باز کنند. این سند به مدت ۳۰ روز آنجا می‌ماند و تا پیش از آن قابل بازگردانی است.`,
  moveToTrashConfirm: (title: string): string =>
    `انتقال ${q(title)} به زباله‌دان`,
  movedToTrash: (title: string): string => `${q(title)} به زباله‌دان منتقل شد.`,
  restore: "بازگردانی",
  restoredFromTrash: (title: string): string =>
    `${q(title)} از زباله‌دان بازگردانی شد.`,
  movedBy: (name: string, when: string): string =>
    `منتقل‌شده توسط ${iso(name)}، ${when}`,
  daysLeft: (days: number, underOneDay: boolean): string =>
    underOneDay ? "کمتر از ۱ روز مانده" : `${faCounted(days, "روز")} مانده`,
  trashEmpty:
    "زباله‌دان خالی است. هر متنی که به اینجا منتقل شود به مدت ۳۰ روز نگهداری می‌شود.",
  trashOffline: "زباله‌دان نیازمند اتصال به شبکه است.",
  trashProblem: "بارگذاری زباله‌دان انجام نشد.",
  tryAgain: "دوباره امتحان کنید",
  restoreRefused: (title: string): string =>
    `بازگردانی ${q(title)} انجام نشد. دوباره امتحان کنید.`,
  moveToTrashRefused: (title: string): string =>
    `انتقال ${q(title)} به زباله‌دان انجام نشد. دوباره امتحان کنید.`,
  trashedByOther: (name: string, title: string): string =>
    `${iso(name)} سند ${q(title)} را به زباله‌دان منتقل کرد. تغییرهای شما محفوظ است و تا ۳۰ روز قابل بازگردانی است.`,
  untrashedByOther: (name: string, title: string): string =>
    `${iso(name)} سند ${q(title)} را از زباله‌دان بازگردانی کرد.`,
  moveToTrashNoPermission: (title: string, workspace: string): string =>
    `انتقال ${q(title)} به زباله‌دان انجام نشد: دیگر اجازهٔ حذف در ${iso(workspace)} را ندارید.`,
});

export const FA_SEARCH: UiWordTables["search"] = Object.freeze({
  placeholder: "جست‌وجو در این فضای کار…",
  fieldLabel: "جست‌وجو در این فضای کار",
  commandLabel: "جست‌وجو در این فضای کار…",
  clearSearch: "پاک کردن جست‌وجو",
  count: (n: number): string => faCounted(n, "سند"),
  limitNotice: (limit: number): string =>
    `نمایش ${faCount(limit)} نتیجهٔ برتر. واژه یا فیلتری بیفزایید تا نتایج دقیق‌تر شود.`,
  empty: (workspace: string, query: string): string =>
    `هیچ موردی در ${iso(workspace)} با ${q(query)} هم‌خوانی ندارد.`,
  emptyFiltered: (workspace: string, query: string): string =>
    `هیچ موردی در ${iso(workspace)} با ${q(query)} هم‌خوانی ندارد. یکی از فیلترها را بردارید تا نتایج بیشتری ببینید.`,
  noMatchesTitle: "موردی یافت نشد",
  requestRefused:
    "جست‌وجو درون متن‌ها انجام نشد. عنوان‌های هم‌خوان ذخیره‌شده روی این دستگاه نمایش داده می‌شود.",
  offlineNotice:
    "در حالت آفلاین، Manent فقط در عنوان‌ها و بدون فیلتر «تغییریافته» جست‌وجو می‌کند.",
  tooLong: "جست‌وجو انجام نشد: عبارت جست‌وجو حداکثر ۵۰۰ نویسه می‌پذیرد.",
  filterButton: "فیلتر",
  filterGroups: Object.freeze({
    kind: "نوع",
    changed: "تغییریافته",
    folder: "پوشه",
  }),
  anyKind: "هر نوعی",
  documentsSubheading: "اسناد",
  projectsSubheading: "پروژه‌ها",
  docKinds: Object.freeze({
    script: "متن",
    outline: "طرح کلی",
    ink: "Ink",
    room_log: "دفتر اتاق",
    rundown: "جدول پخش",
  }),
  projectKinds: Object.freeze({
    film: "فیلم",
    series: "سریال",
    show: "برنامه",
    news: "اخبار",
    podcast: "پادکست",
    book: "کتاب",
    game: "بازی",
    stage_play: "نمایش‌نامه",
  }),
  changed: Object.freeze({
    any: "هر زمان",
    today: "امروز",
    last7: "۷ روز گذشته",
    last30: "۳۰ روز گذشته",
    thisYear: "امسال",
  }),
  anyFolder: "هر پوشه‌ای",
  folderPath: faBreadcrumbs,
  resultMeta: (project: string | null, kind: string, when: string): string =>
    project === null
      ? `${kind} · ${when}`
      : `${iso(project)} · ${kind} · ${when}`,
  paletteOtherWorkspace: (project: string, workspace: string): string =>
    `${iso(project)} · ${iso(workspace)}`,
  paletteBodyHome: (project: string | null, workspace: string | null): string =>
    [
      ...(project === null ? [] : [iso(project)]),
      ...(workspace === null ? [] : [iso(workspace)]),
      "درون متن",
    ].join(" · "),
});

export const FA_ARCHIVE: UiWordTables["archive"] = Object.freeze({
  projectArchive: "بایگانی پروژه",
});
