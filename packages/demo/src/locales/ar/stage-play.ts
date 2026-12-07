// GCC Arabic studio Project 5: chamber stage play "قهوة على الكورنيش" with typed act_break and pitched alternate.
import type { LocaleProjectSpec } from "../types.ts";

export const AR_STAGE_PLAY_PROJECT: LocaleProjectSpec = Object.freeze({
  slug: "qahwa-ala-al-corniche",
  title: "قهوة على الكورنيش",
  kind: "stage_play",
  createdByUserId: "sam",
  createdAt: "D−9 11:00",
  names: Object.freeze([
    Object.freeze({ kind: "character", name: "فيصل" }),
    Object.freeze({ kind: "character", name: "حمد" }),
    Object.freeze({ kind: "character", name: "أبو عبد الله" }),
    Object.freeze({ kind: "set", name: "المقهى الخشبي على الكورنيش" }),
    Object.freeze({ kind: "term", name: "خط الثلث" }),
    Object.freeze({ kind: "term", name: "دلة القهوة" }),
  ]),
  docs: Object.freeze([
    Object.freeze({
      suffix: "script",
      title: "قهوة على الكورنيش",
      kind: "script",
      format: "stage_play",
      authorUserId: "sam",
      createdAt: "D−9 11:15",
      direction: "rtl",
      titlePage: Object.freeze({
        title: "قهوة على الكورنيش",
        credit: "مسرحية من فصل واحد — تأليف",
        authors: "Sam Okafor",
        draft: "نص البروفة الأولى",
        cast: "فيصل (45) — شقيق أكبر يحمل ملف بيع العقار.\nحمد (38) — شقيق أصغر يدير المقهى البحري.\nأبو عبد الله (70) — خطاط قديم رسم لوحة المقهى عام 1982.",
        setting:
          "مقهى خشبي مطل على البحر قبل شروق الشمس. ضباب خفيف، ودلة قهوة على نار هادئة.",
      }),
      blocks: Object.freeze([
        Object.freeze({
          element: "general",
          text: "قهوة على الكورنيش",
          marks: Object.freeze([Object.freeze({ type: "bold" })]),
        }),
        Object.freeze({
          element: "general",
          text: "مسرحية من فصل واحد",
        }),
        Object.freeze({
          element: "general",
          text: "الشخصيات: فيصل (45) — شقيق أكبر يحمل ملف بيع العقار. حمد (38) — شقيق أصغر يدير المقهى البحري. أبو عبد الله (70) — خطاط قديم رسم لوحة المقهى عام 1982.",
        }),
        Object.freeze({
          element: "general",
          text: "المكان: مقهى خشبي مطل على البحر قبل شروق الشمس. ضباب خفيف، ودلة قهوة على نار هادئة.",
        }),
        Object.freeze({
          element: "page_break",
          text: "",
        }),
        Object.freeze({
          element: "act_break",
          kind: "new_act",
          text: "الفصل الأول",
        }),
        Object.freeze({
          element: "scene_heading",
          text: "المشهد الأول: قبل الأذان",
        }),
        Object.freeze({
          element: "action",
          text: "مقهى خشبي صغير على حافة الكورنيش. ثلاثة مقاعد من سعف النخيل، ولوحة خشبية معلّقة فوق الباب بخط الثلث. حمد يرتّب الفناجين بهدوء. يدخل فيصل حاملاً ملفاً أزرق.",
          marks: Object.freeze([Object.freeze({ type: "italic" })]),
        }),
        Object.freeze({
          element: "character",
          text: "فيصل",
        }),
        Object.freeze({
          element: "dialogue",
          text: "فتحتَ المكان قبل الشروق بنصف ساعة. الزبائن لن يأتوا في هذا الضباب.",
        }),
        Object.freeze({
          element: "character",
          text: "حمد",
        }),
        Object.freeze({
          element: "parenthetical",
          text: "(يصبّ فنجان قهوة دون أن يلتفت)",
        }),
        Object.freeze({
          element: "dialogue",
          text: "أبو عبد الله يأتي كل يوم قبل السادسة، والبحر لا ينتظر اجتماع المستثمرين.",
        }),
        Object.freeze({
          element: "character",
          text: "فيصل",
        }),
        Object.freeze({
          element: "dialogue",
          text: "العرض سخي يا حمد. سنحفظ اسم المقهى في البرج الجديد.",
        }),
        Object.freeze({
          element: "character",
          text: "حمد",
        }),
        Object.freeze({
          element: "dialogue",
          text: "الاسم وحده لا يصنع رائحة الهيل ولا صوت الموج تحت الألواح.",
        }),
        Object.freeze({
          element: "action",
          text: "يُفتح الباب الخشبي ويدخل أبو عبد الله حاملاً قصبة خط وعلبة حبر.",
          marks: Object.freeze([Object.freeze({ type: "italic" })]),
        }),
        Object.freeze({
          element: "character",
          text: "أبو عبد الله",
        }),
        Object.freeze({
          element: "dialogue",
          text: "صباح الخير يا أولاد. جئتُ لأجدّد حرف النون في اللوحة قبل أن يأكله الملح.",
        }),
        Object.freeze({
          element: "scene_heading",
          text: "المشهد الثاني: لوحة الخشب",
        }),
        Object.freeze({
          element: "action",
          text: "أبو عبد الله ينظر إلى الملف الأزرق الموضوع على الطاولة ثم إلى اللوحة الخشبية فوق الباب.",
          marks: Object.freeze([Object.freeze({ type: "italic" })]),
        }),
        Object.freeze({
          element: "character",
          text: "أبو عبد الله",
        }),
        Object.freeze({
          element: "dialogue",
          text: "كتبتُ هذه اللوحة لأبيكما في صيف اثنين وثمانين. قال لي يومها: اجعل الخط واضحاً يراه العائد من البحر.",
        }),
        Object.freeze({
          element: "character",
          text: "فيصل",
        }),
        Object.freeze({
          element: "parenthetical",
          text: "(يخفض صوته)",
        }),
        Object.freeze({
          element: "dialogue",
          text: "لم أوقّع الأوراق بعد يا عمّ.",
        }),
        Object.freeze({
          element: "character",
          text: "حمد",
        }),
        Object.freeze({
          element: "dialogue",
          text: "إذن اجلس واشرب قهوتك. للحديث بقية بعد أن يرتفع الضباب.",
        }),
      ]),
      drafts: Object.freeze([
        Object.freeze({
          name: "نص البروفة",
          userId: "sam",
          at: "D−4 16:00",
        }),
      ]),
      comments: Object.freeze([
        Object.freeze({
          userId: "leo",
          at: "D−2 16:30",
          quote: "جئتُ لأجدّد حرف النون في اللوحة قبل أن يأكله الملح.",
          body: "دخول أبو عبد الله يغيّر إيقاع المشهد بهدوء لافت؛ جرّبوا وقفة قصيرة قبل أن يلتفت إلى الملف الأزرق.",
        }),
      ]),
      alternates: Object.freeze([
        Object.freeze({
          userId: "sam",
          at: "D−1 11:30",
          quote: "الاسم وحده لا يصنع رائحة الهيل ولا صوت الموج تحت الألواح.",
          text: "اللوحة المعلّقة فوق الزجاج لا تسمع صوت الموج يا فيصل.",
          pitched: true,
        }),
      ]),
    }),
  ]),
});
