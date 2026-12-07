// GCC Arabic UI catalogs: account, desktop chrome, dialogs, workspace settings, API keys, notifications and key probe.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import {
  AR_CHANGES_NOM,
  AR_FILES_OBL,
  arCount,
  arJoin,
  arPlural,
  iso,
  nounForms,
  q,
} from "./helpers.ts";

const AR_SCRIPTS_COUNT = nounForms({
  zero: "0 نصوص",
  one: "نص واحد",
  two: "نصّان",
  few: "نصوص",
  many: "نصاً",
  other: "نص",
});

export const AR_ACCOUNT: UiWordTables["account"] = Object.freeze({
  signOut: "تسجيل الخروج",
  signedIn: "مسجّل الدخول",
  personMenuHint: (name: string): string => `${iso(name)} — الحساب والتفضيلات`,
  signOutWaitingTitle: (n: number): string =>
    `تسجيل الخروج مع وجود ${arPlural(n, AR_CHANGES_NOM)} قيد الانتظار؟`,
  signOutWaitingBody: (n: number): string =>
    n === 1
      ? "يبقى محفوظاً على هذا الجهاز ويتزامن عندما تسجّل الدخول هنا مجدداً."
      : "تبقى محفوظة على هذا الجهاز وتتزامن عندما تسجّل الدخول هنا مجدداً.",
  exportCopy: "تصدير نسخة",
  exportingFiles: (n: number): string =>
    `جارٍ تصدير ${arPlural(n, AR_FILES_OBL)}…`,
  exportedScripts: (titles: readonly string[]): string => {
    const quoted = titles.map(q);
    return titles.length === 1
      ? `تم تصدير ${quoted[0]}.`
      : `تم تصدير ${arPlural(titles.length, AR_SCRIPTS_COUNT)}: ${arJoin(quoted)}.`;
  },
  exportFailed: (title: string): string =>
    `تعذّر تصدير ${q(title)}. حاول مجدداً.`,
  waitingMore: (n: number): string => `+${arCount(n)} إضافية`,
});

export const AR_DESKTOP: UiWordTables["desktop"] = Object.freeze({
  handoffRefused: (title: string, reason: string): string =>
    `تعذّرت مزامنة ${q(title)}: ${reason}. سيبقى على هذا الجهاز فقط.`,
  handoffReason: {
    forbidden: "لا يمكنك إضافة نصوص إلى مساحة العمل هذه",
    deleted: "تم حذفه من الخادم",
    exists_elsewhere: "يحتفظ الخادم بالفعل بنص مختلف يحمل الهوية نفسها",
    invalid: "تعذّرت قراءة جزء منه",
    too_large: "تعذّرت قراءة جزء منه",
  },
  scriptsRow: "النصوص",
  folderRow: "المجلد",
  channelRow: "القناة",
  fileTypesRow: "أنواع الملفات",
  fileTypesValue: ".fdx, .fountain, .ink, .docx",
  connectionGroup: "الاتصال",
  connectionOnline: "متصل · تتم المزامنة مع الخادم",
  connectionOffline: "دون اتصال · محفوظ على هذا الجهاز",
  connectionNote:
    "يُحفظ كل تغيير على هذا الجهاز أولاً ويتزامن عندما يصبح الخادم متصلاً.",
  checkConnection: "فحص الاتصال",
  checkingConnection: "جارٍ الفحص…",
  copyPath: "نسخ المسار",
  copiedPath: "تم النسخ",
  updatesSchedule: "يتحقق عند تشغيل Manent وكل 6 ساعات.",
  aboutTitle: "حول Manent",
  versionRow: "الإصدار",
  layoutEngineRow: "محرك التخطيط",
  systemRow: "النظام",
  systemMac: "macOS",
  systemWindows: "Windows",
  systemLinux: "Linux",
  copyVersionInfo: "نسخ التفاصيل",
  aboutVersionInfo: (
    version: string,
    channel: string,
    engine: number,
    system: string,
  ): string =>
    `Manent ${iso(version)} (${channel}) · محرك التخطيط ${arCount(engine)} · ${iso(system)}`,
  windowTitlebar: "شريط عنوان النافذة",
  minimizeWindow: "تصغير النافذة",
  maximizeWindow: "تكبير النافذة",
  restoreWindow: "استعادة النافذة",
  closeWindow: "إغلاق النافذة",
  appMenu: "القائمة",
  commandPalette: "الأوامر",
  offlineBadge: "دون اتصال · محفوظ على هذا الجهاز",
  offlineShort: "دون اتصال",
  restartToUpdate: "إعادة التشغيل للتحديث",
  deviceVaultTitle: "هذا الجهاز",
  deviceVaultBody: "محفوظ على هذا الجهاز · يتزامن عند الاتصال",
  openDataFolder: "فتح المجلد",
  openInBrowser: "فتح في المتصفح",
  storedSize: (bytes: number): string =>
    `${arCount(Math.max(1, Math.round(bytes / 1_000_000)))} MB`,
});

export const AR_DIALOG: UiWordTables["dialog"] = Object.freeze({
  cancel: "إلغاء",
  tryAgain: "حاول مجدداً",
  stillWorking: "لا يزال العمل جارياً…",
  disabledLine: (label: string, reason: string): string =>
    `${label.replace(/…$/, "")}: ${reason}.`,
});

export const AR_WORKSPACE: UiWordTables["workspace"] = Object.freeze({
  title: "إعدادات مساحة العمل",
  windowTitle: (group: string): string => `إعدادات مساحة العمل — ${group}`,
  backToLibrary: "المكتبة",
  scope: "قواعد تسري على الجميع في مساحة العمل هذه.",
  groups: Object.freeze({
    people: "الأشخاص",
    notifications: "الإشعارات",
    api_keys: "مفاتيح API",
    broadcast: "البث",
  }),
  nothingSetUp: "لم يُضبط شيء بعد",
  needsConnection: "يتطلب تغيير هذه الإعدادات اتصالاً بالشبكة.",
  ownersOnly: "لا يحق تغيير إعدادات مساحة العمل إلا للملّاك.",
  couldNotLoadCached: (group: string): string =>
    `تعذّر تحميل ${group}. يتم عرض آخر ما احتفظ به هذا الجهاز.`,
  couldNotLoad: (group: string): string => `تعذّر تحميل ${group}.`,
  tryAgain: "حاول مجدداً",
  peopleScope: (workspace: string): string =>
    `تسري الأدوار هنا على كل مشروع في ${iso(workspace)}، باستثناء من مُنح صلاحية على نص بعينه.`,
  roleChanged: (person: string, workspace: string, role: string): string =>
    `أصبح دور ${iso(person)} في ${iso(workspace)} الآن: ${role}.`,
  yourRoleChanged: (by: string, workspace: string, role: string): string =>
    `غيّر ${iso(by)} دورك في ${iso(workspace)} إلى: ${role}.`,
  couldNotChangeRole: (person: string): string =>
    `تعذّر تغيير دور ${iso(person)}. حاول مجدداً.`,
  needsAnOwner: (person: string, workspace: string): string =>
    `تعذّر تغيير دور ${iso(person)}: تحتاج ${iso(workspace)} إلى مالك. عيّن شخصاً آخر مالكاً أولاً.`,
  canAlso: "يمكنه أيضاً",
  canAlsoSendToPrompter: "الإرسال إلى الملقّن",
  canAlsoEditRundowns: "تعديل جداول البث",
  canAlsoIssueAndLock: "توزيع المراجعات وإقفال أرقام الصفحات",
  canAlsoDelete: "الحذف",
  canAlsoPhraseSendToPrompter: "الإرسال إلى الملقّن",
  canAlsoPhraseEditRundowns: "تعديل جداول البث",
  canAlsoPhraseIssueAndLockGrant: "توزيع المراجعات وإقفال أرقام الصفحات",
  canAlsoPhraseIssueAndLockRevoke: "توزيع المراجعات أو إقفال أرقام الصفحات",
  canAlsoPhraseDelete: "الحذف",
  canAlsoGroupLabel: (name: string): string =>
    `الصلاحيات الإضافية لدى ${iso(name)}`,
  canAlsoReadOnly:
    "يحق لمالك المشروع ومن يملكون صلاحية توزيع المراجعات فقط تغيير هذه الصلاحيات.",
  canAlsoGranted: (person: string, phrase: string, project: string): string =>
    `أصبح بإمكان ${iso(person)} أيضاً ${phrase} في ${iso(project)}.`,
  canAlsoRevoked: (person: string, phrase: string, project: string): string =>
    `لم يعد بإمكان ${iso(person)} ${phrase} في ${iso(project)}.`,
  canAlsoRefused: (person: string): string =>
    `تعذّر تغيير صلاحيات ${iso(person)} الإضافية. حاول مجدداً.`,
  canNoLongerIssue: (revision: string, project: string): string =>
    `تعذّر توزيع ${revision}: لم تعد تملك صلاحية توزيع المراجعات في ${iso(project)}.`,
  canNoLongerDelete: (title: string, project: string): string =>
    `تعذّر نقل ${q(title)} إلى سلة المهملات: لم تعد تملك صلاحية الحذف في ${iso(project)}.`,
  undo: "تراجع",
});

export const AR_API_KEYS: UiWordTables["apiKeys"] = Object.freeze({
  intro:
    "يتيح المفتاح لأي برنامج قراءة مجلدات مساحة العمل هذه ونصوصها، ولا يتيح تغيير أي شيء.",
  createKey: "إنشاء مفتاح",
  nameLabel: "الاسم",
  namePlaceholder: "الغرض منه، مثل: بيانات السطور لمحرك اللعبة",
  needsNameReason: "يتطلب اسماً",
  createNeedsName: "يتطلب إنشاء المفتاح اسماً.",
  shownOnce: "انسخ هذا المفتاح الآن؛ فلن يُعرض مرة أخرى أبداً.",
  newKeyLabel: (name: string): string => `مفتاح جديد باسم ${q(name)}`,
  copy: "نسخ",
  copied: "تم النسخ",
  pressToCopy: (mac: boolean): string =>
    mac ? "اضغط ⌘C لنسخ المفتاح المحدّد." : "اضغط Ctrl+C لنسخ المفتاح المحدّد.",
  columns: Object.freeze({
    name: "الاسم",
    created: "تاريخ الإنشاء",
    lastUsed: "آخر استخدام",
  }),
  neverUsed: "لم يُستخدم بعد",
  revokedAt: (when: string): string => `أُلغي في ${when}`,
  revoke: "إلغاء المفتاح",
  revokeWarning: (name: string): string =>
    `ستتوقف البرامج التي تستخدم ${q(name)} عن قراءة مساحة العمل فوراً، ولن يمكن استخدام المفتاح مجدداً.`,
  cancel: "إلغاء",
  revokeNamed: (name: string): string => `إلغاء ${q(name)}`,
  revokedMessage: (name: string): string => `تم إلغاء ${q(name)}.`,
  couldNotCreate: "تعذّر إنشاء المفتاح. حاول مجدداً.",
  couldNotRevoke: (name: string): string =>
    `تعذّر إلغاء ${q(name)}. حاول مجدداً.`,
  emptyOwner:
    "لا توجد مفاتيح بعد. سمّ مفتاحاً واختر إنشاء مفتاح ليتمكن برنامج من قراءة مساحة العمل هذه.",
  emptyMember: "يمكن لملاك مساحة العمل إنشاء مفاتيح API هنا.",
});

export const AR_NOTIFICATIONS: UiWordTables["notifications"] = Object.freeze({
  intro: (workspace: string): string =>
    `تُرسل التعليقات والردود والإشارات الجديدة في ${iso(workspace)} إلى كل عنوان مُفعّل هنا.`,
  adapters: Object.freeze({
    webhook: "Webhook",
    slack: "Slack",
    email: "البريد الإلكتروني",
  }),
  on: "مُفعّل",
  off: "متوقف",
  addressLabel: "العنوان",
  addressAriaLabel: (adapter: string): string => `عنوان ${adapter}`,
  placeholders: Object.freeze({
    webhook: "https://",
    slack: "https://hooks.slack.com/…",
    email: "name@example.com",
  }),
  save: "حفظ",
  saving: "جارٍ الحفظ…",
  remove: "إزالة",
  goesTo: (hint: string): string =>
    `يُرسل إلى ${iso(hint)}. لتغييره، اكتب العنوان كاملاً من جديد.`,
  savedMessage: (adapter: string): string =>
    `تم حفظ عنوان ${adapter}. ومن الآن فصاعداً لن تُعرض سوى آخر 4 أحرف منه.`,
  removedMessage: (adapter: string): string =>
    `تمت إزالة عنوان ${adapter}. لن يُرسل شيء إلى ${adapter} الآن.`,
  emailUnavailable:
    "البريد الإلكتروني متوقف حتى يحصل الخادم على مفتاح Resend وعنوان للإرسال منه.",
  retrying: (time: string): string =>
    `تعذّر الوصول إلى هذا العنوان. ستُعاد المحاولة عند ${time}.`,
  stopped:
    "تعذّر الوصول إلى هذا العنوان بعد 6 محاولات، فتوقّف Manent عن المحاولة. ولا تزال التعليقات الجديدة تُجرّب.",
  slackCaveat:
    "بُني تكامل Slack وفق واجهته العامة ولم يُختبَر بعد على مساحة عمل Slack حقيقية.",
  notWebAddress: (raw: string): string =>
    `تعذّر حفظ العنوان: ${q(raw)} ليس عنوان ويب يبدأ بالبادئة https:// أو http://.`,
  notSlackAddress:
    "تعذّر حفظ العنوان: يبدأ عنوان Slack بالبادئة https://hooks.slack.com/.",
  notEmailAddress: (raw: string): string =>
    `تعذّر حفظ العنوان: ${q(raw)} ليس عنوان بريد إلكتروني.`,
  couldNotSave: "تعذّر حفظ العنوان. حاول مجدداً.",
  memberEmpty:
    "يمكن لملاك مساحة العمل تفعيل Webhook أو Slack أو البريد الإلكتروني هنا.",
});

export const AR_KEY_PROBE: UiWordTables["keyProbe"] = Object.freeze({
  title: "اختبار المفاتيح",
  instruction: "اضغط كل مفتاح بالتتابع. وإذا لم يحدث شيء هنا، اختر لم يصل.",
  arrived: "وصل",
  notArrived: "لم يصل",
});
