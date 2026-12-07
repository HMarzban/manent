// Native Persian (fa) UI catalogs: prompter column/control/files/window, MOS external prompter, show templates and timing.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { faCount, faCounted, iso, q } from "./helpers.ts";

const formatRate = (rate: number): string => String(Number(rate.toFixed(4)));

export const FA_PROMPTER: UiWordTables["prompter"] = Object.freeze({
  send: "ارسال",
  sendRowLabel: (title: string): string => `ارسال به پرامپتر: ${iso(title)}`,
  sendToPrompter: "ارسال به پرامپتر",
  sendPrevious: "ارسال نسخهٔ قبلی",
  tryAgain: "دوباره امتحان کنید",
  waitingChanges: (count: number): string =>
    `ارسال به پرامپتر نیازمند همگام‌سازی ${faCounted(count, "تغییر")} در انتظار روی این دستگاه است.`,
  onPrompter: "روی پرامپتر",
  changed: "تغییریافته — روی پرامپتر نیست",
  offline: "آفلاین — ارسال نمی‌شود",
  noScript: "—",
  sent: (title: string, time: string): string =>
    `${iso(title)} ساعت ${time} روی پرامپتر رفت`,
  sentPrevious: (title: string, time: string, firstSentTime: string): string =>
    `${iso(title)} ساعت ${time} روی پرامپتر رفت، مطابق نسخهٔ ارسال‌شده در ${firstSentTime}`,
  refusedForbidden: (title: string): string =>
    `ارسال ${iso(title)} به پرامپتر انجام نشد: دسترسی شما به این جدول پخش دیگر شامل ارسال به پرامپتر نیست. از مالک آن بپرسید.`,
  refusedNotInRundown: (title: string): string =>
    `ارسال ${iso(title)} به پرامپتر انجام نشد: ردیف آن دیگر در این جدول پخش نیست.`,
  refusedNoScript: (title: string): string =>
    `ارسال ${iso(title)} به پرامپتر انجام نشد: ردیف آن متنی ندارد.`,
  refusedNoPrevious: (title: string): string =>
    `ارسال نسخهٔ قبلی ${iso(title)} انجام نشد: پیش از این چیزی ارسال نشده بود.`,
  refusedDeleted: (title: string): string =>
    `ارسال ${iso(title)} به پرامپتر انجام نشد: جدول پخش حذف شده است.`,
  refusedOffline: (title: string): string =>
    `ارسال ${iso(title)} به پرامپتر انجام نشد: این دستگاه آفلاین است. پس از اتصال دوباره آن را بفرستید.`,
  refusedOther: (title: string): string =>
    `ارسال ${iso(title)} به پرامپتر انجام نشد.`,
});

export const FA_PROMPTER_CONTROL: UiWordTables["prompterControl"] =
  Object.freeze({
    takeControl: "برعهده گرفتن کنترل",
    takingControl: "در حال برعهده گرفتن کنترل…",
    stopControlling: "توقف کنترل",
    takeOver: "تحویل گرفتن کنترل",
    controlPrompter: "کنترل پرامپتر",
    prompterReady: "پرامپتر آماده است",
    controlsPrompter: (name: string): string =>
      `${iso(name)} پرامپتر را کنترل می‌کند`,
    alreadyControlsPrompter: (name: string): string =>
      `${iso(name)} هم‌اکنون پرامپتر را کنترل می‌کند.`,
    play: "اجرا",
    pause: "مکث",
    scrollRate: "سرعت پیمایش",
    slow: "آهسته",
    normal: "عادی",
    fast: "تند",
    backLine: "یک سطر به عقب",
    forwardLine: "یک سطر به جلو",
    jumpHere: "پرش پرامپتر به اینجا",
    jumpHereUnavailable:
      "پرش پرامپتر به اینجا — هیچ متنی از این ردیف روی پرامپتر نیست",
    follow: "همراهی",
    freeScroll: "پیمایش آزاد",
    feedLostPaused: (time: string): string =>
      `ارتباط ساعت ${time} قطع شد — پیمایش متوقف ماند`,
    offlinePaused: "آفلاین — پیمایش متوقف ماند",
    linesPerSecond: (n: number): string => `${n} سطر/ث`,
    playingAt: (n: number): string => `در حال حرکت · ${n} سطر/ث`,
    paused: "متوقف",
    decreaseSpeed: "کاهش سرعت پیمایش",
    increaseSpeed: "افزایش سرعت پیمایش",
    onAirPlaying: "در حال پیمایش",
  });

export const FA_PROMPTER_FILES: UiWordTables["prompterFiles"] = Object.freeze({
  command: "فایل‌های پرامپتر…",
  title: (title: string): string =>
    `نوشتن فایل‌های پرامپتر برای ${iso(title)}؟`,
  body: "Manent فهرستی از ردیف‌های این جدول پخش و یک فایل متنی برای هر خبر ارسال‌شده به پرامپتر می‌نویسد و با هر ارسال آن را به‌روز می‌کند. فایل‌های دیگر دست‌نخورده می‌مانند. با «توقف» یا بستن Manent این کار متوقف می‌شود.",
  encodingLabel: "رمزگذاری",
  utf8: "UTF-8",
  windows1252: "Windows-1252",
  windows1252Help:
    "برای نرم‌افزارهای پرامپتری که UTF-8 نمی‌خوانند. هر نویسه‌ای که در Windows-1252 نباشد با ? نوشته می‌شود.",
  utf8Bom: "UTF-8 با BOM",
  utf8BomHelp:
    "برای نرم‌افزارهای پرامپتر ویندوزی که برای خواندن متن‌های فارسی و عربی با UTF-8 به BOM نیاز دارند.",
  windows1256: "Windows-1256",
  windows1256Help:
    "برای نرم‌افزارهای پرامپتر فارسی و عربی قدیمی‌تر که UTF-8 نمی‌خوانند. هر نویسه‌ای که در Windows-1256 نباشد با ? نوشته می‌شود.",
  placeLabel: "مسیر ذخیره",
  choose: "انتخاب…",
  chooseLabel: "انتخاب مسیر ذخیرهٔ فایل‌های پرامپتر",
  action: "نوشتن فایل‌های پرامپتر",
  writingAction: "در حال نوشتن فایل‌های پرامپتر…",
  emptyPlaceReason: "نیازمند انتخاب مسیر ذخیره است",
  refusedBusy:
    "نوشتن فایل‌های پرامپتر انجام نشد: این برنامه هم‌اکنون فایل‌های جدول پخش دیگری را می‌نویسد. ابتدا آن را از نوار وضعیت متوقف کنید.",
  refusedUnreachable:
    "نوشتن فایل‌های پرامپتر انجام نشد: این برنامه با سرور همگام نیست. برای همگام‌سازی وارد شوید و دوباره امتحان کنید.",
  refusedOther: "نوشتن فایل‌های پرامپتر انجام نشد. دوباره امتحان کنید.",
  stoppedMessage: (path: string): string =>
    `نوشتن فایل‌های پرامپتر متوقف شد. فایل‌ها در ${iso(path)} باقی می‌مانند.`,
  replacedMessage: (count: number, encodingLabel: string): string =>
    `${faCounted(count, "نویسه")} با علامت ? نوشته شد زیرا رمزگذاری ${iso(encodingLabel)} از آن پشتیبانی نمی‌کند.`,
  unwritableMessage: (path: string): string =>
    `نوشتن فایل‌های پرامپتر متوقف شد: نوشتن در ${iso(path)} انجام نشد.`,
});

export const FA_PROMPTER_WINDOW: UiWordTables["prompterWindow"] = Object.freeze(
  {
    live: "زنده",
    feedLost: (time: string): string =>
      `ارتباط ساعت ${time} قطع شد — نمایش آخرین متن دریافت‌شده`,
    feedLostNothing: "ارتباط قطع شد — هنوز چیزی دریافت نشده است",
    nothingSent: "هنوز چیزی ارسال نشده است",
    nothingSentDetail: "خبری از جدول پخش ارسال کنید تا اینجا نمایش داده شود.",
    backToRundown: "بازگشت به جدول پخش",
    prompterLive: "نمایش روی پرامپتر · زنده",
    prompterControlling: "نمایش روی پرامپتر · در حال کنترل",
    prompterChanged: (n: number): string =>
      `نمایش روی پرامپتر · ${faCount(n)} تغییریافته`,
    prompterWithStatus: (status: string): string =>
      `نمایش روی پرامپتر · ${status}`,
    linkRefused: "پیوند پذیرفته نشد",
    linkRefusedDetail:
      "این پیوند پرامپتر نیازمند دسترسی به جدول پخش است. از مالک آن بخواهید با شما به اشتراک بگذارد.",
    opening: "در حال باز کردن…",
    textSize: "اندازهٔ متن",
    textSizeValue: (px: number): string => `\u2066${faCount(px)} px\u2069`,
    smallerText: "کوچک‌تر کردن متن",
    largerText: "بزرگ‌تر کردن متن",
    dark: "تاریک",
    mirror: "آینه‌ای",
    smallerUnavailable: "کوچک‌تر کردن متن — در 32 px در دسترس نیست",
    largerUnavailable: "بزرگ‌تر کردن متن — در 80 px در دسترس نیست",
    barLabel: "پنجرهٔ پرامپتر",
    readingAreaLabel: "متن پرامپتر",
    windowTitle: (show: string, date: string): string =>
      `پرامپتر · ${iso(show)} · ${date}`,
    windowTitleSingle: (title: string): string => `پرامپتر · ${iso(title)}`,
    popupBlocked:
      "باز کردن پنجرهٔ پرامپتر انجام نشد: مرورگر جلوی آن را گرفت. پنجرهٔ بازشو را برای Manent مجاز کنید و دوباره امتحان کنید.",
  },
);

export const FA_BROADCAST_MOS: UiWordTables["broadcastMos"] = Object.freeze({
  group: "پخش",
  title: "پرامپتر خارجی (MOS)",
  description:
    "جدول‌های پخش برنامه و اخبار را از طریق MOS به پرامپتر خارجی می‌فرستد.",
  systemLabel: "سامانهٔ پرامپتر",
  autoscript: "Autoscript WinPlus-IP",
  mosStandard: "MOS 2.8.5",
  addressLabel: "نشانی پرامپتر",
  addressHint:
    "نشانی IP یا نام در شبکهٔ استودیو. درگاه‌های 10540 و 10541 به‌طور خودکار استفاده می‌شوند.",
  save: "ذخیره",
  saving: "در حال ذخیره…",
  check: "بررسی پرامپتر",
  checking: "در حال بررسی…",
  remove: "حذف",
  removeConfirmTitle: "حذف تنظیمات پرامپتر؟",
  cancel: "انصراف",
  advancedToggle: "جزئیات پیشرفتهٔ استودیو",
  lowerPortLabel: "درگاه پایین",
  upperPortLabel: "درگاه بالا",
  ncsIdLabel: "شناسهٔ NCS",
  mosIdLabel: "شناسهٔ MOS",
  allowedNetworksLabel: "شبکه‌های مجاز استودیو",
  allowedNetworksHint: "شبکه‌های خصوصی استودیو به‌طور پیش‌فرض مجاز هستند.",
  statusLive: "زنده",
  statusWaiting: "در انتظار پرامپتر",
  statusLost: "ارتباط قطع شد",
  statusOff: "خاموش",
  statusOn: "روشن",
  rundownHeading: "پرامپتر پخش",
  rundownToggle: "ارسال این جدول پخش از طریق MOS",
  airWindowNote:
    "از بازهٔ پخش پیروی می‌کند: متن پرامپتر فقط با ارسال شما تغییر می‌کند.",
  notSetUp: "هیچ پرامپتر خارجی تنظیم نشده است",
  unreachable:
    "دسترسی به پرامپتر ممکن نیست. نشانی و حضور آن را در همین شبکهٔ استودیو بررسی کنید.",
  outsideStudioNetwork: (host: string): string =>
    `نشانی ${iso(host)} بیرون از شبکهٔ استودیو است. نشانی داخلی بنویسید یا شبکهٔ آن را در «جزئیات پیشرفتهٔ استودیو» بیفزایید.`,
  couldNotLoad: "بارگذاری تنظیمات پخش انجام نشد.",
  couldNotLoadCached:
    "بارگذاری تنظیمات پخش انجام نشد. آخرین نسخهٔ دیده‌شده روی این دستگاه نمایش داده می‌شود.",
  needsConnection: "تغییر این تنظیمات نیازمند اتصال به شبکه است.",
  nothingSetUp: "هنوز چیزی تنظیم نشده است",
  tryAgain: "دوباره امتحان کنید",
});

export const FA_SHOW_TEMPLATE: UiWordTables["showTemplate"] = Object.freeze({
  heading: "الگوها",
  saveCommand: "ذخیرهٔ الگو…",
  saveAction: "ذخیرهٔ الگو",
  nameLabel: "نام",
  whereLabel: "محل استفاده",
  projectDefault: "پیش‌فرض همین پروژه",
  sharedInWorkspace: (workspace: string): string =>
    `مشترک در ${iso(workspace)}`,
  projectDefaultHelp: (project: string): string =>
    `هر جدول پخش تازه‌ای در ${iso(project)} از این الگو آغاز می‌شود.`,
  sharedInWorkspaceHelp: (workspace: string): string =>
    `در همهٔ پروژه‌های برنامه و اخبار در ${iso(workspace)} در دسترس است.`,
  rundownStripNote:
    "ردیف‌ها، سرتیترها و ستون‌ها را نگه می‌دارد و تاریخ‌ها، زمان‌ها و مقدارهای قبلی را پاک می‌کند.",
  scriptStripNote:
    "ساختار و عنوان‌ها را نگه می‌دارد و دیدگاه‌ها و نشانه‌های بازنگری را پاک می‌کند.",
  defaultRundown: "جدول پخش پیش‌فرض",
  defaultScript: "متن پیش‌فرض",
  noneStartsBlank: "هیچ — خالی آغاز می‌شود",
  clear: "پاک کردن",
  useAsProjectDefault: "تنظیم به‌عنوان پیش‌فرض این پروژه",
  blankRundown: "جدول پخش خالی",
  moreNewRundownChoices: "گزینه‌های بیشتر برای جدول پخش جدید",
  savedProjectDefault: (name: string): string =>
    `${q(name)} به‌عنوان پیش‌فرض این پروژه ذخیره شد.`,
  savedInWorkspace: (name: string, workspace: string): string =>
    `${q(name)} در ${iso(workspace)} ذخیره شد.`,
  clearedDefaultRundown: "جدول پخش پیش‌فرض پاک شد.",
  clearedDefaultScript: "متن پیش‌فرض پاک شد.",
  removeConfirm: (name: string): string => `حذف ${q(name)}؟`,
});

export const FA_TIMING: UiWordTables["timing"] = Object.freeze({
  readoutTooltip: (rate: number): string =>
    `زمان‌سنجی‌شده با نرخ ${formatRate(rate)} نویسه در ثانیه`,
  readoutName: (duration: string): string => `زمان اجرا ${iso(duration)}`,
  selectionTime: "زمان",
  unreadTime: (
    form: string,
    code: "malformed" | "repeated",
    podcast: boolean,
  ): string =>
    code === "malformed"
      ? `${q(form)} زمان را تنظیم نمی‌کند — دقیقه و ثانیهٔ دورقمی بنویسید، مانند T=2:07.`
      : podcast
        ? `${q(form)} زمان دوم در این فرمان صوتی است؛ فقط اولی محاسبه می‌شود.`
        : `${q(form)} زمان دوم در این دستور فنی است؛ فقط اولی محاسبه می‌شود.`,
  readRateUnit: "نویسه در ثانیه",
  readRateValue: (rate: number): string => `${formatRate(rate)} نویسه در ثانیه`,
  readRateRefused: (entered: string): string =>
    `${iso(entered)} نرخ خوانش معتبر نیست — عددی بین 1 تا 50 نویسه در ثانیه بنویسید، مانند 11.25.`,
  unreadTimeCheck: (
    slug: string | null,
    form: string,
    code: "malformed" | "repeated",
    podcast: boolean,
  ): string => {
    const body =
      code === "malformed"
        ? `${q(form)} زمان را تنظیم نمی‌کند — دقیقه و ثانیهٔ دورقمی بنویسید، مانند T=2:07`
        : podcast
          ? `${q(form)} زمان دوم در این فرمان صوتی است؛ فقط اولی محاسبه می‌شود`
          : `${q(form)} زمان دوم در این دستور فنی است؛ فقط اولی محاسبه می‌شود`;
    return slug === null || slug === "" ? body : `${iso(slug)} · ${body}`;
  },
  seeBracket: (podcast: boolean): string =>
    podcast ? "مشاهدهٔ فرمان صوتی" : "مشاهدهٔ دستور فنی",
});
