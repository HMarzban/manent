// Pilot script ("101 المدّ الأول") and companion outline ("102 ريح الشمال — مخطط") for "ساحل الدوحة".
import type { LocaleDocSpec } from "../types.ts";

export const AR_SERIES_DOCS: readonly LocaleDocSpec[] = Object.freeze([
  Object.freeze({
    suffix: "101",
    title: "101 المدّ الأول",
    kind: "script",
    format: "screenplay",
    authorUserId: "sam",
    createdAt: "D−11 10:15",
    direction: "rtl",
    titlePage: Object.freeze({
      title: "ساحل الدوحة — الحلقة 101: المدّ الأول",
      credit: "تأليف",
      authors: "Sam Okafor",
      draft: "المسودة البيضاء — الدوحة",
    }),
    blocks: Object.freeze([
      Object.freeze({
        element: "scene_heading",
        text: "خارجي. رصيف الوكرة القديم - فجر",
      }),
      Object.freeze({
        element: "action",
        text: "شباك الصيد ممدودة على الحجارة البيضاء. طارق العطية (39) ينزل من قارب خشبي حاملاً حقيبة بحرية قديمة بعد غياب ست سنوات.",
      }),
      Object.freeze({
        element: "character",
        text: "طارق",
      }),
      Object.freeze({
        element: "dialogue",
        text: "الرصيف تغيّر، لكن رائحة الملح لم تتغير.",
      }),
      Object.freeze({
        element: "scene_heading",
        text: "داخلي. مكتب الميناء - صباح",
      }),
      Object.freeze({
        element: "action",
        text: "مريم الكواري (36)، مديرة العمليات البحرية، تضع خطاب مراجعة رخصة المرسى أمام سلمان المري (60).",
      }),
      Object.freeze({
        element: "character",
        text: "مريم",
      }),
      Object.freeze({
        element: "dialogue",
        text: "اللجنة أعطتنا شهراً واحداً لإثبات أن المرسى القديم ما زال يخدم قوارب الصيد اليومية.",
      }),
      Object.freeze({
        element: "character",
        text: "سلمان",
      }),
      Object.freeze({
        element: "dialogue",
        text: "القوارب تخرج كل فجر يا مريم، المشكلة أن أحداً في المبنى الزجاجي لا يستيقظ في الخامسة.",
      }),
      Object.freeze({
        element: "scene_heading",
        text: "داخلي. محطة الأرصاد البحرية - ظهر",
      }),
      Object.freeze({
        element: "action",
        text: "شاشات الرادار تعرض حركة السحب فوق الخليج. حصة النعيمي (29) تسجّل قراءة الضغط الجوي وتلتفت إلى طارق.",
      }),
      Object.freeze({
        element: "character",
        text: "حصة",
      }),
      Object.freeze({
        element: "dialogue",
        text: "موجة الشمال تقترب أسرع من التوقعات. أخبر مريم أن البحر سيضطرب قبل المغرب.",
      }),
      Object.freeze({
        element: "scene_heading",
        text: "خارجي. كورنيش الدوحة - غروب",
      }),
      Object.freeze({
        element: "action",
        text: "أضواء الأبراج تنعكس على الماء. طارق ومريم يقفان قرب السور الحجري، والريح ترفع أطراف الغترة.",
      }),
      Object.freeze({
        element: "character",
        text: "مريم",
      }),
      Object.freeze({
        element: "dialogue",
        text: "إن عدتَ فعلاً للبقاء يا طارق، فابدأ بترتيب سجلات المرسى الليلة.",
      }),
      Object.freeze({
        element: "character",
        text: "طارق",
      }),
      Object.freeze({
        element: "dialogue",
        text: "لن أغادر هذه المرة قبل أن نثبت حق المرسى.",
      }),
    ]),
    drafts: Object.freeze([
      Object.freeze({
        name: "المسودة البيضاء",
        userId: "sam",
        at: "D−5 16:00",
      }),
    ]),
    comments: Object.freeze([
      Object.freeze({
        userId: "leo",
        at: "D−3 14:20",
        quote: "لن أغادر هذه المرة قبل أن نثبت حق المرسى.",
        body: "خاتمة ممتازة للحلقة الافتتاحية؛ تعزّز الارتباط بين عودة طارق ومصير رصيف الوكرة.",
      }),
    ]),
  }),
  Object.freeze({
    suffix: "102-outline",
    title: "102 ريح الشمال — مخطط",
    kind: "outline",
    format: "screenplay",
    authorUserId: "dana",
    createdAt: "D−8 11:00",
    direction: "rtl",
    blocks: Object.freeze([
      Object.freeze({
        element: "act_break",
        kind: "new_act",
        text: "الفصل الأول",
      }),
      Object.freeze({
        element: "scene_heading",
        text: "وصول تحذير ريح الشمال",
        synopsis: "حصة ترسل إنذاراً مبكراً للوكرة قبل خروج قوارب الصيد.",
      }),
      Object.freeze({
        element: "scene_heading",
        text: "اجتماع أصحاب القوارب",
        synopsis: "مريم تجمع النواخذة في مكتب الميناء لتوثيق الرحلات اليومية.",
      }),
      Object.freeze({
        element: "scene_heading",
        text: "دفاتر سلمان القديمة",
        synopsis: "طارق يكتشف خمسة أعوام من السجلات الموقّعة بخط اليد.",
      }),
      Object.freeze({
        element: "act_break",
        kind: "new_act",
        text: "الفصل الثاني",
      }),
      Object.freeze({
        element: "scene_heading",
        text: "انقطاع الإشارة في عرض البحر",
        synopsis: "قارب صيد يتأخر عن العودة مع اشتداد الموج.",
      }),
      Object.freeze({
        element: "scene_heading",
        text: "قرار الخروج للمساعدة",
        synopsis: "طارق وسلمان يقودان قارب الإنقاذ عبر القناة الشرقية.",
      }),
      Object.freeze({
        element: "scene_heading",
        text: "توقيع السجل الجديد",
        synopsis: "عودة القارب بسلام تحسم موقف اللجنة لصالح المرسى.",
      }),
    ]),
  }),
]);
