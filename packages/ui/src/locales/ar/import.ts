// GCC Arabic UI catalogs: import, kept FDX/Fountain parts and unread parts.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import {
  AR_ELEMENTS_OBL,
  AR_NOTES_NOM,
  AR_PAGES_NOM,
  AR_SCENES_NOM,
  arJoin,
  arPlural,
  arRevColour,
  iso,
  nounForms,
  q,
} from "./helpers.ts";

const AR_COLOURS_CHANGED = nounForms({
  zero: "لم يتغيّر أي لون نص.",
  one: "تغيّر لون نص واحد إلى أقرب ألوان Manent.",
  two: "تغيّر لونا نص إلى أقرب ألوان Manent.",
  few: "ألوان نص تغيّرت إلى أقرب ألوان Manent.",
  many: "لون نص تغيّر إلى أقرب ألوان Manent.",
});

const DOC_PARTS: Readonly<Record<string, string>> = Object.freeze({
  HeaderAndFooter: "الترويسة والتذييل",
  PageLayout: "تخطيط الصفحة",
  ElementSettings: "إعدادات العناصر",
  SmartType: "قوائم SmartType",
  MoresAndContinueds: "إعدادات (MORE) و(CONT'D)",
  SceneNumberOptions: "إعدادات أرقام المشاهد",
  TagData: "وسوم التفريغ الإنتاجي",
  ListItems: "بطاقات لوحة النبضات",
  DisplayBoards: "اللوحات",
  AltCollection: "السطور البديلة",
  Actors: "أصوات القراءة بصوت عالٍ",
  Cast: "أصوات القراءة بصوت عالٍ",
  CastList: "قائمة الشخصيات",
  Macros: "وحدات الماكرو",
  WindowState: "تخطيط النافذة",
  TextState: "تخطيط النافذة",
  SplitState: "تخطيط النافذة",
  ScriptNavigatorPreferences: "تخطيط النافذة",
  Navigator: "تخطيط النافذة",
  SpellCheckIgnoreLists: "استثناءات التدقيق الإملائي",
  Watermarking: "العلامة المائية",
  Writers: "الكُتّاب",
  WriterMarkup: "الكُتّاب",
  Characters: "ملفات الشخصيات",
  Images: "الصور",
  Outlines: "المخطط",
  CharacterHighlighting: "تمييز الشخصيات",
  TargetScriptLength: "الطول المستهدف",
  UnanchoredScriptNotes: "ملاحظات غير مرتبطة بنص",
  ScriptNoteDefinitions: "أنواع الملاحظات",
  Revisions: "إعدادات عرض المراجعات",
});

export const AR_KEPT_LABELS: UiWordTables["keptLabels"] = Object.freeze({
  title_page: "صفحة العنوان",
  document_part: (name: string): string =>
    Object.hasOwn(DOC_PARTS, name)
      ? DOC_PARTS[name]!
      : `بيانات Final Draft: ${iso(name)}`,
  paragraph_part: "إعدادات الفقرة",
  run_part: "الخطوط وأنماط النص",
  element_type: (name: string): string =>
    `عناصر غير موجودة في Manent: ${iso(name)}`,
  scene_number: "أرقام المشاهد من الملف",
  note_part: "تفاصيل الملاحظات",
  boneyard: "المقتطفات المجمّدة",
  fountain_markup: "ترميز Fountain",
});

export const AR_UNREAD_LABELS: UiWordTables["unreadLabels"] = Object.freeze({
  page_furniture:
    "أرقام الصفحات والترويسات والتذييلات وعلامات (MORE) و(CONT'D)",
  image: "الصور",
  table: "الجداول",
  footnote: "الحواشي",
  comment: "التعليقات الموجودة في الملف",
  style: (name: string): string => `نص بنمط Word ${q(name)}، أُدرج كعنصر وصف`,
});

export const AR_IMPORT: UiWordTables["import"] = Object.freeze({
  summary: (
    title: string,
    pages: number,
    scenes: number,
    notes: number,
  ): string =>
    `تم استيراد ${q(title)}: ${arPlural(pages, AR_PAGES_NOM)}، ${arPlural(scenes, AR_SCENES_NOM)}، ${arPlural(notes, AR_NOTES_NOM)}.`,
  finalDraftClause: "قد يختلف عدد الصفحات عن Final Draft.",
  pdfClause: "قد يختلف عدد الصفحات عن ملف PDF.",
  shortcutsClause: "تتبع الاختصارات نمط Final Draft.",
  seeShortcuts: "عرض الاختصارات",
  lockWaiting: "تُقفل أرقام صفحاته فور اكتمال مزامنته.",
  pastedAs: (n: number): string =>
    `تم اللصق بصيغة ${arPlural(n, AR_ELEMENTS_OBL)}. تراجع للصقه كنص عادي.`,
  reopened: (title: string, day: string): string =>
    `فُتح ${q(title)}، المستورد في ${day}.`,
  importAgain: "الاستيراد مجدداً كنص جديد",
  retryFromLibrary: "لم يُستورد أي ملف. حاول مجددًا من المكتبة.",
  notImportable: (name: string, extensions: readonly string[]): string =>
    `تعذّر فتح ${q(name)}: يفتح Manent ملفات ${arJoin(extensions.map(iso))}.`,
  tooLarge: (name: string): string =>
    `تعذّر فتح ${q(name)}: يتجاوز حجمه 32 MB.`,
  pdfNoText: (name: string): string =>
    `تعذّر فتح ${q(name)}: يحتوي على صور لصفحات ولا يضم نصاً يستطيع Manent قراءته.`,
  docxTooLarge: (name: string): string =>
    `تعذّر فتح ${q(name)}: يتجاوز حجمه بعد فك الضغط 64 MB.`,
  unreadable: (name: string, format: string): string =>
    `تعذّر فتح ${q(name)}: لم يتمكن Manent من قراءته كملف ${format}.`,
  notSaved: (name: string): string =>
    `تعذّرت إضافة ${q(name)} إلى المكتبة. لم يُستورد شيء؛ حاول مجدداً.`,
  fdrNotReadable: (name: string): string =>
    `تعذّر فتح ${q(name)}: حُفظ بإصدار Final Draft 7 أو أقدم. افتحه في Final Draft 8 أو أحدث، احفظه كملف .fdx، ثم استورده.`,
  formatNames: {
    fdx: "Final Draft",
    fountain: "Fountain",
    fdr: "Final Draft",
    text: "نصي",
    pdf: "PDF",
    docx: "Word",
    ink: "Ink",
    markdown: "Markdown",
  },
  groupTitle: "الاستيراد",
  importedFrom: (fileName: string, day: string): string =>
    `مستورد من ${q(fileName)} في ${day}.`,
  lockedPages:
    "وردت أرقام الصفحات مقفلة: تبدأ الصفحات حيث بدأها Final Draft لا حيث يبدؤها Manent.",
  overflowing: (labels: readonly string[]): string =>
    labels.length === 1
      ? `تتجاوز الصفحة ${iso(labels[0] ?? "")} السعة المتاحة وتستمر في صفحة A.`
      : `تتجاوز الصفحات ${arJoin(labels.map(iso))} السعة المتاحة وتستمر في صفحات A.`,
  unplaced: (labels: readonly string[]): string =>
    labels.length === 1
      ? `تعذّر وضع قفل الصفحة ${iso(labels[0] ?? "")} فاستُبعد.`
      : `تعذّر وضع أقفال الصفحات ${arJoin(labels.map(iso))} فاستُبعدت.`,
  marks: (names: readonly string[]): string =>
    names.length === 1
      ? `وردت علامات المراجعة بلون ${arRevColour(names[0] ?? "", "noun")}، وتُعرض كموسومة يدوياً.`
      : `وردت علامات المراجعة بألوان ${arJoin(names.map((n) => arRevColour(n, "noun")))}، وتُعرض كموسومة يدوياً.`,
  colours: (n: number): string => arPlural(n, AR_COLOURS_CHANGED),
  notShownTitle: "مستورد، غير معروض",
  notShownLine: (format: string): string =>
    `محفوظ مع النص ويُعاد كتابته عند التصدير بصيغة ${format}.`,
  notBroughtInTitle: "لم يُستورد",
  kept: AR_KEPT_LABELS,
  unread: AR_UNREAD_LABELS,
  asFdx: "FDX",
  asFountain: "Fountain",
  asDocx: "Word (.docx)",
  asEpub: "EPUB (.epub)",
  asMarkdown: "Markdown (.md)",
  leftOut: (names: string, format: string): string =>
    `! لا يمكن كتابة ${iso(names)} في صيغة ${format} فاستُبعدت من الملف`,
  leftOutOne: (name: string, format: string): string =>
    `! لا يمكن كتابة ${iso(name)} في صيغة ${format} فاستُبعد من الملف`,
});
