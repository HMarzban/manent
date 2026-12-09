// GCC Arabic UI catalogs: prompter column/control/files/window, MOS external prompter, show templates and timing.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import {
  AR_CHANGES_NOM,
  arCount,
  arPlural,
  iso,
  nounForms,
  q,
} from "./helpers.ts";

const AR_CHARS_OBL = nounForms({
  zero: "0 أحرف",
  one: "حرفاً واحداً",
  two: "حرفين",
  few: "أحرف",
  many: "حرفاً",
  other: "حرف",
});

const formatRate = (rate: number): string => String(Number(rate.toFixed(4)));

export const AR_PROMPTER: UiWordTables["prompter"] = Object.freeze({
  send: "إرسال",
  sendRowLabel: (title: string): string => `إرسال إلى الملقّن: ${iso(title)}`,
  sendToPrompter: "إرسال إلى الملقّن",
  sendPrevious: "إرسال السابق",
  tryAgain: "حاول مجدداً",
  waitingChanges: (count: number): string =>
    `يتطلب الإرسال إلى الملقّن مزامنة ${arPlural(count, AR_CHANGES_NOM)} قيد الانتظار على هذا الجهاز أولاً.`,
  onPrompter: "على الملقّن",
  changed: "تغيّر — ليس على الملقّن",
  offline: "دون اتصال — لا يُرسل",
  noScript: "—",
  sent: (title: string, time: string): string =>
    `${iso(title)} على الملقّن عند ${time}`,
  sentPrevious: (title: string, time: string, firstSentTime: string): string =>
    `${iso(title)} على الملقّن عند ${time}، كما أُرسل عند ${firstSentTime}`,
  refusedForbidden: (title: string): string =>
    `تعذّر إرسال ${iso(title)} إلى الملقّن: لم تعد صلاحيتك في جدول البث تشمل الإرسال إلى الملقّن. راجع مالكه.`,
  refusedNotInRundown: (title: string): string =>
    `تعذّر إرسال ${iso(title)} إلى الملقّن: لم يعد صفه موجوداً في جدول البث هذا.`,
  refusedNoScript: (title: string): string =>
    `تعذّر إرسال ${iso(title)} إلى الملقّن: لا يضم صفه نصاً.`,
  refusedNoPrevious: (title: string): string =>
    `تعذّر إرسال الإصدار السابق من ${iso(title)}: لم يُرسل شيء قبله.`,
  refusedDeleted: (title: string): string =>
    `تعذّر إرسال ${iso(title)} إلى الملقّن: تم حذف جدول البث.`,
  refusedOffline: (title: string): string =>
    `تعذّر إرسال ${iso(title)} إلى الملقّن: هذا الجهاز غير متصل. أعد إرساله عند عودة الاتصال.`,
  refusedOther: (title: string): string =>
    `تعذّر إرسال ${iso(title)} إلى الملقّن.`,
});

export const AR_PROMPTER_CONTROL: UiWordTables["prompterControl"] =
  Object.freeze({
    takeControl: "تولّي التحكم",
    takingControl: "جارٍ تولّي التحكم…",
    stopControlling: "إيقاف التحكم",
    takeOver: "استلام التحكم",
    controlPrompter: "التحكم في الملقّن",
    prompterReady: "الملقّن جاهز",
    controlsPrompter: (name: string): string => `${iso(name)} يتحكم في الملقّن`,
    alreadyControlsPrompter: (name: string): string =>
      `${iso(name)} يتحكم في الملقّن بالفعل.`,
    play: "تشغيل",
    pause: "إيقاف مؤقت",
    scrollRate: "سرعة التمرير",
    slow: "بطيء",
    normal: "عادي",
    fast: "سريع",
    backLine: "الرجوع سطراً",
    forwardLine: "التقدم سطراً",
    jumpHere: "الانتقال بالملقّن إلى هنا",
    jumpHereUnavailable:
      "الانتقال بالملقّن إلى هنا — لا يوجد نص لهذا الصف على الملقّن",
    follow: "متابعة",
    freeScroll: "تمرير حر",
    feedLostPaused: (time: string): string =>
      `انقطع البث عند ${time} — توقف التمرير مؤقتاً`,
    offlinePaused: "دون اتصال — توقف التمرير مؤقتاً",
    linesPerSecond: (n: number): string => `${n} سطر/ث`,
    playingAt: (n: number): string => `قيد التشغيل · ${n} سطر/ث`,
    paused: "متوقف مؤقتاً",
    decreaseSpeed: "إبطاء سرعة التمرير",
    increaseSpeed: "زيادة سرعة التمرير",
    onAirPlaying: "قيد التمرير",
  });

export const AR_PROMPTER_FILES: UiWordTables["prompterFiles"] = Object.freeze({
  command: "ملفات الملقّن…",
  title: (title: string): string => `كتابة ملفات الملقّن لجدول ${iso(title)}؟`,
  body: "يكتب Manent قائمة بصفوف جدول البث هذا وملفاً نصياً لكل خبر يُرسل إلى الملقّن، ويعيد كتابته كلما أُرسل خبره. ولا يمس الملفات الأخرى هناك. ويتوقف عند اختيار «إيقاف» أو إغلاق Manent.",
  encodingLabel: "الترميز",
  utf8: "UTF-8",
  windows1252: "Windows-1252",
  windows1252Help:
    "لبرامج الملقّن التي لا تقرأ UTF-8. يُكتب أي حرف لا يدعمه Windows-1252 بعلامة ?.",
  utf8Bom: "UTF-8 مع BOM",
  utf8BomHelp:
    "لبرامج الملقّن على Windows التي تحتاج إلى BOM لقراءة العربية والنصوص المكتوبة من اليمين إلى اليسار بترميز UTF-8.",
  windows1256: "Windows-1256",
  windows1256Help:
    "لبرامج الملقّن العربية الأقدم التي لا تقرأ UTF-8. يُكتب أي حرف لا يدعمه Windows-1256 بعلامة ?.",
  placeLabel: "الكتابة إلى",
  choose: "اختيار…",
  chooseLabel: "اختيار موضع كتابة ملفات الملقّن",
  action: "كتابة ملفات الملقّن",
  writingAction: "جارٍ كتابة ملفات الملقّن…",
  emptyPlaceReason: "يتطلب اختيار موضع للكتابة إليه",
  refusedBusy:
    "تعذّرت كتابة ملفات الملقّن: يكتب هذا التطبيق ملفاتها لجدول بث آخر بالفعل. أوقفه أولاً من شريط حالته.",
  refusedUnreachable:
    "تعذّرت كتابة ملفات الملقّن: هذا التطبيق لا يتزامن مع الخادم. سجّل الدخول للمزامنة ثم حاول مجدداً.",
  refusedOther: "تعذّرت كتابة ملفات الملقّن. حاول مجدداً.",
  stoppedMessage: (path: string): string =>
    `توقفت كتابة ملفات الملقّن. تبقى الملفات محفوظة في ${iso(path)}.`,
  replacedMessage: (count: number, encodingLabel: string): string =>
    `كُتب ${arPlural(count, AR_CHARS_OBL)} بعلامة ? لأن ترميز ${iso(encodingLabel)} لا يدعمها.`,
  unwritableMessage: (path: string): string =>
    `توقفت كتابة ملفات الملقّن: تعذّرت الكتابة إلى ${iso(path)}.`,
});

export const AR_PROMPTER_WINDOW: UiWordTables["prompterWindow"] = Object.freeze(
  {
    live: "مباشر",
    feedLost: (time: string): string =>
      `انقطع البث عند ${time} — يتم عرض آخر ما وصل`,
    feedLostNothing: "انقطع البث — لم يصل شيء بعد",
    nothingSent: "لم يُرسل شيء بعد",
    nothingSentDetail: "أرسل خبراً من جدول البث ليظهر هنا.",
    backToRundown: "العودة إلى جدول البث",
    prompterLive: "العرض على الملقّن · مباشر",
    prompterControlling: "العرض على الملقّن · قيد التحكم",
    prompterChanged: (n: number): string =>
      `العرض على الملقّن · ${arCount(n)} تغيّر`,
    prompterWithStatus: (status: string): string =>
      `العرض على الملقّن · ${status}`,
    linkRefused: "تعذّر قبول الرابط",
    linkRefusedDetail:
      "يتطلب رابط الملقّن هذا صلاحية الوصول إلى جدول البث. اطلب من مالكه مشاركته معك.",
    opening: "جارٍ الفتح…",
    textSize: "حجم النص",
    textSizeValue: (px: number): string => `\u2066${arCount(px)} px\u2069`,
    smallerText: "تصغير النص",
    largerText: "تكبير النص",
    dark: "داكن",
    mirror: "عكس مرآتي",
    smallerUnavailable: "تصغير النص — غير متاح عند 32 px",
    largerUnavailable: "تكبير النص — غير متاح عند 80 px",
    barLabel: "نافذة الملقّن",
    readingAreaLabel: "نص الملقّن",
    windowTitle: (show: string, date: string): string =>
      `الملقّن · ${iso(show)} · ${date}`,
    windowTitleSingle: (title: string): string => `الملقّن · ${iso(title)}`,
    popupBlocked:
      "تعذّر فتح نافذة الملقّن: منعها المتصفح. اسمح بالنوافذ المنبثقة لموقع Manent ثم حاول مجدداً.",
  },
);

export const AR_BROADCAST_MOS: UiWordTables["broadcastMos"] = Object.freeze({
  group: "البث",
  title: "ملقّن خارجي (MOS)",
  description: "يرسل جداول بث البرامج والأخبار إلى ملقّن خارجي عبر MOS.",
  systemLabel: "نظام الملقّن",
  autoscript: "Autoscript WinPlus-IP",
  mosStandard: "MOS 2.8.5",
  addressLabel: "عنوان الملقّن",
  addressHint:
    "عنوان IP أو الاسم على شبكة الاستوديو. يُستخدم المنفذان 10540 و10541 تلقائياً.",
  save: "حفظ",
  saving: "جارٍ الحفظ…",
  check: "فحص الملقّن",
  checking: "جارٍ الفحص…",
  remove: "إزالة",
  removeConfirmTitle: "إزالة إعداد الملقّن؟",
  cancel: "إلغاء",
  advancedToggle: "تفاصيل الاستوديو المتقدمة",
  lowerPortLabel: "المنفذ الأدنى",
  upperPortLabel: "المنفذ الأعلى",
  ncsIdLabel: "معرّف NCS",
  mosIdLabel: "معرّف MOS",
  allowedNetworksLabel: "شبكات الاستوديو المسموح بها",
  allowedNetworksHint: "يُسمح بشبكات الاستوديو الخاصة افتراضياً.",
  statusLive: "مباشر",
  statusWaiting: "بانتظار الملقّن",
  statusLost: "انقطع البث",
  statusOff: "متوقف",
  statusOn: "مُفعّل",
  rundownHeading: "ملقّن البث",
  rundownToggle: "إرسال جدول البث هذا عبر MOS",
  airWindowNote: "يتبع نافذة البث: لا يُرسل نص الملقّن إلا عند إرساله.",
  notSetUp: "لم يُضبط أي ملقّن خارجي",
  unreachable:
    "تعذّر الوصول إلى الملقّن. تحقق من العنوان ومن وجوده على شبكة الاستوديو هذه.",
  outsideStudioNetwork: (host: string): string =>
    `العنوان ${iso(host)} خارج شبكة الاستوديو. استخدم عنواناً داخلياً أو أضف شبكته ضمن «تفاصيل الاستوديو المتقدمة».`,
  couldNotLoad: "تعذّر تحميل إعدادات البث.",
  couldNotLoadCached:
    "تعذّر تحميل إعدادات البث. يتم عرض آخر ما رآه هذا الجهاز.",
  needsConnection: "يتطلب تغيير هذه الإعدادات اتصالاً بالشبكة.",
  nothingSetUp: "لم يُضبط شيء بعد",
  tryAgain: "حاول مجدداً",
});

export const AR_SHOW_TEMPLATE: UiWordTables["showTemplate"] = Object.freeze({
  heading: "القوالب",
  saveCommand: "حفظ القالب…",
  saveAction: "حفظ القالب",
  nameLabel: "الاسم",
  whereLabel: "موضع الاستخدام",
  projectDefault: "الافتراضي لهذا المشروع",
  sharedInWorkspace: (workspace: string): string =>
    `مشترك في ${iso(workspace)}`,
  projectDefaultHelp: (project: string): string =>
    `يبدأ كل جدول بث جديد في ${iso(project)} منه.`,
  sharedInWorkspaceHelp: (workspace: string): string =>
    `متاح في كل مشروع برامج أو أخبار في ${iso(workspace)}.`,
  rundownStripNote:
    "يحتفظ بالصفوف والعناوين والأعمدة، ويمسح التواريخ والتوقيتات والقيم السابقة.",
  scriptStripNote: "يحتفظ بالبنية والعناوين، ويمسح التعليقات وعلامات المراجعة.",
  defaultRundown: "جدول البث الافتراضي",
  defaultScript: "النص الافتراضي",
  noneStartsBlank: "بلا — يبدأ فارغاً",
  clear: "مسح",
  useAsProjectDefault: "اعتماده افتراضياً لهذا المشروع",
  blankRundown: "جدول بث فارغ",
  moreNewRundownChoices: "خيارات إضافية لجدول بث جديد",
  savedProjectDefault: (name: string): string =>
    `حُفظ ${q(name)} كافتراضي لهذا المشروع.`,
  savedInWorkspace: (name: string, workspace: string): string =>
    `حُفظ ${q(name)} في ${iso(workspace)}.`,
  clearedDefaultRundown: "تم مسح جدول البث الافتراضي.",
  clearedDefaultScript: "تم مسح النص الافتراضي.",
  removeConfirm: (name: string): string => `إزالة ${q(name)}؟`,
});

export const AR_TIMING: UiWordTables["timing"] = Object.freeze({
  readoutTooltip: (rate: number): string =>
    `مُوقَّت بسرعة ${formatRate(rate)} حرف في الثانية`,
  readoutName: (duration: string): string => `مدة العرض ${iso(duration)}`,
  selectionTime: "الوقت",
  unreadTime: (
    form: string,
    code: "malformed" | "repeated",
    podcast: boolean,
  ): string =>
    code === "malformed"
      ? `${q(form)} لا يضبط وقتاً — اكتب الدقائق وثانيتين رقميتين مثل T=2:07.`
      : podcast
        ? `${q(form)} توقيت ثانٍ في هذه الإشارة؛ يُحتسب الأول فقط.`
        : `${q(form)} توقيت ثانٍ في هذا التوجيه التقني؛ يُحتسب الأول فقط.`,
  readRateUnit: "حرف في الثانية",
  readRateValue: (rate: number): string => `${formatRate(rate)} حرف في الثانية`,
  readRateRefused: (entered: string): string =>
    `${iso(entered)} ليس سرعة قراءة صالحة — اكتب عدداً بين 1 و50 حرفاً في الثانية مثل 11.25.`,
  unreadTimeCheck: (
    slug: string | null,
    form: string,
    code: "malformed" | "repeated",
    podcast: boolean,
  ): string => {
    const body =
      code === "malformed"
        ? `${q(form)} لا يضبط وقتاً — اكتب الدقائق وثانيتين رقميتين مثل T=2:07`
        : podcast
          ? `${q(form)} توقيت ثانٍ في هذه الإشارة؛ يُحتسب الأول فقط`
          : `${q(form)} توقيت ثانٍ في هذا التوجيه التقني؛ يُحتسب الأول فقط`;
    return slug === null || slug === "" ? body : `${iso(slug)} · ${body}`;
  },
  seeBracket: (podcast: boolean): string =>
    podcast ? "عرض الإشارة" : "عرض التوجيه التقني",
});
