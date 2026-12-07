// GCC Arabic UI catalogs: library, library files/folders/trash, project cards, search and archive.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import {
  AR_PROJECTS_NOM,
  arBreadcrumbs,
  arCount,
  arPlural,
  iso,
  nounForms,
  q,
} from "./helpers.ts";

const AR_FOLDERS_NOM = nounForms({
  zero: "0 مجلدات",
  one: "مجلد واحد",
  two: "مجلدان",
  few: "مجلدات",
  many: "مجلداً",
  other: "مجلد",
});

const AR_DOCS_NOM = nounForms({
  zero: "0 مستندات",
  one: "مستند واحد",
  two: "مستندان",
  few: "مستندات",
  many: "مستنداً",
  other: "مستند",
});

const AR_DAYS_LEFT = nounForms({
  zero: "أقل من يوم متبقٍ",
  one: "يوم واحد متبقٍ",
  two: "يومان متبقيان",
  few: "أيام متبقية",
  many: "يوماً متبقياً",
  other: "يوم متبقٍ",
});

export const AR_NEW_PROJECT_CARDS: UiWordTables["newProjectCards"] = [
  { kind: "film", label: "فيلم", description: "نص واحد ومخططه" },
  { kind: "series", label: "مسلسل", description: "مواسم وحلقات" },
  { kind: "show", label: "برنامج", description: "جدول بث لكل يوم عرض" },
  { kind: "news", label: "أخبار", description: "جدول بث لكل نشرة أخبار" },
  { kind: "podcast", label: "بودكاست", description: "حلقات مع أوقات العرض" },
  { kind: "book", label: "كتاب", description: "مخطوطة واحدة مقسمة إلى فصول" },
  { kind: "game", label: "لعبة", description: "نص لعبة وInk" },
  { kind: "stage_play", label: "مسرحية", description: "نص للمسرح ومخططه" },
];

const UNTITLED_PROJECT: Readonly<Record<string, string>> = Object.freeze({
  film: "فيلم بلا عنوان",
  series: "مسلسل بلا عنوان",
  show: "برنامج بلا عنوان",
  news: "مشروع أخبار بلا عنوان",
  podcast: "بودكاست بلا عنوان",
  book: "كتاب بلا عنوان",
  game: "لعبة بلا عنوان",
  stage_play: "مسرحية بلا عنوان",
});

const seeding = (done: number, total: number): string =>
  `قيد التجهيز، ${arCount(done)} من ${arCount(total)} مشروع`;

export const AR_LIBRARY: UiWordTables["library"] = Object.freeze({
  title: "المكتبة",
  continueHeading: "متابعة",
  favouritesHeading: "المفضلة",
  privateHeading: "الخاص",
  trashHeading: "سلة المهملات",
  favouritesEmpty:
    "تظهر النصوص التي تضيفها إلى المفضلة هنا، ولا يراها سواك. وتعرض «متابعة» آخر النصوص التي فتحتها.",
  privateEmpty:
    "تظهر النصوص المحفوظة في مجلدك الخاص هنا حيث لا يراها سواك. وتوجد نصوص مساحة العمل تحت المشاريع.",
  trashEmpty:
    "تبقى النصوص المنقولة إلى سلة المهملات هنا لمدة 30 يوماً، ويمكن استعادتها خلال هذه المدة.",
  search: "البحث في مساحة العمل هذه",
  searchPlaceholder: "البحث في مساحة العمل هذه…",
  clearSearch: "مسح البحث",
  searchHeading: (query: string): string =>
    `النتائج المطابقة لعبارة ${q(query)}`,
  searchNone: (query: string): string =>
    `لا يوجد مشروع في مساحة العمل هذه يحمل ${q(query)} في اسمه. راجع التهجئة، أو امسح البحث لعرض جميع المشاريع.`,
  projectsHeading: "المشاريع",
  projectsRegion: "المشاريع",
  kindColumn: "النوع",
  lastEditedColumn: "آخر تعديل",
  statusColumn: "الحالة",
  empty: "لا توجد نصوص بعد",
  problem: "تعذّر تحميل القائمة. يتم عرض ما هو محفوظ على هذا الجهاز.",
  notOnDevice: "غير محفوظ على هذا الجهاز",
  changedSinceOpened: "تغيّر منذ آخر فتح",
  onDevice: (n: number, m: number): string =>
    `${arCount(n)} من ${arCount(m)} مشروع على هذا الجهاز`,
  seeding,
  gettingReady: (workspace: string, done: number, total: number): string =>
    `${iso(workspace)} ${seeding(done, total)}.`,
  workspaceLine: (count: number, lastTitle: string | null): string => {
    const projects = arPlural(count, AR_PROJECTS_NOM);
    return lastTitle === null ? projects : `${projects} · ${iso(lastTitle)}`;
  },
  yourDesk: "مكتبك",
  newScript: "نص جديد",
  newProject: "مشروع جديد",
  addPart: "إضافة جزء",
  bookPart: (n: number): string => `الجزء ${arCount(n)}`,
  untitledScript: "نص بلا عنوان",
  untitledProject: (kind, n = 1): string => {
    const base = UNTITLED_PROJECT[kind] ?? "مشروع بلا عنوان";
    return n === 1 ? base : `${base} ${arCount(n)}`;
  },
  edited: (name: string, when: string): string => `${iso(name)}، ${when}`,
  synced: "متزامن",
  onServer: "على الخادم",
  waiting: (n: number): string => `${arCount(n)} قيد الانتظار`,
  neverSynced: (desktop: boolean): string =>
    desktop ? "على هذا الجهاز فقط" : "في هذا المتصفح فقط",
  signIn: "سجّل الدخول للمزامنة",
  navigation: "قائمة المكتبة",
  closeNavigation: "إغلاق قائمة المكتبة",
  otherWorkspaces: "مساحات عمل أخرى",
  localeStudioBanner: (studio: string): string =>
    `${iso(studio)} جاهز بهذه اللغة.`,
  openStudio: (studio: string): string => `افتح ${iso(studio)}`,
  dismissNotice: "إغلاق",
  preparingStudio: (studio: string): string => `جارٍ تجهيز ${iso(studio)}…`,
});

export const AR_LIBRARY_FILES: UiWordTables["libraryFiles"] = Object.freeze({
  continueHeading: "متابعة",
  continueHint: "آخر النصوص التي فتحتها",
  continueNote: "آخر ما فُتح",
  favouritesHeading: "المفضلة",
  favouritesHint: "المشاريع والنصوص التي تميّزها بالمفضلة — لا يراها سواك",
  favouritesNote: "المشاريع والنصوص التي تميّزها بالمفضلة — لا يراها سواك.",
  privateHeading: "الخاص",
  privateHint: "نصوص ومشاريع خاصة — لا يراها سواك حتى تشاركها",
  projectsHeading: "المشاريع",
  trashHeading: "سلة المهملات",
  trashHint: "النصوص المنقولة إلى سلة المهملات — محفوظة لمدة 30 يوماً",
  trashNote:
    "تبقى النصوص المنقولة إلى سلة المهملات لمدة 30 يوماً ويمكن استعادتها قبل ذلك.",
  folderSummary: (folders: number, projects: number): string => {
    if (folders === 0 && projects === 0) return "فارغ";
    if (folders === 0) return arPlural(projects, AR_PROJECTS_NOM);
    if (projects === 0) return arPlural(folders, AR_FOLDERS_NOM);
    return `${arPlural(folders, AR_FOLDERS_NOM)} · ${arPlural(projects, AR_PROJECTS_NOM)}`;
  },
  folderPath: arBreadcrumbs,
  newFolder: "مجلد جديد",
  untitledFolder: "مجلد بلا عنوان",
  renameFolder: "إعادة تسمية",
  moveToFolder: "نقل إلى مجلد",
  noFolder: "بلا مجلد",
  movedToFolder: (title: string, folder: string): string =>
    `نُقل ${q(title)} إلى ${iso(folder)}.`,
  movedOutOfFolder: (title: string, folder: string): string =>
    `أُخرج ${q(title)} من ${iso(folder)}.`,
  undo: "تراجع",
  renameEmpty: (name: string): string =>
    `تعذّرت إعادة تسمية ${q(name)}: يحتاج المجلد إلى اسم.`,
  renameTooLong: (name: string): string =>
    `تعذّرت إعادة تسمية ${q(name)}: لا يتجاوز اسم المجلد 200 حرف.`,
  makeFolderRefused: "تعذّر إنشاء المجلد. حاول مجدداً.",
  moveRefused: (title: string): string => `تعذّر نقل ${q(title)}. حاول مجدداً.`,
  folderEmptyTitle: "هذا المجلد فارغ",
  folderEmpty: "اسحب مشروعاً إلى هنا، أو اختر نقل إلى مجلد من قائمة صفه.",
  dropToRemoveFromFolder: "أفلت هنا للإخراج من المجلد",
  moveOutOfFolderLabel: "المشاريع",
  favourite: "إضافة إلى المفضلة",
  removeFromFavourites: "إزالة من المفضلة",
  favouritesProjects: "المشاريع",
  favouritesScripts: "النصوص",
  favouritesEmpty: "افتح قائمة صف مشروع أو نص واختر المفضلة لإبقائه هنا.",
  privateNote: "لا يرى أحد ما تبدؤه هنا حتى تشاركه.",
  privateEmpty:
    "لا يوجد شيء هنا بعد. اختر نصاً جديداً أو مشروعاً جديداً للبدء بشيء خاص بك فقط.",
  moveToTrash: "نقل إلى سلة المهملات",
  moveToTrashOfflineReason: "يتطلب اتصالاً بالشبكة",
  moveToTrashNeverSyncedReason: "يتطلب مزامنة هذا النص أولاً",
  moveToTrashTitle: (title: string): string =>
    `نقل ${q(title)} إلى سلة المهملات؟`,
  moveToTrashBody: (people: string): string =>
    `لن يتمكن ${iso(people)} من فتحه ما دام في سلة المهملات. يبقى محفوظاً فيها لمدة 30 يوماً ويمكن استعادته خلالها.`,
  moveToTrashConfirm: (title: string): string =>
    `نقل ${q(title)} إلى سلة المهملات`,
  movedToTrash: (title: string): string => `نُقل ${q(title)} إلى سلة المهملات.`,
  restore: "استعادة",
  restoredFromTrash: (title: string): string =>
    `استُعيد ${q(title)} من سلة المهملات.`,
  movedBy: (name: string, when: string): string => `نقله ${iso(name)}، ${when}`,
  daysLeft: (days: number, underOneDay: boolean): string =>
    underOneDay ? "أقل من يوم متبقٍ" : arPlural(days, AR_DAYS_LEFT),
  trashEmpty:
    "سلة المهملات فارغة. يبقى أي نص يُنقل إليها محفوظاً لمدة 30 يوماً.",
  trashOffline: "تتطلب سلة المهملات اتصالاً بالشبكة.",
  trashProblem: "تعذّر تحميل سلة المهملات.",
  tryAgain: "حاول مجدداً",
  restoreRefused: (title: string): string =>
    `تعذّرت استعادة ${q(title)}. حاول مجدداً.`,
  moveToTrashRefused: (title: string): string =>
    `تعذّر نقل ${q(title)} إلى سلة المهملات. حاول مجدداً.`,
  trashedByOther: (name: string, title: string): string =>
    `نقل ${iso(name)} ${q(title)} إلى سلة المهملات. تغييراتك محفوظة ويمكن استعادته خلال 30 يوماً.`,
  untrashedByOther: (name: string, title: string): string =>
    `استعاد ${iso(name)} ${q(title)} من سلة المهملات.`,
  moveToTrashNoPermission: (title: string, workspace: string): string =>
    `تعذّر نقل ${q(title)} إلى سلة المهملات: لم تعد تملك صلاحية الحذف في ${iso(workspace)}.`,
});

export const AR_SEARCH: UiWordTables["search"] = Object.freeze({
  placeholder: "البحث في مساحة العمل هذه…",
  fieldLabel: "البحث في مساحة العمل هذه",
  commandLabel: "البحث في مساحة العمل هذه…",
  clearSearch: "مسح البحث",
  count: (n: number): string => arPlural(n, AR_DOCS_NOM),
  limitNotice: (limit: number): string =>
    `تُعرض أفضل ${arCount(limit)} نتيجة. أضف كلمة أو تصفية لتضييق النتائج.`,
  empty: (workspace: string, query: string): string =>
    `لا شيء في ${iso(workspace)} يطابق ${q(query)}.`,
  emptyFiltered: (workspace: string, query: string): string =>
    `لا شيء في ${iso(workspace)} يطابق ${q(query)}. أزل إحدى التصفيات للعثور على المزيد.`,
  noMatchesTitle: "لا توجد نتائج",
  requestRefused:
    "تعذّر البحث داخل النصوص. يتم عرض العناوين المطابقة المحفوظة على هذا الجهاز.",
  offlineNotice: "دون اتصال، يبحث Manent في العناوين فقط ودون تصفية «تغيّر».",
  tooLong: "تعذّر البحث: لا تتجاوز عبارة البحث 500 حرف.",
  filterButton: "تصفية",
  filterGroups: Object.freeze({
    kind: "النوع",
    changed: "تغيّر",
    folder: "المجلد",
  }),
  anyKind: "أي نوع",
  documentsSubheading: "المستندات",
  projectsSubheading: "المشاريع",
  docKinds: Object.freeze({
    script: "نص",
    outline: "مخطط",
    ink: "Ink",
    room_log: "سجل الغرفة",
    rundown: "جدول البث",
  }),
  projectKinds: Object.freeze({
    film: "فيلم",
    series: "مسلسل",
    show: "برنامج",
    news: "أخبار",
    podcast: "بودكاست",
    book: "كتاب",
    game: "لعبة",
    stage_play: "مسرحية",
  }),
  changed: Object.freeze({
    any: "في أي وقت",
    today: "اليوم",
    last7: "خلال آخر 7 أيام",
    last30: "خلال آخر 30 يوماً",
    thisYear: "هذا العام",
  }),
  anyFolder: "أي مجلد",
  folderPath: arBreadcrumbs,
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
      "داخل النص",
    ].join(" · "),
});

export const AR_ARCHIVE: UiWordTables["archive"] = Object.freeze({
  projectArchive: "أرشيف المشروع",
});
