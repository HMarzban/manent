// Native Persian (fa) UI catalogs: account, desktop chrome, dialogs, workspace settings, API keys, notifications and key probe.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { faCount, faCounted, faJoin, iso, q } from "./helpers.ts";

export const FA_ACCOUNT: UiWordTables["account"] = Object.freeze({
  signOut: "خروج از حساب",
  signedIn: "واردشده",
  personMenuHint: (name: string): string => `${iso(name)} — حساب و ترجیحات`,
  signOutWaitingTitle: (n: number): string =>
    `خروج از حساب با ${faCounted(n, "تغییر")} در انتظار همگام‌سازی؟`,
  signOutWaitingBody: (n: number): string =>
    n === 1
      ? "این تغییر روی همین دستگاه می‌ماند و هنگام ورود دوبارهٔ شما همگام می‌شود."
      : "این تغییرها روی همین دستگاه می‌مانند و هنگام ورود دوبارهٔ شما همگام می‌شوند.",
  exportCopy: "خروجی رونوشت",
  exportingFiles: (n: number): string =>
    `در حال خروجی گرفتن از ${faCounted(n, "فایل")}…`,
  exportedScripts: (titles: readonly string[]): string => {
    const quoted = titles.map(q);
    return titles.length === 1
      ? `از ${quoted[0]} خروجی گرفته شد.`
      : `از ${faCounted(titles.length, "متن")} خروجی گرفته شد: ${faJoin(quoted)}.`;
  },
  exportFailed: (title: string): string =>
    `خروجی گرفتن از ${q(title)} انجام نشد. دوباره امتحان کنید.`,
  waitingMore: (n: number): string => `+${faCount(n)} مورد دیگر`,
});

export const FA_DESKTOP: UiWordTables["desktop"] = Object.freeze({
  handoffRefused: (title: string, reason: string): string =>
    `همگام‌سازی ${q(title)} انجام نشد: ${reason}. فقط روی همین دستگاه می‌ماند.`,
  handoffReason: {
    forbidden: "اجازهٔ افزودن متن به این فضای کار را ندارید",
    deleted: "از سرور حذف شده است",
    exists_elsewhere: "سرور هم‌اکنون متن دیگری با همین شناسه دارد",
    invalid: "بخشی از آن قابل خواندن نبود",
    too_large: "بخشی از آن قابل خواندن نبود",
  },
  scriptsRow: "متن‌ها",
  folderRow: "پوشه",
  channelRow: "کانال",
  fileTypesRow: "انواع فایل",
  fileTypesValue: ".fdx, .fountain, .ink, .docx",
  connectionGroup: "اتصال",
  connectionOnline: "آنلاین · در حال همگام‌سازی با سرور",
  connectionOffline: "آفلاین · ذخیره‌شده روی این دستگاه",
  connectionNote:
    "هر تغییر ابتدا روی همین دستگاه ذخیره می‌شود و به محض اتصال به سرور همگام می‌گردد.",
  checkConnection: "بررسی اتصال",
  checkingConnection: "در حال بررسی…",
  copyPath: "کپی مسیر",
  copiedPath: "کپی شد",
  updatesSchedule: "هنگام اجرای Manent و هر ۶ ساعت بررسی می‌شود.",
  aboutTitle: "دربارهٔ Manent",
  versionRow: "نسخه",
  layoutEngineRow: "موتور چیدمان",
  systemRow: "سیستم",
  systemMac: "macOS",
  systemWindows: "Windows",
  systemLinux: "Linux",
  copyVersionInfo: "کپی جزئیات",
  aboutVersionInfo: (
    version: string,
    channel: string,
    engine: number,
    system: string,
  ): string =>
    `Manent ${iso(version)} (${channel}) · موتور چیدمان ${faCount(engine)} · ${iso(system)}`,
  windowTitlebar: "نوار عنوان پنجره",
  minimizeWindow: "کوچک کردن پنجره",
  maximizeWindow: "بزرگ کردن پنجره",
  restoreWindow: "بازگرداندن اندازهٔ پنجره",
  closeWindow: "بستن پنجره",
  appMenu: "منو",
  commandPalette: "فرمان‌ها",
  offlineBadge: "آفلاین · ذخیره‌شده روی این دستگاه",
  offlineShort: "آفلاین",
  restartToUpdate: "راه‌اندازی دوباره برای به‌روزرسانی",
  deviceVaultTitle: "این دستگاه",
  deviceVaultBody: "ذخیره‌شده روی این دستگاه · هنگام اتصال همگام می‌شود",
  openDataFolder: "باز کردن پوشه",
  openInBrowser: "باز کردن در مرورگر",
  storedSize: (bytes: number): string =>
    `${Math.max(1, Math.round(bytes / 1_000_000))} MB`,
});

export const FA_DIALOG: UiWordTables["dialog"] = Object.freeze({
  cancel: "انصراف",
  tryAgain: "دوباره امتحان کنید",
  stillWorking: "همچنان در حال انجام…",
  disabledLine: (label: string, reason: string): string =>
    `${label.replace(/…$/, "")}: ${reason}.`,
});

export const FA_WORKSPACE: UiWordTables["workspace"] = Object.freeze({
  title: "تنظیمات فضای کار",
  windowTitle: (group: string): string => `تنظیمات فضای کار — ${group}`,
  backToLibrary: "کتابخانه",
  scope: "قواعدی که برای همهٔ افراد این فضای کار اعمال می‌شود.",
  groups: Object.freeze({
    people: "افراد",
    notifications: "اعلان‌ها",
    api_keys: "کلیدهای API",
    broadcast: "پخش",
  }),
  nothingSetUp: "هنوز چیزی تنظیم نشده است",
  needsConnection: "تغییر این تنظیمات نیازمند اتصال به شبکه است.",
  ownersOnly: "فقط مالکان می‌توانند تنظیمات فضای کار را تغییر دهند.",
  couldNotLoadCached: (group: string): string =>
    `بارگذاری ${group} انجام نشد. آخرین نسخهٔ نگهداری‌شده روی این دستگاه نمایش داده می‌شود.`,
  couldNotLoad: (group: string): string => `بارگذاری ${group} انجام نشد.`,
  tryAgain: "دوباره امتحان کنید",
  peopleScope: (workspace: string): string =>
    `نقش‌های اینجا برای همهٔ پروژه‌های ${iso(workspace)} اعمال می‌شود، مگر کسی دسترسی جداگانه‌ای روی یک متن داشته باشد.`,
  roleChanged: (person: string, workspace: string, role: string): string =>
    `نقش ${iso(person)} در ${iso(workspace)} اکنون ${role} است.`,
  yourRoleChanged: (by: string, workspace: string, role: string): string =>
    `${iso(by)} نقش شما در ${iso(workspace)} را به ${role} تغییر داد.`,
  couldNotChangeRole: (person: string): string =>
    `تغییر نقش ${iso(person)} انجام نشد. دوباره امتحان کنید.`,
  needsAnOwner: (person: string, workspace: string): string =>
    `تغییر نقش ${iso(person)} انجام نشد: ${iso(workspace)} به یک مالک نیاز دارد. ابتدا شخص دیگری را مالک کنید.`,
  canAlso: "دسترسی‌های تکمیلی",
  canAlsoSendToPrompter: "ارسال به پرامپتر",
  canAlsoEditRundowns: "ویرایش جدول‌های پخش",
  canAlsoIssueAndLock: "صدور بازنگری‌ها و قفل شمارهٔ صفحه‌ها",
  canAlsoDelete: "حذف",
  canAlsoPhraseSendToPrompter: "ارسال به پرامپتر",
  canAlsoPhraseEditRundowns: "ویرایش جدول‌های پخش",
  canAlsoPhraseIssueAndLockGrant: "صدور بازنگری‌ها و قفل شمارهٔ صفحه‌ها",
  canAlsoPhraseIssueAndLockRevoke: "صدور بازنگری‌ها یا قفل شمارهٔ صفحه‌ها",
  canAlsoPhraseDelete: "حذف",
  canAlsoGroupLabel: (name: string): string =>
    `دسترسی‌های تکمیلی برای ${iso(name)}`,
  canAlsoReadOnly:
    "فقط مالک پروژه و افرادی که اجازهٔ صدور بازنگری دارند می‌توانند این دسترسی‌ها را تغییر دهند.",
  canAlsoGranted: (person: string, phrase: string, project: string): string =>
    `${iso(person)} اکنون در ${iso(project)} اجازهٔ ${phrase} را نیز دارد.`,
  canAlsoRevoked: (person: string, phrase: string, project: string): string =>
    `${iso(person)} دیگر در ${iso(project)} اجازهٔ ${phrase} ندارد.`,
  canAlsoRefused: (person: string): string =>
    `تغییر دسترسی‌های تکمیلی ${iso(person)} انجام نشد. دوباره امتحان کنید.`,
  canNoLongerIssue: (revision: string, project: string): string =>
    `صدور ${revision} انجام نشد: دیگر اجازهٔ صدور بازنگری در ${iso(project)} را ندارید.`,
  canNoLongerDelete: (title: string, project: string): string =>
    `انتقال ${q(title)} به زباله‌دان انجام نشد: دیگر اجازهٔ حذف در ${iso(project)} را ندارید.`,
  undo: "واگرد",
});

export const FA_API_KEYS: UiWordTables["apiKeys"] = Object.freeze({
  intro:
    "کلید به هر برنامه‌ای اجازه می‌دهد پوشه‌ها و متن‌های این فضای کار را بخواند و هیچ تغییری ندهد.",
  createKey: "ساخت کلید",
  nameLabel: "نام",
  namePlaceholder: "کاربرد کلید، مثلاً: خروجی سطرها برای موتور بازی",
  needsNameReason: "نیازمند نام است",
  createNeedsName: "ساخت کلید نیازمند نام است.",
  shownOnce: "این کلید را همین حالا کپی کنید؛ دیگر هرگز نمایش داده نمی‌شود.",
  newKeyLabel: (name: string): string => `کلید جدید برای ${q(name)}`,
  copy: "کپی",
  copied: "کپی شد",
  pressToCopy: (mac: boolean): string =>
    mac
      ? "برای کپی کلید انتخاب‌شده ⌘C را فشار دهید."
      : "برای کپی کلید انتخاب‌شده Ctrl+C را فشار دهید.",
  columns: Object.freeze({
    name: "نام",
    created: "تاریخ ایجاد",
    lastUsed: "آخرین استفاده",
  }),
  neverUsed: "هنوز استفاده نشده",
  revokedAt: (when: string): string => `لغوشده در ${when}`,
  revoke: "لغو کلید",
  revokeWarning: (name: string): string =>
    `برنامه‌هایی که از ${q(name)} استفاده می‌کنند فوراً دسترسی خواندن به این فضای کار را از دست می‌دهند و این کلید دیگر قابل استفاده نخواهد بود.`,
  cancel: "انصراف",
  revokeNamed: (name: string): string => `لغو ${q(name)}`,
  revokedMessage: (name: string): string => `کلید ${q(name)} لغو شد.`,
  couldNotCreate: "ساخت کلید انجام نشد. دوباره امتحان کنید.",
  couldNotRevoke: (name: string): string =>
    `لغو ${q(name)} انجام نشد. دوباره امتحان کنید.`,
  emptyOwner:
    "هنوز کلیدی وجود ندارد. نامی بنویسید و «ساخت کلید» را بزنید تا برنامه‌ای بتواند این فضای کار را بخواند.",
  emptyMember: "مالکان فضای کار می‌توانند اینجا کلید API بسازند.",
});

export const FA_NOTIFICATIONS: UiWordTables["notifications"] = Object.freeze({
  intro: (workspace: string): string =>
    `دیدگاه‌ها، پاسخ‌ها و اشاره‌های تازه در ${iso(workspace)} به هر نشانی فعالی در اینجا ارسال می‌شوند.`,
  adapters: Object.freeze({
    webhook: "Webhook",
    slack: "Slack",
    email: "ایمیل",
  }),
  on: "روشن",
  off: "خاموش",
  addressLabel: "نشانی",
  addressAriaLabel: (adapter: string): string => `نشانی ${adapter}`,
  placeholders: Object.freeze({
    webhook: "https://",
    slack: "https://hooks.slack.com/…",
    email: "name@example.com",
  }),
  save: "ذخیره",
  saving: "در حال ذخیره…",
  remove: "حذف",
  goesTo: (hint: string): string =>
    `به ${iso(hint)} ارسال می‌شود. برای تغییر، نشانی کامل را دوباره بنویسید.`,
  savedMessage: (adapter: string): string =>
    `نشانی ${adapter} ذخیره شد. از این پس فقط ۴ نویسهٔ پایانی آن نمایش داده می‌شود.`,
  removedMessage: (adapter: string): string =>
    `نشانی ${adapter} حذف شد. دیگر چیزی به ${adapter} ارسال نمی‌شود.`,
  emailUnavailable:
    "ایمیل تا زمانی که سرور کلید Resend و نشانی فرستنده نداشته باشد خاموش است.",
  retrying: (time: string): string =>
    `دسترسی به این نشانی ممکن نبود. تلاش بعدی در ساعت ${time}.`,
  stopped:
    "پس از ۶ تلاش دسترسی به این نشانی ممکن نبود و Manent تلاش را متوقف کرد. دیدگاه‌های تازه همچنان امتحان می‌شوند.",
  slackCaveat:
    "اتصال Slack بر پایهٔ رابط عمومی آن ساخته شده و هنوز روی فضای کار واقعی Slack آزموده نشده است.",
  notWebAddress: (raw: string): string =>
    `ذخیرهٔ نشانی انجام نشد: ${q(raw)} یک نشانی وب با پیشوند https:// یا http:// نیست.`,
  notSlackAddress:
    "ذخیرهٔ نشانی انجام نشد: نشانی Slack با https://hooks.slack.com/ آغاز می‌شود.",
  notEmailAddress: (raw: string): string =>
    `ذخیرهٔ نشانی انجام نشد: ${q(raw)} یک نشانی ایمیل معتبر نیست.`,
  couldNotSave: "ذخیرهٔ نشانی انجام نشد. دوباره امتحان کنید.",
  memberEmpty:
    "مالکان فضای کار می‌توانند اینجا Webhook، Slack یا ایمیل را روشن کنند.",
});

export const FA_KEY_PROBE: UiWordTables["keyProbe"] = Object.freeze({
  title: "آزمون کلیدها",
  instruction:
    "هر کلید را به ترتیب فشار دهید. اگر اتفاقی نیفتاد، «نرسید» را انتخاب کنید.",
  arrived: "رسید",
  notArrived: "نرسید",
});
