// Native Persian (fa) UI catalog: unified 11-chapter live Demo Tour rail, chooser CTA, popovers and mid-demo banners.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { faBranched, faCount, iso } from "./helpers.ts";

const SHOWCASE_CHAPTERS = {
  "showcase-true-pages": {
    title: "صفحه‌ها همان‌گونه که چاپ می‌شوند",
    caption:
      "ببینید Sam صحنهٔ ۱۴ را می‌نویسد در حالی که صفحه‌شکن‌ها و نام شخصیت‌ها هم‌زمان به‌روز می‌شوند.",
  },
  "showcase-organise-studio": {
    title: "استودیوی خود را سامان دهید",
    caption:
      "پوشه‌ها را بچینید، در پروژه‌ها جست‌وجو کنید و برگزیده‌ها، خصوصی و زباله‌دان را بگردید.",
  },
  "showcase-writers-room": {
    title: "اتاق نویسندگان، زنده",
    caption:
      "مکان‌نماهای زنده، جایگزین‌های پیشنهادی و دیدگاه‌های اتاق را روی یک صفحه ببینید.",
  },
  "showcase-series-board": {
    title: "تختهٔ سریال و طرح‌های کلی",
    caption:
      "خط داستانی فصل را فیلتر کنید، صحنه‌های پیوندخورده را ببینید و گام تازه‌ای بیفزایید.",
  },
  "showcase-locked-pages": {
    title: "قفل کردن صفحه‌ها و بازنگری‌ها",
    caption:
      "ببینید Priya صفحهٔ قفل‌شدهٔ ۱۸ را بازنگری می‌کند و سطرهای تازه به \u206618A\u2069 سرریز می‌شوند.",
  },
  "showcase-history-diffs": {
    title: "سابقهٔ نسخه‌ها و تفاوت‌ها",
    caption:
      "پیش‌نویس‌ها را در کنار هم بسنجید و ببینید هر سطر تغییریافته را چه کسی نوشته است.",
  },
  "showcase-book-studio": {
    title: "استودیوی نشر کتاب",
    caption:
      "قطع کتاب را عوض کنید، دوصفحه‌ای روبه‌رو را ببینید و یک‌راست به پاورقی‌های آرشیوی بروید.",
  },
  "showcase-broadcast-prompter": {
    title: "پخش زنده و پرامپتر",
    caption:
      "زمان‌بندی جدول پخش را تنظیم کنید، خبر بازنگری‌شده را بفرستید و پیمایش پرامپتر را ببینید.",
  },
  "showcase-game-ink": {
    title: "متن بازی و Ink زنده",
    caption:
      "مسیرهای شاخه‌ای را کنار متن بیازمایید و ببینید ویرایش‌های Ink بی‌درنگ ترجمه می‌شوند.",
  },
  "showcase-offline-scale": {
    title: "کار آفلاین و دست‌نویس‌های بلند",
    caption:
      "در یک دست‌نویس بلند آفلاین شوید، به نوشتن ادامه دهید و پس از بازگشت اتصال ادغام کنید.",
  },
  "showcase-commands-themes": {
    title: "فرمان‌ها و ۲۴ پوسته",
    caption:
      "پوسته‌های استودیو و فرمان‌ها را بیازمایید بی‌آنکه جای یک سطرشکن جابه‌جا شود.",
  },
} as const;

const SHOWCASE_CAPTIONS: Readonly<Record<string, string>> = {
  "showcase-true-pages:intro": SHOWCASE_CHAPTERS["showcase-true-pages"].caption,
  "truePages.typing": "Sam در حال نوشتن…",
  "truePages.autocomplete": "تکمیل خودکار: LILY",
  "truePages.cards": "صحنه‌ها: کارت‌ها",

  "showcase-organise-studio:intro":
    SHOWCASE_CHAPTERS["showcase-organise-studio"].caption,
  "organise.folders": "پوشه‌های تودرتو: \u2066Scripted › Features\u2069",
  "organise.moved": "انتقال The Lamp Room به Features",
  "organise.favourites": "برگزیده‌ها در میان پروژه‌ها و متن‌ها",
  "organise.private": "پیش‌نویس‌های خصوصی روی میز کار شما می‌مانند",
  "organise.search": "جست‌وجو در فضای کاری: Harbour",
  "organise.trash": "زباله‌دان · قابل بازگردانی تا ۳۰ روز",

  "showcase-writers-room:intro":
    SHOWCASE_CHAPTERS["showcase-writers-room"].caption,
  "writersRoom.writers": "۵ نویسنده در حال نوشتن",
  "writersRoom.alternates": "آزمودن پیشنهاد جایگزین Sam",
  "writersRoom.comment": "دیدگاه بسته شد",
  "writersRoom.caret": "همکار زنده در صحنهٔ ۶",

  "showcase-series-board:intro":
    SHOWCASE_CHAPTERS["showcase-series-board"].caption,
  "seriesBoard.filter": "فیلترشده: \u2066C — Finn\u2069",
  "seriesBoard.peek": "خواندن \u2066204\u2069 · صحنهٔ ۱۱",
  "seriesBoard.card": "کارت افزوده شد: \u2066C — Finn · 205\u2069",
  "seriesBoard.outline": "گشودن طرح کلی \u2066206 · The Bar\u2069",

  "showcase-locked-pages:intro":
    SHOWCASE_CHAPTERS["showcase-locked-pages"].caption,
  "lockedPages.lock": "صفحهٔ ۱۸ قفل شد",
  "lockedPages.revising": "Priya در حال بازنگری…",
  "lockedPages.overflow": "سرریز به \u206618A\u2069 · صورتی",
  "lockedPages.preflight": "پخش نسخهٔ صورتی · بررسی‌های پیش از ارسال",

  "showcase-history-diffs:intro":
    SHOWCASE_CHAPTERS["showcase-history-diffs"].caption,
  "historyDiffs.baseline": "از: پیش‌نویس فیلم‌برداری",
  "historyDiffs.sideBySide": "در کنار هم",
  "historyDiffs.author": "فیلترشده: Sam Okafor",

  "showcase-book-studio:intro":
    SHOWCASE_CHAPTERS["showcase-book-studio"].caption,
  "bookStudio.engine": "صفحه‌آرایی کتاب · موتور ۳",
  "bookStudio.trim": "قطع: \u20666×9″\u2069",
  "bookStudio.footnotes": "پاورقی [۲] · Captain Mara Kerr",
  "bookStudio.spread": "چیدمان: دوصفحه‌ای روبه‌رو",

  "showcase-broadcast-prompter:intro":
    SHOWCASE_CHAPTERS["showcase-broadcast-prompter"].caption,
  "broadcast.timing": "زمان پخش \u2066+0:15\u2069",
  "broadcast.sent": "\u206607\u2069 روی پرامپتر",
  "broadcast.control": "اپراتور پرامپتر فعال",
  "broadcast.prompter": "پرامپتر · پیمایش زنده",

  "showcase-game-ink:intro": SHOWCASE_CHAPTERS["showcase-game-ink"].caption,
  "gameInk.gameChoice": "پرچم: \u2066finn_found\u2069",
  "gameInk.inkChoice": "انتخاب · \u2066trust = 1\u2069",
  "gameInk.recompile": "به‌روز است",
  "gameInk.knots": "طرح کلی گره‌ها",

  "showcase-offline-scale:intro":
    SHOWCASE_CHAPTERS["showcase-offline-scale"].caption,
  "offlineScale.offline": "آفلاین · روی این دستگاه",
  "offlineScale.timings": "ذخیره شد · ۱ در انتظار",
  "offlineScale.synced": "دوباره آنلاین · همگام",

  "showcase-commands-themes:intro":
    SHOWCASE_CHAPTERS["showcase-commands-themes"].caption,
  "commandsThemes.palette": "فرمان‌ها · پوستهٔ برنامه",
  "commandsThemes.themes": "پوسته: جلد پارچه‌ای",
  "commandsThemes.dark": "صفحه‌شکن‌ها بی‌تغییر ماندند",
  "commandsThemes.gem": "ویترین کلکسیون",
  "commandsThemes.finale":
    "تور به پایان رسید — همین‌جا به نوشتن ادامه دهید، دوباره آغاز کنید یا فضای کاری تازه بسازید.",
};

export const FA_SHOWCASE: UiWordTables["showcase"] = Object.freeze({
  startLiveTour: "آغاز تور زنده",
  startLiveTourLabel: (total: number): string =>
    `آغاز تور زندهٔ ${faCount(total)} فصلی`,
  startLiveTourSubtitle:
    "نوشتن زنده، پوشه‌های استودیو، اتاق نویسندگان، چیدمان‌ها، پخش زنده، Ink و ۲۴ پوسته را ببینید.",
  idlePill: (total: number): string => `تور · ۰/${faCount(total)}`,
  startTour: "آغاز تور",
  startTourLabel: "آغاز تور زنده از فصل ۱",
  chooseChapter: "انتخاب فصل",
  chooseChapterOf: (n: number, total: number): string =>
    `انتخاب فصل (${faCount(n)} از ${faCount(total)})`,
  chapterPill: (index: number, total: number, title: string): string =>
    `\u2066${String(index + 1).padStart(2, "0")}/${String(total).padStart(2, "0")}\u2069 · ${title}`,
  prev: "قبلی",
  prevLabel: "فصل قبلی",
  next: "بعدی",
  nextLabel: "فصل بعدی",
  restart: "آغاز دوباره",
  restartLabel: "آغاز دوبارهٔ تور از فصل ۱",
  pause: "مکث",
  pauseLabel: "مکث تور زنده",
  resume: "ادامه",
  resumeLabel: "ادامهٔ تور زنده",
  replay: "پخش دوباره",
  replayLabel: "پخش دوبارهٔ این فصل",
  hide: "پنهان کردن",
  tourLandmark: "تور آزمایشی",
  liveTourHeading: "تور زنده",
  replayChapter: "پخش دوبارهٔ این فصل",
  allChecks: (total: number): string =>
    `همهٔ بررسی‌های تور (${faCount(total)})…`,
  allChecksLabel: (total: number): string =>
    `باز کردن همهٔ بررسی‌های تور (${faCount(total)})`,
  acts: {
    craft: "نگارش و اتاق",
    formats: "قالب‌ها و پخش",
    scale: "مقیاس و استودیو",
  },
  roles: {
    sam: { name: "Sam", role: "نویسنده", chip: "Sam · نویسنده" },
    dana: {
      name: "Dana",
      role: "سرپرست نویسندگان",
      chip: "Dana · سرپرست نویسندگان",
    },
    priya: {
      name: "Priya",
      role: "هماهنگ‌کنندهٔ تولید",
      chip: "Priya · هماهنگ‌کنندهٔ تولید",
    },
    ana: { name: "Ana", role: "تهیه‌کننده", chip: "Ana · تهیه‌کننده" },
    leo: { name: "Leo", role: "مدیر اجرایی", chip: "Leo · مدیر اجرایی" },
    you: { name: "شما", role: "این دستگاه", chip: "شما · این دستگاه" },
  },
  personChipLabel: (fullName: string): string =>
    `واردشده با نام ${iso(fullName)} — تغییر شخص`,
  idleHint: "آزادانه بگردید — هر زمان خواستید تور زنده را آغاز کنید.",
  popupBlocked:
    "اجازهٔ پنجره‌های بازشو را برای پنجرهٔ دوم بدهید یا آن را در زبانهٔ تازه‌ای باز کنید.",
  serverStopped:
    "سرور متوقف است — نوشته‌های شما روی همین دستگاه محفوظ می‌ماند.",
  startServer: "روشن کردن سرور",
  offlineLocal: "آفلاین — روی این دستگاه ذخیره شده است.",
  pausedYourTurn: "متوقف — نوبت شماست",
  settled: "زنده — همین‌جا بیازمایید یا «بعدی» را بزنید.",
  heavyPreparing:
    "کتاب (۲۹۱ صفحه) هم‌اکنون آماده است — کتاب ۲٬۰۰۰ صفحه‌ای در پس‌زمینه آماده می‌شود.",
  heavyReady: "کتاب بلند (۲٬۰۰۰ صفحه) آماده است.",
  openHeavyBook: "باز کردن کتاب بلند (۲٬۰۰۰ صفحه)",
  curtainCall:
    "تور به پایان رسید — همین‌جا به نوشتن ادامه دهید، دوباره آغاز کنید یا فضای کاری تازه بسازید.",
  cleanWorkspace: "فضای کاری تازه",
  startCleanWorkspace: "شروع با فضای کاری تازه",
  startCleanWorkspaceLabel: "بستن نمونه و تور و باز کردن میز کار شما",
  chapters: SHOWCASE_CHAPTERS,
  captions: SHOWCASE_CAPTIONS,
  controls: {
    trigger: "کنترل‌ها",
    triggerLabel: "کنترل‌های زنده",
    themeHeading: "پوسته و حالت",
    themeLight: "روشن",
    themeDark: "تاریک",
    paletteStudio: "استودیو",
    paletteClothbound: "جلد پارچه‌ای",
    paletteNightfreq: "فرکانس شب",
    allPalettes: "همه (۲۴)…",
    themeHint: "فقط برای شما — هر همکار پوستهٔ خود را حفظ می‌کند.",
    playback: "پخش",
    speedSlow: "0.75×",
    speedNormal: "1×",
    speedFast: "1.5×",
    autoAdvance: "رفتن خودکار به فصل بعدی",
    playbackHint: "سرعت تور زنده را تنظیم می‌کند.",
    openSecondWindow: (name: string): string =>
      `باز کردن پنجرهٔ دوم با نام ${iso(name)}`,
    copyLink: "کپی پیوند",
    copiedLink: "کپی شد",
    copySecondWindowLinkLabel: (name: string): string =>
      `کپی پیوند برای باز کردن با نام ${iso(name)} در پنجرهٔ ناشناس یا مرورگر دیگر`,
    secondWindowSessionHint:
      "در نشست زبانهٔ جداگانه‌ای باز می‌شود، یا پیوند را برای پنجرهٔ ناشناس یا مرورگر دیگر کپی کنید.",
    writersQuickIdle: "نویسندگان",
    writersQuickActive: (count: number): string =>
      `${faCount(count)} در حال نوشتن`,
    writersNonScript: "نویسندگان زنده روی متن‌های باز اعمال می‌شوند.",
    jumpToWritersRoom: "رفتن به فصل ۳: اتاق نویسندگان",
    cleanWorkspaceHint:
      "نمونه و تور را پنهان می‌کند و میز کار شما را باز می‌کند.",
  },
  feedback: {
    offline: (hasWriters: boolean): string =>
      hasWriters
        ? "آفلاین — تغییرات روی همین دستگاه محفوظ است؛ نویسندگان دورکار موقتاً متوقف شدند."
        : "آفلاین — تغییرات روی همین دستگاه محفوظ است.",
    slow: "اتصال کند — تایپ روی همین دستگاه روان می‌ماند در حالی که همگام‌سازی کمی با تأخیر انجام می‌شود.",
    online: "دوباره آنلاین — تغییرات در انتظار به‌آرامی ادغام شدند.",
    writersJoined: (count: number): string =>
      faBranched(count, {
        zero: "۰ نویسنده به این متن پیوست",
        one: "یک نویسنده به این متن پیوست — حرکت مکان‌نمایش را ببینید در حالی که تایپ شما روان می‌ماند.",
        other: (c) =>
          `${c} نویسنده به این متن پیوستند — حرکت مکان‌نماها را ببینید در حالی که تایپ شما روان می‌ماند.`,
      }),
    writersStopped: "نویسندگان تور آزمایشی متوقف شدند.",
    serverStopped:
      "سرور متوقف شد — هیچ تغییر همگامی از دست نرفت؛ روی همین دستگاه به نوشتن ادامه دهید.",
    serverRunning:
      "سرور دوباره روشن شد — این پنجره در حال اتصال دوباره و همگام‌سازی تغییرات در انتظار است.",
    secondWindow: (name: string): string =>
      `پنجرهٔ دوم با نام ${iso(name)} باز شد — ادغام تغییرات را در کنار هم ببینید.`,
    theme: (palette: string, polarity: string): string =>
      `پوسته به ${iso(palette)} (${polarity}) تغییر کرد — فقط برای شما، و صفحه‌شکن‌ها ثابت می‌مانند.`,
    speed: (label: string): string => `سرعت تور روی ${iso(label)} تنظیم شد.`,
    autoAdvance: (on: boolean): string =>
      on
        ? "رفتن خودکار روشن شد — فصل‌ها به‌طور خودکار پیش می‌روند."
        : "رفتن خودکار خاموش شد.",
    resetting:
      "در حال بازنشانی نمونه… هر فضای کاری به حالت آغازین خود برمی‌گردد.",
  },
  sr: {
    popupBlocked:
      "پنجرهٔ بازشو مسدود شد. از «باز کردن در زبانهٔ جدید» استفاده کنید.",
    serverStopped:
      "سرور متوقف شد. نوشته‌های شما روی همین دستگاه محفوظ می‌ماند.",
    offline: "آفلاین. تغییرات روی همین دستگاه محفوظ است.",
    yourTurn: "تور متوقف شد. میز کار در اختیار شماست.",
    settled: "فصل به پایان رسید. همین‌جا بیازمایید یا «بعدی» را بزنید.",
    heavyPreparing:
      "کتاب (۲۹۱ صفحه) باز است در حالی که کتاب بلند (۲٬۰۰۰ صفحه) در پس‌زمینه آماده می‌شود.",
    heavyReady: "کتاب بلند (۲٬۰۰۰ صفحه) آمادهٔ باز کردن است.",
    curtainCall:
      "تور به پایان رسید. به نوشتن ادامه دهید، دوباره آغاز کنید یا فضای کاری تازه بسازید.",
  },
  connectionToggle: {
    onlineLabel: "آنلاین — برای رفتن به حالت آفلاین کلیک کنید",
    offlineLabel: "آفلاین — برای بازگشت به حالت آنلاین کلیک کنید",
    slowLabel: "کند — برای بازگشت به حالت آنلاین کلیک کنید",
    onlineHint: "هم‌اکنون آنلاین — برای رفتن به حالت آفلاین کلیک کنید.",
    offlineHint: "هم‌اکنون آفلاین — برای بازگشت به حالت آنلاین کلیک کنید.",
    slowHint: "اتصال کند — برای بازگشت به حالت آنلاین کلیک کنید.",
  },
  spotlight: {
    putCaret: "مکان‌نما را اینجا بگذارید",
    typeHere: "اینجا بنویسید",
    toggleHere: "اینجا تغییر دهید",
    lookHere: "اینجا را ببینید",
    clickHere: "اینجا کلیک کنید",
    typing: (sample: string): string => `در حال نوشتن ${iso(sample)}…`,
    clicking: (label: string): string => `در حال کلیک روی ${iso(label)}`,
    selecting: (sample: string): string => `در حال انتخاب ${iso(sample)}`,
    toggling: (on: boolean): string =>
      on ? "در حال روشن کردن" : "در حال خاموش کردن",
    movingTo: (dest: string): string => `در حال رفتن به ${iso(dest)}`,
    editingHere: "در حال ویرایش اینجا",
  },
});
