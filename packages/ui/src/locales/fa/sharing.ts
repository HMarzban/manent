// Native Persian (fa) UI catalogs: review overlaps, close dialog, sync centre, status, sharing and links.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { faCount, faCounted, faJoin, iso, q } from "./helpers.ts";

type ShareRole = "edit" | "comment" | "view";

const DOES: Readonly<Record<ShareRole, string>> = Object.freeze({
  edit: "ویرایش کنند",
  comment: "دیدگاه بنویسند روی",
  view: "بخوانند",
});

const DOES_YOU: Readonly<Record<ShareRole, string>> = Object.freeze({
  edit: "ویرایش کنید",
  comment: "دیدگاه بنویسید روی",
  view: "بخوانید",
});

const ASK_SENDER = "از فرستنده پیوند تازه‌ای بخواهید.";

const inScene = (scene: string | null, text: string): string =>
  scene === null ? text : `${iso(scene)} · ${text}`;

export const FA_REVIEW: UiWordTables["review"] = Object.freeze({
  heading: "برای بازبینی",
  keepAsMerged: "نگه داشتن نسخهٔ ادغام‌شده",
  useMine: "انتخاب متن من",
  useNamed: (names: readonly string[]): string =>
    `انتخاب متن ${faJoin(names.map(iso))}`,
  useOther: "انتخاب متن دیگر",
  scene: (n: string): string => `صحنهٔ ${iso(n)}`,
  bothChanged: (scene: string | null, name: string): string =>
    inScene(scene, `شما و ${iso(name)} هر دو این بخش را تغییر داده‌اید`),
  severalChanged: (scene: string | null, names: readonly string[]): string =>
    inScene(scene, `شما و ${faJoin(names.map(iso))} این بخش را تغییر داده‌اید`),
  unknownChanged: (scene: string | null): string =>
    inScene(scene, "هم اینجا و هم در جای دیگر تغییر کرده است"),
  recoveredRow: (scene: string | null): string =>
    inScene(scene, "متن بازیابی‌شده از این دستگاه"),
  marginBar: "برای بازبینی",
  mineLabel: "متن شما",
  theirsLabel: (names: readonly string[]): string =>
    names.length > 0 && names.length < 3
      ? `متن ${faJoin(names.map(iso))}`
      : "متن دیگر",
  recoveredLabel: "بازیابی‌شده",
});

export const FA_CLOSE: UiWordTables["close"] = Object.freeze({
  title: "پیش از بستن، خروجی بگیرید؟",
  body: (time: string): string =>
    `Manent نتوانست روی این دستگاه ذخیره کند؛ بنابراین تغییرات از ${time} تاکنون فقط در همین پنجره مانده‌اند.`,
  closeWithout: "بستن بدون خروجی",
  exportCopy: "خروجی گرفتن از رونوشت",
});

export const FA_SYNC_CENTRE: UiWordTables["syncCentre"] = Object.freeze({
  title: "مرکز همگام‌سازی",
  empty: "همه‌چیز روی سرور ذخیره شده است.",
  neverSynced: (desktop: boolean): string =>
    desktop
      ? "این متن فقط روی همین دستگاه ذخیره شده است؛ بنابراین نسخهٔ پشتیبان ندارد و از جای دیگری در دسترس نیست. برای همگام‌سازی وارد شوید."
      : "این متن فقط در همین مرورگر ذخیره شده است؛ بنابراین نسخهٔ پشتیبان ندارد و از جای دیگری در دسترس نیست. برای همگام‌سازی وارد شوید.",
  signIn: "ورود برای همگام‌سازی",
  signInExpired: "برای همگام‌سازی تغییرات این دستگاه، دوباره وارد شوید.",
  serverOld:
    "سرور نسخهٔ قدیمی‌تری از Manent را اجرا می‌کند. تغییرات شما اینجا محفوظ است و به‌محض به‌روزرسانی سرور همگام می‌شود.",
  unreachable:
    "تغییرات شما اینجا محفوظ است و به‌محض برقراری ارتباط با سرور Manent همگام می‌شود.",
  appOld:
    "این برنامه از نسخه‌ای که سرور می‌پذیرد قدیمی‌تر است. تغییرات شما اینجا محفوظ است و پس از به‌روزرسانی Manent همگام می‌شود.",
  toReview: (n: number): string => `${faCount(n)} برای بازبینی`,
  review: "بازبینی",
  waitingInScene: (scene: string, n: number): string =>
    `صحنهٔ ${iso(scene)} · ${faCount(n)} در انتظار`,
  exportCopy: "خروجی گرفتن از رونوشت",
});

export const FA_STATUS: UiWordTables["status"] = Object.freeze({
  viewOnly: "فقط خواندنی",
  readOnlyTooOld: "فقط خواندنی — برای ویرایش Manent را به‌روزرسانی کنید",
  cantSaveOffline: "ذخیره روی این دستگاه ممکن نشد — رونوشت بگیرید",
  notSavedOnDevice: "روی این دستگاه ذخیره نشده",
  saving: "در حال ذخیره…",
  saved: "ذخیره شد",
  onThisDeviceOnly: "فقط روی این دستگاه",
  onlyInThisBrowser: "فقط در این مرورگر — بدون پشتیبان",
  accessRemoved: "دسترسی برداشته شد",
  accessRemovedNotSent: (n: number): string =>
    `دسترسی برداشته شد، ${faCount(n)} فرستاده‌نشده`,
  deleted: "حذف‌شده",
  deletedNotSent: (n: number): string => `حذف‌شده، ${faCount(n)} فرستاده‌نشده`,
  offline: "آفلاین",
  offlineSinceDate: (date: string): string => `آفلاین از ${date}`,
  offlineSinceDayTime: (day: string, time: string): string =>
    `آفلاین از ${day} ${time}`,
  signInToSync: "برای همگام‌سازی وارد شوید",
  cantReachManent: "دسترسی به Manent ممکن نیست",
  serverOutOfDate: "سرور قدیمی است",
  updateToSync: "برای همگام‌سازی Manent را به‌روزرسانی کنید",
  syncing: "در حال همگام‌سازی…",
  synced: "همگام",
  withWaiting: (head: string, n: number): string =>
    `${head}، ${faCount(n)} در انتظار`,
  syncedToReview: (n: number): string => `همگام، ${faCount(n)} برای بازبینی`,
});

export const FA_SHARING: UiWordTables["sharing"] = Object.freeze({
  close: "بستن",
  sendDraft: "ارسال پیش‌نویس برای خوانندگان…",
  sendDifference:
    "افراد در اینجا متن را هم‌زمان با تغییر می‌بینند؛ خوانندگان تنها یک پیش‌نویس ثابت را می‌بینند و نه تغییرات بعدی را.",
  signIn: "برای اشتراک‌گذاری وارد شوید.",
  needsConnection: "اشتراک‌گذاری به اتصال شبکه نیاز دارد.",
  sendDraftNeedsConnection: "ارسال پیش‌نویس به اتصال شبکه نیاز دارد.",
  roles: Object.freeze({
    owner: "مالک",
    edit: "می‌تواند ویرایش کند",
    comment: "می‌تواند دیدگاه بنویسد",
    view: "می‌تواند ببیند",
  }),
  presetGroups: Object.freeze({
    room: "اتاق نویسندگان",
    producers: "تهیه‌کنندگان",
    readers: "خوانندگان",
    guests: "مهمانان",
  }),
  copyLink: "کپی پیوند",
  copiedButton: "کپی شد",
  clipboardRefused: "کپی پیوند انجام نشد. دوباره تلاش کنید.",
  loadingAccess: "در حال باز کردن…",
  unavailable: "بارگذاری فهرست دسترسی انجام نشد.",
  tryAgain: "تلاش دوباره",
  peopleGroup: "افراد",
  groupsGroup: "گروه‌ها",
  everyoneAdded: "همهٔ اعضای این فضای کاری از پیش دسترسی دارند.",
  peopleListLabel: "دارندگان دسترسی",
  linkActiveSummary: (role: string, expiry: string): string =>
    `${role} · ${expiry}`,
  summary: (count: number, link: boolean): string => {
    if (count > 1) {
      return link
        ? `${faCounted(count, "نفر")} و هر کسی که پیوند را دارد می‌تواند این متن را باز کند`
        : `${faCounted(count, "نفر")} می‌توانند این متن را باز کنند`;
    }
    return link
      ? "شما و هر کسی که پیوند را دارد می‌توانید این متن را باز کنید"
      : "تنها شما می‌توانید این متن را باز کنید";
  },
  lastActive: (when: string): string => `آخرین فعالیت ${when}`,
  fromGroup: (group: string): string => `از گروه ${iso(group)}`,
  remove: "حذف",
  removeName: (name: string): string => `حذف ${iso(name)}`,
  addPlaceholder: "افزودن شخص یا گروه",
  chooseRole: "انتخاب نقش",
  add: "افزودن",
  needsRole: "نیازمند انتخاب نقش",
  groupRow: (group: string, role: string, count: number): string =>
    `${iso(group)} · ${role} · ${faCounted(count, "نفر")}`,
  link: "پیوند",
  anyoneWithTheLink: "هر کسی با این پیوند",
  expires: "انقضا",
  expiryChoices: Object.freeze(["هرگز", "۱ روز", "۷ روز", "۳۰ روز"]),
  expiresOn: (date: string): string => `انقضا در ${date}`,
  neverExpires: "بدون انقضا",
  turnOffLink: "غیرفعال کردن پیوند",
  copied: (role: ShareRole, title: string, until: string | null): string =>
    `پیوند کپی شد: هر کسی که آن را باز کند می‌تواند ${q(title)} را ${DOES[role]}${until === null ? "" : ` تا ${until}`}.`,
  turnedOff: (title: string): string =>
    `پیوند غیرفعال شد. دیگر ${q(title)} را باز نمی‌کند.`,
  ownerOnly: "تنها مالک می‌تواند دسترسی افراد را تغییر دهد.",
  roleRefused: (name: string): string =>
    `تغییر نقش ${iso(name)} انجام نشد. دوباره تلاش کنید.`,
  removeRefused: (name: string): string =>
    `حذف ${iso(name)} انجام نشد. دوباره تلاش کنید.`,
  addRefused: (name: string): string =>
    `افزودن ${iso(name)} انجام نشد. دوباره تلاش کنید.`,
  notMember: (name: string): string =>
    `افزودن ${iso(name)} انجام نشد؛ این شخص عضو این فضای کاری نیست.`,
  linkRefused: "فعال‌سازی پیوند انجام نشد. دوباره تلاش کنید.",
  removed: (name: string, title: string): string =>
    `${iso(name)} از ${q(title)} حذف شد.`,
  removedGroup: (group: string, title: string): string =>
    `گروه ${iso(group)} از ${q(title)} حذف شد.`,
  undo: "واگرد",
  joined: (role: ShareRole, title: string): string =>
    `اکنون می‌توانید ${q(title)} را ${DOES_YOU[role]}.`,
  linkExpired: `مهلت این پیوند به پایان رسیده است. ${ASK_SENDER}`,
  linkRevoked: `این پیوند دیگر فعال نیست. ${ASK_SENDER}`,
});

export const FA_LINKS: UiWordTables["links"] = Object.freeze({
  copiedScript: (title: string): string => `پیوند ${q(title)} کپی شد.`,
  copiedVersion: (ref: string): string => `پیوند ${ref} کپی شد.`,
  copiedChanges: (ref: string): string => `پیوند تغییرات از ${ref} کپی شد.`,
  comparedEarlier: (name: string): string =>
    `این پیوند دو نسخهٔ پیشین را مقایسه می‌کرد؛ بنابراین ${q(name)} همان‌گونه که بود باز شد.`,
  notInHistory:
    "باز کردن این پیوند ممکن نشد: این نسخه در سابقهٔ این متن وجود ندارد.",
  linkUnavailable: "باز کردن این پیوند ممکن نشد",
  versionUnavailable: "نسخه در سابقه یافت نشد",
  backToLibrary: "بازگشت به کتابخانه",
  openScript: "باز کردن این متن",
});
