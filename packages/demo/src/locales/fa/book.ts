// Project 4 (Book Manuscript): «جغرافیای سکوت» — desert caravanserais essays (RTL, zero drop_cap).
import type { LocaleBlockSpec, LocaleProjectSpec } from "../types.ts";

const BOOK_BLOCKS: readonly LocaleBlockSpec[] = Object.freeze([
  {
    element: "chapter",
    text: "فصل اول: کاروانسرای بی‌پنجره",
    targetWords: 600,
  },
  {
    element: "epigraph",
    text: "«مسافر واقعی از اندازهٔ سایهٔ دیوار می‌فهمد تا غروب چقدر مانده است.» (سفرنامهٔ راه کاشان، ۱۳۰۴ خورشیدی)",
  },
  {
    element: "body",
    text: "در حاشیهٔ کویر، زمان را نه با تیک‌تاک ساعت که با جابه‌جایی نور روی ایوان‌ها می‌سنجند. سپیده‌دم هنوز هوا بوی خاک نم‌خورده می‌دهد و طاق‌های آجری سردترین جای زمین‌اند.",
  },
  {
    element: "body",
    text: "وقتی وارد حیاط کاروانسرا می‌شوی، هیاهوی باد بیرون پشت دروازهٔ چوبی جا می‌ماند. معمار قدیم دیوارها را چنان برآورده که سکوت مثل آبی خنک در صحن بنشیند.",
  },
  {
    element: "break",
    text: "* * *",
  },
  {
    element: "quote",
    text: "«پیش از بستن بار قافله، مشعل‌ها را خاموش کنید و یک پیاله از آب‌انبار جنوبی بردارید.» (یادداشت راهبانان رباط مرنجاب)",
    marks: [
      {
        type: "footnote",
        id: "fn-fa-abanbar",
        phrase: "آب‌انبار",
        note: "آب‌انبارهای کویری معمولاً با چهار تا شش بادگیر ساخته می‌شدند تا آب باران و قنات در تابستان خنک بماند.",
      },
    ],
  },
  {
    element: "body",
    text: "ما یادداشت‌برداری را در آبان‌ماه آغاز کردیم؛ با یک متر پارچه‌ای، مداد نرم و دفترچه‌ای که لبه‌هایش هنوز گرد نمک دارد.",
  },
  {
    element: "chapter",
    text: "فصل دوم: صدای آب در کویر",
    targetWords: 750,
  },
  {
    element: "subheading",
    text: "زیر طاق‌های خنک",
  },
  {
    element: "body",
    text: "بیست پله که پایین می‌روی، دمای هوا ناگهان ده درجه افت می‌کند. اینجا بوی آهک کهنه و رطوبت آرام در هم می‌آمیزد و صدای هر قطرهٔ آب در گنبد می‌پیچد.",
  },
]);

export const FA_BOOK_PROJECT: LocaleProjectSpec =
  Object.freeze<LocaleProjectSpec>({
    slug: "joghrafiya-ye-sokut",
    title: "جغرافیای سکوت",
    kind: "book",
    createdByUserId: "dana",
    createdAt: "D−16 10:00",
    names: [
      { kind: "set", name: "کاروانسرای مرنجاب" },
      { kind: "set", name: "آب‌انبار جنوبی" },
      { kind: "set", name: "راه کاشان" },
      { kind: "term", name: "رباط" },
      { kind: "term", name: "بادگیر" },
      { kind: "term", name: "سنگاب" },
    ],
    docs: [
      {
        suffix: "manuscript",
        title: "جغرافیای سکوت",
        kind: "script",
        format: "manuscript",
        authorUserId: "dana",
        createdAt: "D−16 10:15",
        direction: "rtl",
        titlePage: {
          title: "جغرافیای سکوت",
          authors: "Dana Reyes و Sam Okafor",
        },
        bookMatter: {
          subtitle: "جستارهایی دربارهٔ کاروانسراها، باران و راه‌های کهن کویر",
          copyright: "حق نشر © ۱۴۰۵ نشر استودیو نگارش. همهٔ حقوق محفوظ است.",
          isbn: "978-600-01-4747-2",
          dedication:
            "برای آنان که پیش از نوشتن، به صدای دیوارهای خشتی گوش می‌دهند.",
          acknowledgments:
            "با سپاس از کتابخانهٔ اسناد کاشان و راهنمایان راه‌های قدیمی کویر مرکزی.",
          aboutAuthor:
            "مجموعه جستارهای میدانی دربارهٔ معماری، نور و سکوت در زیست‌بوم‌های ایران.",
        },
        blocks: BOOK_BLOCKS,
        drafts: [
          {
            name: "پیش‌نویس اول فصل‌های آغازین",
            userId: "dana",
            at: "D−10 17:00",
          },
        ],
        comments: [
          {
            userId: "leo",
            at: "D−5 13:45",
            quote: "سکوت مثل آبی خنک در صحن بنشیند.",
            body: "تصویرسازی فصل نخست آرام و دقیق است؛ پانوشت آب‌انبار را همین‌جا در نقل‌قول نگه دارید.",
          },
        ],
        notes: [
          {
            userId: "sam",
            at: "D−4 15:10",
            quote: "فصل دوم: صدای آب در کویر",
            text: "نقشهٔ پلان آب‌انبار کاشان برای ضمیمهٔ پایان این فصل بررسی شود.",
          },
        ],
      },
    ],
  });
