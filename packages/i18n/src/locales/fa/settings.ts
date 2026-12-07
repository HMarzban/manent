// Native Persian (fa) overlay for all 47 Manent settings.
import type { SettingOverlay } from "../../types.ts";

const COLOUR_ORDER_CHOICES: Readonly<Record<string, string>> = Object.freeze({
  standard:
    "سفید ← آبی ← صورتی ← زرد ← سبز ← طلایی ← نخودی ← مرجانی ← آلبالویی",
  extended:
    "سفید ← آبی ← صورتی ← زرد ← سبز ← طلایی ← نخودی ← مرجانی ← آلبالویی ← خاکی",
});

const DATE_FORMAT_CHOICES: Readonly<Record<string, string>> = Object.freeze({
  day_month_year: "۱۷ نوامبر ۲۰۲۶",
  month_day_year: "نوامبر ۱۷، ۲۰۲۶",
  iso: "2026-11-17",
});

const NUMBERING_CHOICES: Readonly<Record<string, string>> = Object.freeze({
  suffix: "12A",
  prefix: "A12",
});

export const FA_SETTINGS: Readonly<Record<string, SettingOverlay>> =
  Object.freeze({
    "writing.enterAfterDialogue": {
      label: "پس از دیالوگ، کلید Enter آغازگر این عنصر باشد",
      choices: { action: "توضیح صحنه", character: "شخصیت" },
      keywords: ["دیالوگ", "توضیح صحنه", "شخصیت"],
    },
    "writing.typewriterScrolling": {
      label: "پیمایش ماشین‌تحریر",
      description: "سطری را که می‌نویسید در ارتفاع ثابتی از پنجره نگه می‌دارد.",
      keywords: ["ماشین‌تحریر", "پیمایش", "تمرکز"],
    },
    "writing.checkSpelling": {
      label: "بررسی املا هنگام نوشتن",
      description:
        "زیر غلط‌های املایی و نام‌های نزدیک به نام‌های پروژه خط می‌کشد. بررسی‌ها همچنان همهٔ موارد را پیش از ارسال فهرست می‌کند.",
      keywords: ["املا", "غلط املایی", "بررسی املا"],
    },
    "writing.showCursors": {
      label: "نمایش مکان‌نمای دیگران",
      description:
        "در حالت خاموش، مکان‌نما و برچسب نام دیگران پنهان می‌شود. نمایهٔ حاشیه باقی می‌ماند و دیگران همچنان مکان‌نمای شما را می‌بینند.",
      keywords: ["مکان‌نما", "همکاران", "حضور"],
    },
    "writing.announce": {
      label: "اعلام صوتی هنگام نوشتن",
      description:
        "برای صفحه‌خوان‌ها. فرمان «کجا هستم؟» در هر حالتی با درخواست شما همه‌چیز را می‌خواند.",
      choices: {
        elements: "تغییر عنصرها",
        elements_pages: "تغییر عنصرها و آغاز صفحه‌ها",
        elements_pages_people:
          "تغییر عنصرها، آغاز صفحه‌ها و ورود یا خروج افراد",
      },
      keywords: ["دسترسی‌پذیری", "صفحه‌خوان", "اعلام صوتی"],
    },
    "appearance.theme": {
      label: "حالت",
      choices: { system: "سیستم", light: "روشن", dark: "تاریک" },
      keywords: ["حالت شب", "روشن", "تاریک", "تم"],
    },
    "appearance.palette": {
      label: "پوستهٔ برنامه",
      description:
        "تنظیم‌شده برای نشست‌های طولانی نگارش: سطوح کم‌خیرگی و کنتراست یکنواخت.",
      noun: "پوستهٔ برنامه",
      keywords: ["پوسته", "پالت", "رنگ‌ها", "استودیو", "تم"],
    },
    "appearance.whitePage": {
      label: "صفحهٔ سفید در حالت تاریک",
      keywords: ["برگه سفید", "صفحه سفید", "تاریک"],
    },
    "appearance.gems": {
      label: "نشان‌های پنهان پوسته",
      description: "نشان‌های کلکسیونی آرام و زمزمه‌های ادبی هر ژانر.",
      keywords: ["نشان‌ها", "آیکون‌ها", "زمزمه‌ها", "ویترین کلکسیون"],
    },
    "appearance.autoByFormat": {
      label: "هماهنگی با قالب هر پروژه",
      description:
        "پوسته را به‌طور خودکار متناسب با نوع متنی که باز می‌کنید تغییر می‌دهد.",
      keywords: ["قالب", "خودکار", "پروژه", "پوسته"],
    },
    "appearance.formatPalettes": {
      label: "پوسته برای هر قالب",
      keywords: ["قالب", "پوسته", "پالت"],
    },
    "appearance.projectPalettes": {
      label: "پوسته‌های شخصی پروژه",
      keywords: ["پروژه", "شخصی‌سازی", "پوسته"],
    },
    "appearance.language": {
      label: "زبان رابط کاربری",
      description:
        "زبان منوها، کنترل‌ها و تاریخ‌ها. متن نوشته‌های شما را تغییر نمی‌دهد.",
      noun: "زبان رابط کاربری",
      choices: {
        system: "سیستم",
        en: "English",
        ar: "عربی",
        fr: "Français",
        es: "Español",
        fa: "فارسی",
      },
      keywords: [
        "زبان",
        "فارسی",
        "انگلیسی",
        "عربی",
        "فرانسوی",
        "اسپانیایی",
        "language",
        "locale",
        "persian",
        "farsi",
        "english",
        "arabic",
        "french",
        "spanish",
      ],
    },
    "appearance.calendar": {
      label: "تقویم",
      description:
        "تقویمی که برای نمایش تاریخ‌ها در سراسر Manent به‌کار می‌رود. متن نوشته‌های شما را تغییر نمی‌دهد.",
      noun: "تقویم",
      choices: {
        auto: "خودکار",
        gregory: "میلادی",
        persian: "خورشیدی",
        "islamic-umalqura": "قمری",
      },
      keywords: [
        "تقویم",
        "تاریخ",
        "خورشیدی",
        "شمسی",
        "جلالی",
        "میلادی",
        "قمری",
        "هجری",
        "calendar",
        "jalali",
        "shamsi",
        "hijri",
        "gregorian",
      ],
    },
    "device.interfaceSize": {
      label: "اندازهٔ رابط کاربری",
      description:
        "متن و کنترل‌های پیرامون صفحه. بزرگ‌نمایی خود صفحه در منوی نمایش است.",
      choices: {
        "100": "۱۰۰٪",
        "125": "۱۲۵٪",
        "150": "۱۵۰٪",
        "200": "۲۰۰٪",
      },
      keywords: ["اندازه", "بزرگ‌نمایی", "رابط کاربری"],
    },
    "script.format": {
      label: "قالب",
      noun: "قالب",
      choices: {
        screenplay: "فیلم‌نامه",
        multicam: "چنددوربینه",
        animation: "انیمیشن",
        variety: "برنامهٔ ترکیبی",
        game: "متن بازی",
        ink: "Ink",
        manuscript: "دست‌نویس",
        stage_play: "نمایش‌نامه",
      },
      keywords: [
        "قالب",
        "فیلم‌نامه",
        "دست‌نویس",
        "نمایش‌نامه",
        "برنامه ترکیبی",
      ],
    },
    "script.paper": {
      label: "کاغذ",
      noun: "اندازهٔ کاغذ",
      choices: {
        letter: "US Letter",
        a4: "A4",
        trade_5x8: "قطع 5×8″",
        trade_5_5x8_5: "قطع 5.5×8.5″",
        trade_6x9: "قطع 6×9″",
      },
      keywords: ["کاغذ", "اندازه کاغذ", "قطع", "A4", "Letter"],
    },
    "script.direction": {
      label: "جهت متن",
      description:
        "سمتی که بندها در این متن از آن آغاز می‌شوند. گزینهٔ خودکار از زبان متن پیروی می‌کند.",
      noun: "جهت متن",
      choices: {
        ltr: "چپ به راست",
        rtl: "راست به چپ",
        auto: "خودکار",
      },
      keywords: [
        "جهت",
        "جهت متن",
        "راست به چپ",
        "چپ به راست",
        "فارسی",
        "rtl",
        "ltr",
        "direction",
      ],
    },
    "script.moresAtBreaks": {
      label: "نشانه‌های (MORE) و (CONT'D) در صفحه‌شکن‌ها",
      noun: "نشانه‌های (MORE) و (CONT'D) در صفحه‌شکن‌ها",
    },
    "script.sameSpeakerContd": {
      label: "نشانهٔ (CONT'D) برای همان گوینده",
      noun: "نشانهٔ (CONT'D) برای همان گوینده",
    },
    "script.sceneContinued": {
      label: "نشانهٔ CONTINUED برای صحنه‌ها",
      noun: "نشانهٔ CONTINUED برای صحنه‌ها",
    },
    "script.numbering": {
      label: "شیوهٔ شماره‌گذاری",
      noun: "شیوهٔ شماره‌گذاری",
      choices: NUMBERING_CHOICES,
    },
    "script.colourOrder": {
      label: "ترتیب رنگ‌ها",
      noun: "ترتیب رنگ‌ها",
      choices: COLOUR_ORDER_CHOICES,
    },
    "script.lineSpacing": {
      label: "فاصلهٔ سطرها",
      noun: "فاصلهٔ سطرها",
      choices: { double: "دوبرابر", single: "تک" },
      keywords: ["فاصله سطر", "تک", "دوبرابر"],
    },
    "script.mirrorMargins": {
      label: "حاشیه‌های چپ و راست",
      noun: "حاشیه‌های چپ و راست",
      keywords: ["حاشیه", "صحافی", "کتاب", "صفحه‌های روبه‌رو"],
    },
    "script.rectoChapters": {
      label: "آغاز فصل‌ها در صفحه‌های فرد",
      description: "پیش از هر فصلی که در سمت چپ بیفتد، یک صفحهٔ خالی می‌افزاید",
      noun: "آغاز صفحه‌های فصل",
      keywords: ["فصل", "صفحه فرد", "کتاب"],
    },
    "script.includeToc": {
      label: "فهرست مطالب",
      description: "هنگام خروجی گرفتن، پیش از فصل اول صفحهٔ فهرست می‌افزاید",
      noun: "فهرست مطالب",
      keywords: ["فهرست", "فهرست مطالب", "فصل‌ها", "کتاب"],
    },
    "script.tocSubheadings": {
      label: "گنجاندن زیرعنوان‌ها در فهرست مطالب",
      noun: "زیرعنوان‌ها در فهرست مطالب",
      keywords: ["فهرست", "زیرعنوان", "کتاب"],
    },
    "script.linesPerPage": {
      label: "سطرها در هر صفحه",
      noun: "سطرها در هر صفحه",
      keywords: ["سطرها", "طول صفحه"],
    },
    "script.sceneNumbers": {
      label: "نمایش شمارهٔ صحنه‌ها",
      noun: "شمارهٔ صحنه‌ها",
      choices: {
        none: "هیچ",
        left: "چپ",
        right: "راست",
        both: "چپ و راست",
      },
      keywords: ["شماره صحنه", "شماره‌گذاری صحنه‌ها"],
    },
    "script.engineVersion": {
      label: "موتور چیدمان",
      noun: "موتور چیدمان",
    },
    "script.header": { label: "سرصفحه", noun: "سرصفحه" },
    "script.footer": { label: "پاصفحه", noun: "پاصفحه" },
    "script.dateFormat": {
      label: "قالب تاریخ",
      noun: "قالب تاریخ",
      choices: DATE_FORMAT_CHOICES,
    },
    "script.style": { label: "سبک عنصرها", noun: "سبک عنصرها" },
    "project.template": {
      label: "الگو",
      noun: "الگو",
      choices: {
        screenplay: "فیلم‌نامه",
        drama: "درام",
        single_camera: "تک‌دوربینه",
        multi_camera: "چنددوربینه",
        animation: "انیمیشن",
        variety: "برنامهٔ ترکیبی",
        news: "اخبار",
        podcast: "پادکست",
        manuscript: "دست‌نویس",
        game: "متن بازی",
        stage_play: "نمایش‌نامه",
        custom: "سفارشی",
      },
    },
    "project.style": { label: "سبک عنصرها", noun: "سبک عنصرها" },
    "project.titlePage": { label: "صفحهٔ عنوان", noun: "صفحهٔ عنوان" },
    "project.header": { label: "سرصفحه", noun: "سرصفحه" },
    "project.footer": { label: "پاصفحه", noun: "پاصفحه" },
    "project.acts": {
      label: "ساختار پرده‌ها",
      noun: "ساختار پرده‌ها",
    },
    "project.numbering": {
      label: "شیوهٔ شماره‌گذاری",
      noun: "شیوهٔ شماره‌گذاری",
      choices: NUMBERING_CHOICES,
    },
    "project.colourOrder": {
      label: "ترتیب رنگ‌ها",
      noun: "ترتیب رنگ‌ها",
      choices: COLOUR_ORDER_CHOICES,
    },
    "project.targetPages": { label: "طول هدف", noun: "طول هدف" },
    "project.dateFormat": {
      label: "قالب تاریخ",
      noun: "قالب تاریخ",
      choices: DATE_FORMAT_CHOICES,
    },
    "project.ladder": {
      label: "رده‌بندی پیش‌نویس‌ها",
      noun: "رده‌بندی پیش‌نویس‌ها",
    },
    "project.readRate": {
      label: "نرخ خوانش",
      description: "تعداد نویسه در ثانیه برای زمان‌سنجی متن‌های ترکیبی.",
      noun: "نرخ خوانش",
      keywords: ["سرعت خواندن", "زمان‌سنجی", "پرامپتر"],
    },
  });
