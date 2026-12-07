// Project 3 (Live News Broadcast): «بخش خبری ساعت ۲۱» — Solar Hijri air date, lower thirds and RTL Prompter.
import type {
  LocaleBlockSpec,
  LocaleProjectSpec,
  LocaleRundownRowSpec,
} from "../types.ts";

const STORY_01_BLOCKS: readonly LocaleBlockSpec[] = Object.freeze([
  { element: "slug", text: "۰۱ قطار برقی حومه · آغاز بهره‌برداری" },
  {
    element: "bracket",
    text: "[آرش · CAM 1 · زیرنویس: آغاز حرکت آزمایشی قطار برقی تهران و کرج]",
  },
  { element: "character", text: "آرش" },
  {
    element: "dialogue",
    text: "با سلام و شب‌به‌خیر. از بامداد امروز، حرکت آزمایشی رام‌های تازهٔ قطار برقی در مسیر حومه‌ای تهران به کرج با حضور کارشناسان فنی آغاز شد.",
  },
  {
    element: "bracket",
    text: "[VO: حرکت قطار از ایستگاه غرب و عبور از خط تازه T=0:16]",
  },
  { element: "character", text: "آرش (نریشن)" },
  {
    element: "dialogue",
    text: "به گفتهٔ مدیران طرح، فاصلهٔ حرکت قطارها در ساعت‌های شلوغ صبح و عصر به دوازده دقیقه کاهش می‌یابد و ظرفیت جابه‌جایی روزانه سی درصد بیشتر می‌شود.",
  },
  {
    element: "graphic",
    text: "مهندس بابک رضایی · سخنگوی راه‌آهن حومه",
    graphic: Object.freeze({
      kind: "lower_third",
      label: "زیرنویس معرفی",
      heightLines: 4,
      alt: "معرفی سخنگوی راه‌آهن حومه در گزارش ایستگاه مرکزی کرج",
    }),
  },
  {
    element: "bracket",
    text: "[SOT: مهندس بابک رضایی، ایستگاه مرکزی کرج T=0:17]",
  },
  {
    element: "bracket",
    text: "[OUTCUE: «…مسافران از اول ماه آینده می‌توانند با کارت بلیت شهری سفر کنند.»]",
  },
  { element: "character", text: "آرش" },
  {
    element: "dialogue",
    text: "آزمایش سامانه‌های ایمنی و علائم الکتریکی این خط تا پایان هفته ادامه دارد.",
  },
]);

const STORY_02_BLOCKS: readonly LocaleBlockSpec[] = Object.freeze([
  { element: "slug", text: "۰۲ کتابخانهٔ ملی · نمایشگاه نسخ خطی" },
  {
    element: "bracket",
    text: "[سارا · CAM 2 · زیرنویس: نمایش ۱۲۰ نسخهٔ خطی و چاپ سنگی]",
  },
  { element: "character", text: "سارا" },
  {
    element: "dialogue",
    text: "در کتابخانهٔ ملی ایران، نمایشگاه فصلی نسخه‌های خطی، نقشه‌های کهن و کتاب‌های چاپ سنگی از امروز به روی پژوهشگران و علاقه‌مندان گشوده شد.",
  },
  {
    element: "bracket",
    text: "[VO: تالار نمایشگاه و ورق زدن نسخهٔ مرمت‌شدهٔ نجوم T=0:15]",
  },
  { element: "character", text: "سارا (نریشن)" },
  {
    element: "dialogue",
    text: "در این رویداد که تا پایان آذرماه خورشیدی برپاست، بیش از صدوبیست اثر مرمت‌شده در زمینهٔ جغرافیا، شعر کلاسیک و خوش‌نویسی به نمایش درآمده است.",
  },
  {
    element: "graphic",
    text: "دکتر مریم بهرامی · سرپرست بخش نسخ خطی",
    graphic: Object.freeze({
      kind: "lower_third",
      label: "زیرنویس معرفی",
      heightLines: 4,
      alt: "معرفی سرپرست بخش نسخ خطی کتابخانهٔ ملی ایران",
    }),
  },
  {
    element: "bracket",
    text: "[SOT: دکتر مریم بهرامی، سرپرست بخش نسخ خطی T=0:16]",
  },
  {
    element: "bracket",
    text: "[OUTCUE: «…هدف ما آشنایی نویسندگان جوان با سنت صفحه‌آرایی ایرانی است.»]",
  },
  { element: "character", text: "سارا" },
  {
    element: "dialogue",
    text: "کارگاه‌های مرمت کاغذ و صحافی سنتی نیز عصر هر سه‌شنبه در همین تالار برگزار می‌شود.",
  },
]);

const STORY_03_BLOCKS: readonly LocaleBlockSpec[] = Object.freeze([
  { element: "slug", text: "۰۳ پایان‌بندی · ساعت آفتابی اصفهان" },
  { element: "bracket", text: "[سارا · CAM 1 · بدون زیرنویس]" },
  { element: "character", text: "سارا" },
  {
    element: "dialogue",
    text: "و در پایان بخش خبری امشب، ساعت آفتابی سنگی حیاط کاروانسرای قدیمی بازار اصفهان پس از مرمت دقیق، دوباره هم‌زمان با اذان ظهر سایه انداخت.",
  },
  {
    element: "bracket",
    text: "[VO: خط سایهٔ عقربهٔ برنجی روی سنگ مرمر T=0:13]",
  },
  { element: "character", text: "آرش" },
  {
    element: "dialogue",
    text: "مرمت‌گران می‌گویند دقت این ساعت سه‌صدساله در روزهای آفتابی پاییز هنوز به دو دقیقه می‌رسد.",
  },
  { element: "character", text: "سارا" },
  {
    element: "dialogue",
    text: "همراهی شما را سپاس می‌گوییم. تا بخش خبری فردا، شب بر شما خوش.",
  },
]);

const RUNDOWN_ROWS: readonly LocaleRundownRowSpec[] = Object.freeze([
  { kind: "header", title: "بخش اول · خبرهای روز" },
  {
    kind: "item",
    story: "تیتراژ و سرخط خبرهای ساعت ۲۱",
    presenter: "آرش، سارا",
    type: "استودیو/تصویر",
    durMs: 60_000,
    unnumbered: true,
  },
  {
    kind: "script",
    rowKey: "01",
    docSuffix: "stories/01",
    story: "راه‌اندازی خط تازهٔ قطار برقی حومهٔ تهران و کرج",
    presenter: "آرش / کریمی",
    type: "گزارش + گرافیک",
  },
  {
    kind: "script",
    rowKey: "02",
    docSuffix: "stories/02",
    story: "گشایش نمایشگاه نسخ خطی و چاپ سنگی در کتابخانهٔ ملی",
    presenter: "سارا",
    type: "خبر + گفت‌وگو",
  },
  {
    kind: "item",
    story: "هواشناسی و وضعیت جاده‌های کوهستانی کشور",
    presenter: "نیلوفر راد",
    type: "زنده + نقشه",
    durMs: 150_000,
    unnumbered: true,
  },
  {
    kind: "script",
    rowKey: "03",
    docSuffix: "stories/03",
    story: "پایان‌بندی: ساعت آفتابی سه‌صدسالهٔ بازار قدیم اصفهان تنظیم شد",
    presenter: "آرش، سارا",
    type: "گزارش پایانی",
  },
]);

export const FA_NEWS_PROJECT: LocaleProjectSpec =
  Object.freeze<LocaleProjectSpec>({
    slug: "khabar-21",
    title: "بخش خبری ساعت ۲۱",
    kind: "news",
    createdByUserId: "ana",
    createdAt: "N−4:30",
    docs: [
      {
        suffix: "rundowns/day",
        title: "بخش خبری ساعت ۲۱",
        kind: "rundown",
        format: "variety",
        authorUserId: "ana",
        createdAt: "N−4:10",
        blocks: [],
      },
      {
        suffix: "stories/01",
        title: "۰۱ قطار برقی حومهٔ تهران و کرج",
        kind: "script",
        format: "variety",
        authorUserId: "ana",
        createdAt: "N−3:45",
        direction: "rtl",
        blocks: STORY_01_BLOCKS,
      },
      {
        suffix: "stories/02",
        title: "۰۲ نمایشگاه نسخ خطی کتابخانهٔ ملی",
        kind: "script",
        format: "variety",
        authorUserId: "ana",
        createdAt: "N−3:20",
        direction: "rtl",
        blocks: STORY_02_BLOCKS,
      },
      {
        suffix: "stories/03",
        title: "۰۳ پایان‌بندی: ساعت آفتابی بازار قدیم اصفهان",
        kind: "script",
        format: "variety",
        authorUserId: "ana",
        createdAt: "N−3:00",
        direction: "rtl",
        blocks: STORY_03_BLOCKS,
      },
    ],
    rundown: {
      docSuffix: "rundowns/day",
      createdAt: "N−4:10",
      airDayOffset: 0,
      targetMs: 1_800_000,
      rows: RUNDOWN_ROWS,
      prompterSendRowKeys: ["01", "02"],
      corrections: [
        {
          rowKey: "01",
          sentAt: "N−0:55",
          changedAt: "N−0:38",
          finalPhrase: "به دوازده دقیقه کاهش می‌یابد",
          earlierPhrase: "به پانزده دقیقه کاهش می‌یابد",
        },
      ],
    },
  });
