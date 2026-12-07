// Project 1 (Film Screenplay): «ایستگاه آخر باران» — Tehran Lalehzar cinema archive story.
import type { LocaleBlockSpec, LocaleProjectSpec } from "../types.ts";

const FILM_BLOCKS: readonly LocaleBlockSpec[] = Object.freeze([
  {
    element: "scene_heading",
    text: "داخلی. آپاراتخانهٔ سینما خورشید - شب",
  },
  {
    element: "action",
    text: "صدای باران پاییزی از نورگیر سقفی می‌پیچد. اتاق کوچک پر از قوطی‌های فلزی فیلم و یادداشت‌های چسبانده‌شده به دیوار است.",
  },
  {
    element: "action",
    text: "فرهاد کاظمی (۶۲)، آپاراتچی بازنشسته، با دستکش نخی حلقهٔ ۳۵ میلی‌متری را زیر نور چراغ میز بازبینی می‌چرخاند.",
  },
  { element: "character", text: "فرهاد" },
  { element: "parenthetical", text: "(زیر لب، حین بررسی لبه‌های فیلم)" },
  {
    element: "dialogue",
    text: "فریم آخرش سالم مانده. فقط باید رطوبتش گرفته شود.",
  },
  {
    element: "action",
    text: "درِ آهنی آهسته باز می‌شود. مهتاب شریفی (۳۰)، آرشیویست فیلم‌خانه، با بارانی خیس و جعبه‌ای برزنتی وارد می‌شود.",
  },
  { element: "character", text: "مهتاب" },
  {
    element: "dialogue",
    text: "آقا فرهاد، گفتند کلید اینجا را فردا صبح تحویل می‌گیرند. حلقهٔ چهارم را پیدا کردید؟",
  },
  { element: "character", text: "فرهاد" },
  {
    element: "dialogue",
    text: "عجله نکن. این حلقه را با عجله نبند، نیمی از صدای قدیم لاله‌زار توی همین نوار مانده.",
  },
  { element: "character", text: "مهتاب" },
  {
    element: "dialogue",
    text: "اگر تا پیش از ساعت شش نرسد به آرشیو، معلوم نیست این قوطی‌ها سر از کجا درمی‌آورند.",
  },
  {
    element: "scene_heading",
    text: "خارجی. خیابان لاله‌زار - شب",
  },
  {
    element: "action",
    text: "باران آرام گرفته و نور چراغ‌های سردر سینماهای قدیمی روی آسفالت خیس می‌لرزد. فرهاد و مهتاب کنار دکهٔ روزنامه‌فروشی می‌ایستند.",
  },
  { element: "character", text: "فرهاد" },
  {
    element: "dialogue",
    text: "چهل سال هر شب همین پیاده‌رو را تا ایستگاه قطار پیاده رفته‌ام.",
  },
  { element: "character", text: "مهتاب" },
  { element: "parenthetical", text: "(جعبهٔ فیلم را محکم‌تر بغل می‌گیرد)" },
  {
    element: "dialogue",
    text: "پس راه میان‌برش را هم خودتان بهتر بلد هستید.",
  },
  {
    element: "scene_heading",
    text: "داخلی. ایستگاه راه‌آهن تهران، سکوی چهار - سپیده‌دم",
  },
  {
    element: "action",
    text: "بخار چای از سماور بوفه در هوای سرد صبح می‌پیچد. قطار شمال آهسته وارد سکو می‌شود. فرهاد کلید برنجی آپاراتخانه را روی نیمکت می‌گذارد و به ساعت دیواری نگاه می‌کند.",
  },
  { element: "character", text: "فرهاد" },
  {
    element: "dialogue",
    text: "کلید بایگانی را فقط به کسی می‌دهم که بلد باشد پیش از حرف زدن، خوب گوش بدهد.",
  },
  { element: "character", text: "مهتاب" },
  {
    element: "dialogue",
    text: "قول می‌دهم اولین نمایشش را با حضور خودتان بگذاریم.",
  },
  { element: "transition", text: "برش به:" },
]);

export const FA_FILM_PROJECT: LocaleProjectSpec =
  Object.freeze<LocaleProjectSpec>({
    slug: "istgah-e-baran",
    title: "ایستگاه آخر باران",
    kind: "film",
    createdByUserId: "dana",
    createdAt: "D−12 10:00",
    names: [
      { kind: "character", name: "فرهاد کاظمی" },
      { kind: "character", name: "مهتاب شریفی" },
      { kind: "set", name: "آپاراتخانهٔ سینما خورشید" },
      { kind: "set", name: "خیابان لاله‌زار" },
      { kind: "set", name: "سکوی چهار راه‌آهن تهران" },
      { kind: "term", name: "حلقهٔ ۳۵ میلی‌متری" },
      { kind: "term", name: "آرشیو فیلم‌خانه" },
    ],
    docs: [
      {
        suffix: "script",
        title: "ایستگاه آخر باران",
        kind: "script",
        format: "screenplay",
        authorUserId: "dana",
        createdAt: "D−12 10:15",
        direction: "rtl",
        titlePage: {
          title: "ایستگاه آخر باران",
          credit: "فیلمنامه از",
          authors: "Dana Reyes و Sam Okafor",
          draft: "پیش‌نویس نخست · بازنگری آبی",
          contact: "استودیو نگارش",
        },
        blocks: FILM_BLOCKS,
        drafts: [
          {
            name: "پیش‌نویس نخست",
            userId: "dana",
            at: "D−6 11:00",
          },
        ],
        revisionEdits: [
          {
            userId: "priya",
            at: "D−4 15:20",
            find: "همین پیاده‌رو را تا ایستگاه قطار پیاده رفته‌ام.",
            replace:
              "همین پیاده‌رو را زیر باران تا ایستگاه راه‌آهن پیاده رفته‌ام.",
          },
        ],
        comments: [
          {
            userId: "leo",
            at: "D−3 14:15",
            quote: "نیمی از صدای قدیم لاله‌زار توی همین نوار مانده.",
            body: "ریتم گفت‌وگو در آپاراتخانه بسیار زنده و ملموس است؛ مکث کوتاه فرهاد پیش از این جمله را حفظ کنید.",
            replies: [
              {
                userId: "dana",
                at: "D−3 16:00",
                body: "حتماً، در نسخهٔ آبی همین مکث را نگه می‌داریم.",
              },
            ],
          },
        ],
        notes: [
          {
            userId: "sam",
            at: "D−2 11:30",
            quote: "داخلی. ایستگاه راه‌آهن تهران، سکوی چهار - سپیده‌دم",
            text: "زمان‌بندی ورود قطار صبح به سکوی چهار با مشاور راه‌آهن هماهنگ شود.",
          },
        ],
        alternates: [
          {
            userId: "sam",
            at: "D−1 17:10",
            quote: "قول می‌دهم اولین نمایشش را با حضور خودتان بگذاریم.",
            text: "قول می‌دهم پردهٔ اول نمایش را خودتان روشن کنید.",
            pitched: true,
          },
        ],
      },
    ],
  });
