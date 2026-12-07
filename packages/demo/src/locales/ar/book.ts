// GCC Arabic studio Project 4: RTL book manuscript "دفتر اللؤلؤ والملح" (no drop_cap; epigraph, quote, footnote).
import type { LocaleProjectSpec } from "../types.ts";

export const AR_BOOK_PROJECT: LocaleProjectSpec = Object.freeze({
  slug: "daftar-al-lulu",
  title: "دفتر اللؤلؤ والملح",
  kind: "book",
  createdByUserId: "dana",
  createdAt: "D−10 09:00",
  names: Object.freeze([
    Object.freeze({ kind: "term", name: "الرحمانية" }),
    Object.freeze({ kind: "term", name: "موسم القفال" }),
    Object.freeze({ kind: "term", name: "النوخذة" }),
    Object.freeze({ kind: "term", name: "النهّام" }),
    Object.freeze({ kind: "term", name: "الهيرات" }),
  ]),
  docs: Object.freeze([
    Object.freeze({
      suffix: "manuscript",
      title: "دفتر اللؤلؤ والملح",
      kind: "script",
      format: "manuscript",
      authorUserId: "dana",
      createdAt: "D−10 09:15",
      direction: "rtl",
      titlePage: Object.freeze({
        title: "دفتر اللؤلؤ والملح",
        credit: "تأليف",
        authors: "Dana Reyes و Sam Okafor",
        draft: "النسخة التحريرية الأولى",
      }),
      bookMatter: Object.freeze({
        subtitle: "يوميات الغوص والرحمانية وحِرفة السفن في الخليج",
        copyright: "جميع الحقوق محفوظة © 2026 دار استوديو الخليج للنشر.",
        isbn: "978-9948-01-474-7",
        dedication: "إلى كل نوخذة قرأ النجوم قبل أن يقرأ الساعات.",
        acknowledgments:
          "شكر خاص لمتاحف الشارقة والمحرّق وروّاد البحر الذين حفظوا الدفاتر القديمة.",
        aboutAuthor:
          "عمل توثيقي مشترك يجمع شهادات البحر والذاكرة المعمارية على ضفاف الخليج.",
      }),
      blocks: Object.freeze([
        Object.freeze({
          element: "chapter",
          text: "1. موسم القفال",
          targetWords: 600,
        }),
        Object.freeze({
          element: "epigraph",
          text: "«البحر لا ينسى أسماء السفن التي احترمت رياحه.» — من دفتر نوخذة في المحرّق، 1931",
        }),
        Object.freeze({
          element: "body",
          text: "كان لموسم الغوص إيقاعان لا يختلطان: إيقاع النهّام على ظهر المحمل حين ترفع الأشرعة مع الفجر، وإيقاع القلم الهادئ في دفتر الحسابات بعد الغروب.",
        }),
        Object.freeze({
          element: "body",
          text: "من يقف اليوم عند ساحل الشارقة أو الوكرة يدرك أن الخشب والمسمار كانا لغةً قائمة بذاتها. لم يكن القلاف يعتمد على رسوم هندسية مطبوعة، بل على ذاكرة الكفّ، وخيط الشاقول، وزاوية ظلّ الشمس على الهيكل.",
        }),
        Object.freeze({
          element: "break",
          text: "* * *",
        }),
        Object.freeze({
          element: "quote",
          text: "«الرياح الشمالية تصفو بعد ثلاثة أيام، فإذا هدأ الموج عند المساء فاعلم أن الطريق إلى الهيرات قد فُتح.» — الرحمانية الخليجية، نسخة محفوظة",
          marks: Object.freeze([
            Object.freeze({
              type: "footnote",
              id: "fn-ar-rahmani",
              phrase: "الرحمانية",
              note: "الرحمانية: دليل ملاحي عربي قديم يسجّل المسافات البحرية ومواسم الرياح ومواقع الهيرات في الخليج.",
            }),
          ]),
        }),
        Object.freeze({
          element: "body",
          text: "احتفظ النواخذة بهذه الملاحظات في دفاتر مكسوّة بالجلد، تُلفّ بقماش مشمّع يحمي الحبر من رذاذ الملح والرطوبة.",
        }),
        Object.freeze({
          element: "chapter",
          text: "2. دفاتر النوخذة",
          targetWords: 550,
        }),
        Object.freeze({
          element: "subheading",
          text: "بين النجم والبوصلة",
        }),
        Object.freeze({
          element: "body",
          text: "في الليالي الصافية، كانت النجوم تقوم مقام الخرائط الحديثة. يعرف الملّاح موقع السفينة من ارتفاع سهيل، ثم يثبّت القراءة في هامش الدفتر بخط دقيق واضح.",
        }),
      ]),
      drafts: Object.freeze([
        Object.freeze({
          name: "الفصلان الأول والثاني",
          userId: "dana",
          at: "D−6 15:00",
        }),
      ]),
      comments: Object.freeze([
        Object.freeze({
          userId: "leo",
          at: "D−3 12:15",
          quote: "إيقاع النهّام على ظهر المحمل حين ترفع الأشرعة مع الفجر",
          body: "افتتاحية سلسة تجمع الصورة البحرية بالجانب التوثيقي؛ أبقِ الحاشية التوضيحية للرحمانية في موضعها.",
        }),
      ]),
      notes: Object.freeze([
        Object.freeze({
          userId: "sam",
          at: "D−2 11:40",
          quote: "2. دفاتر النوخذة",
          text: "مراجعة مصطلحات الملاحة الفلكية مع أرشيف متحف الشارقة البحري قبل التحرير النهائي.",
        }),
      ]),
    }),
  ]),
});
