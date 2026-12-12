// GCC Arabic UI catalogs: review overlaps, close dialog, sync centre, sharing and links.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { AR_PEOPLE_NOM, arCount, arJoin, arPlural, iso, q } from "./helpers.ts";

type ShareRole = "edit" | "comment" | "view";

const DOES: Readonly<Record<ShareRole, string>> = Object.freeze({
  edit: "تحرير",
  comment: "التعليق على",
  view: "قراءة",
});

const ASK_SENDER = "اطلب من المُرسِل رابطاً جديداً.";

const inScene = (scene: string | null, text: string): string =>
  scene === null ? text : `${iso(scene)} · ${text}`;

export const AR_REVIEW: UiWordTables["review"] = Object.freeze({
  heading: "للمراجعة",
  keepAsMerged: "إبقاء النسخة المدمجة",
  useMine: "اعتماد صياغتي",
  useNamed: (names: readonly string[]): string =>
    `اعتماد صياغة ${arJoin(names.map(iso))}`,
  useOther: "اعتماد الصياغة الأخرى",
  scene: (n: string): string => `مشهد ${iso(n)}`,
  bothChanged: (scene: string | null, name: string): string =>
    inScene(scene, `عدّلته أنت و${iso(name)}`),
  severalChanged: (scene: string | null, names: readonly string[]): string =>
    inScene(scene, `عدّلته أنت و${arJoin(names.map(iso))}`),
  unknownChanged: (scene: string | null): string =>
    inScene(scene, "تغيّر هنا وفي موضع آخر"),
  recoveredRow: (scene: string | null): string =>
    inScene(scene, "نص مستعاد من هذا الجهاز"),
  marginBar: "للمراجعة",
  mineLabel: "صياغتك",
  theirsLabel: (names: readonly string[]): string =>
    names.length > 0 && names.length < 3
      ? `صياغة ${arJoin(names.map(iso))}`
      : "الصياغة الأخرى",
  recoveredLabel: "مستعاد",
});

export const AR_CLOSE: UiWordTables["close"] = Object.freeze({
  title: "تصدير نسخة قبل الإغلاق؟",
  body: (time: string): string =>
    `لا يستطيع Manent الحفظ على هذا الجهاز، لذا تبقى التغييرات منذ ${time} في هذه النافذة فقط.`,
  closeWithout: "إغلاق دون تصدير",
  exportCopy: "تصدير نسخة",
});

export const AR_SYNC_CENTRE: UiWordTables["syncCentre"] = Object.freeze({
  title: "مركز المزامنة",
  empty: "كل شيء محفوظ على الخادم.",
  neverSynced: (desktop: boolean): string =>
    desktop
      ? "هذا النص محفوظ على هذا الجهاز فقط، لذا لا توجد منه نسخة احتياطية ولا يمكنك فتحه من أي مكان آخر. سجّل الدخول لمزامنته."
      : "هذا النص محفوظ في هذا المتصفح فقط، لذا لا توجد منه نسخة احتياطية ولا يمكنك فتحه من أي مكان آخر. سجّل الدخول لمزامنته.",
  signIn: "سجّل الدخول للمزامنة",
  signInExpired: "سجّل الدخول مجدداً لمزامنة تغييراتك على هذا الجهاز.",
  serverOld:
    "يعمل الخادم بإصدار أقدم من Manent. تغييراتك محفوظة هنا وتتزامن فور تحديث الخادم.",
  unreachable: "تغييراتك محفوظة هنا وتتزامن عند عودة الاتصال بخادم Manent.",
  appOld:
    "هذا التطبيق أقدم مما يقبله الخادم. تغييراتك محفوظة هنا وتتزامن بعد تحديث Manent.",
  toReview: (n: number): string => `${arCount(n)} للمراجعة`,
  review: "مراجعة",
  waitingInScene: (scene: string, n: number): string =>
    `مشهد ${iso(scene)} · ${arCount(n)} قيد الانتظار`,
  exportCopy: "تصدير نسخة",
});

export const AR_STATUS: UiWordTables["status"] = Object.freeze({
  viewOnly: "للقراءة فقط",
  readOnlyTooOld: "للقراءة فقط — حدّث Manent للتحرير",
  cantSaveOffline: "تعذّر الحفظ على هذا الجهاز — صدّر نسخة",
  notSavedOnDevice: "غير محفوظ على هذا الجهاز",
  saving: "جارٍ الحفظ…",
  saved: "محفوظ",
  onThisDeviceOnly: "على هذا الجهاز فقط",
  onlyInThisBrowser: "في هذا المتصفح فقط — دون نسخة احتياطية",
  accessRemoved: "أُزيلت الصلاحية",
  accessRemovedNotSent: (n: number): string =>
    `أُزيلت الصلاحية، ${arCount(n)} غير مُرسَل`,
  deleted: "محذوف",
  deletedNotSent: (n: number): string => `محذوف، ${arCount(n)} غير مُرسَل`,
  offline: "دون اتصال",
  offlineSinceDate: (date: string): string => `دون اتصال منذ ${date}`,
  offlineSinceDayTime: (day: string, time: string): string =>
    `دون اتصال منذ ${day} ${time}`,
  signInToSync: "سجّل الدخول للمزامنة",
  cantReachManent: "تعذّر الوصول إلى Manent",
  serverOutOfDate: "الخادم قديم",
  updateToSync: "حدّث Manent للمزامنة",
  syncing: "جارٍ المزامنة…",
  synced: "متزامن",
  withWaiting: (head: string, n: number): string =>
    `${head}، ${arCount(n)} قيد الانتظار`,
  syncedToReview: (n: number): string => `متزامن، ${arCount(n)} للمراجعة`,
});

export const AR_SHARING: UiWordTables["sharing"] = Object.freeze({
  close: "إغلاق",
  sendDraft: "إرسال مسودة للقراءة…",
  sendDifference:
    "يرى الأشخاص هنا النص وهو يتغيّر؛ أما القرّاء فيرون مسودة واحدة فقط دون ما بعدها.",
  signIn: "سجّل الدخول للمشاركة.",
  needsConnection: "تتطلب المشاركة اتصالاً بالشبكة.",
  sendDraftNeedsConnection: "يتطلب إرسال المسودة اتصالاً بالشبكة.",
  roles: Object.freeze({
    owner: "مالك",
    edit: "يمكنه التحرير",
    comment: "يمكنه التعليق",
    view: "يمكنه العرض",
  }),
  presetGroups: Object.freeze({
    room: "الغرفة",
    producers: "المنتجون",
    readers: "القرّاء",
    guests: "الضيوف",
  }),
  copyLink: "نسخ الرابط",
  copiedButton: "تم النسخ",
  clipboardRefused: "تعذّر نسخ الرابط. حاول مجدداً.",
  loadingAccess: "جارٍ الفتح…",
  unavailable: "تعذّر تحميل قائمة ذوي الصلاحية.",
  tryAgain: "حاول مجدداً",
  peopleGroup: "الأشخاص",
  groupsGroup: "المجموعات",
  everyoneAdded: "يملك الجميع في مساحة العمل هذه صلاحية الوصول بالفعل.",
  peopleListLabel: "ذوو الصلاحية",
  linkActiveSummary: (role: string, expiry: string): string =>
    `${role} · ${expiry}`,
  summary: (count: number, link: boolean): string => {
    if (count > 1) {
      return link
        ? `يستطيع ${arPlural(count, AR_PEOPLE_NOM)} وأي شخص يملك الرابط فتح هذا النص`
        : `يستطيع ${arPlural(count, AR_PEOPLE_NOM)} فتح هذا النص`;
    }
    return link
      ? "يمكنك أنت وكل من يملك الرابط فتح هذا النص"
      : "يمكنك وحدك فتح هذا النص";
  },
  lastActive: (when: string): string => `آخر نشاط ${when}`,
  fromGroup: (group: string): string => `من مجموعة ${iso(group)}`,
  remove: "إزالة",
  removeName: (name: string): string => `إزالة ${iso(name)}`,
  addPlaceholder: "أضف شخصاً أو مجموعة",
  chooseRole: "اختر دوراً",
  add: "إضافة",
  needsRole: "يتطلب اختيار دور",
  groupRow: (group: string, role: string, count: number): string =>
    `${iso(group)} · ${role} · ${arPlural(count, AR_PEOPLE_NOM)}`,
  link: "الرابط",
  anyoneWithTheLink: "أي شخص يملك الرابط",
  expires: "ينتهي خلال",
  expiryChoices: Object.freeze(["أبداً", "يوم واحد", "7 أيام", "30 يوماً"]),
  expiresOn: (date: string): string => `ينتهي في ${date}`,
  neverExpires: "لا تنتهي صلاحيته",
  turnOffLink: "إيقاف الرابط",
  copied: (role: ShareRole, title: string, until: string | null): string =>
    `تم نسخ الرابط: يمكن لكل من يفتحه ${DOES[role]} ${q(title)}${until === null ? "" : ` حتى ${until}`}.`,
  turnedOff: (title: string): string =>
    `تم إيقاف الرابط. لم يعد يفتح ${q(title)}.`,
  ownerOnly: "يحق للمالك فقط تغيير ذوي الصلاحية.",
  roleRefused: (name: string): string =>
    `تعذّر تغيير دور ${iso(name)}. حاول مجدداً.`,
  removeRefused: (name: string): string =>
    `تعذّرت إزالة ${iso(name)}. حاول مجدداً.`,
  addRefused: (name: string): string =>
    `تعذّرت إضافة ${iso(name)}. حاول مجدداً.`,
  notMember: (name: string): string =>
    `تعذّرت إضافة ${iso(name)} لأنه ليس عضواً في مساحة العمل هذه.`,
  linkRefused: "تعذّر تفعيل الرابط. حاول مجدداً.",
  removed: (name: string, title: string): string =>
    `أُزيل ${iso(name)} من ${q(title)}.`,
  removedGroup: (group: string, title: string): string =>
    `أُزيلت مجموعة ${iso(group)} من ${q(title)}.`,
  undo: "تراجع",
  joined: (role: ShareRole, title: string): string =>
    `يمكنك الآن ${DOES[role]} ${q(title)}.`,
  linkExpired: `انتهت صلاحية هذا الرابط. ${ASK_SENDER}`,
  linkRevoked: `لم يعد هذا الرابط يعمل. ${ASK_SENDER}`,
});

export const AR_LINKS: UiWordTables["links"] = Object.freeze({
  copiedScript: (title: string): string => `تم نسخ رابط ${q(title)}.`,
  copiedVersion: (ref: string): string => `تم نسخ رابط ${ref}.`,
  copiedChanges: (ref: string): string => `تم نسخ رابط التغييرات منذ ${ref}.`,
  comparedEarlier: (name: string): string =>
    `قارن هذا الرابط إصدارين سابقين، لذا فُتح ${q(name)} كما كان.`,
  notInHistory: "تعذّر فتح هذا الرابط: هذا الإصدار غير موجود في سجل هذا النص.",
  linkUnavailable: "تعذّر فتح هذا الرابط",
  versionUnavailable: "الإصدار غير موجود في السجل",
  backToLibrary: "العودة إلى المكتبة",
  openScript: "فتح هذا النص",
});
