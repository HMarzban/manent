// GCC Arabic studio Project 3: live news broadcast "نشرة الخليج المسائية" with rundown and RTL prompter sends.
import type { LocaleProjectSpec } from "../types.ts";
import { AR_NEWS_STORIES } from "./news-stories.ts";

export const AR_NEWS_PROJECT: LocaleProjectSpec = Object.freeze({
  slug: "nashrat-al-khaleej",
  title: "نشرة الخليج المسائية",
  kind: "news",
  createdByUserId: "ana",
  createdAt: "D−1 12:00",
  names: Object.freeze([
    Object.freeze({ kind: "character", name: "خالد" }),
    Object.freeze({ kind: "character", name: "سارة" }),
    Object.freeze({ kind: "character", name: "ريم القحطاني" }),
    Object.freeze({ kind: "term", name: "هيئة الربط السككي" }),
    Object.freeze({ kind: "term", name: "أرشيف الخليج السينمائي" }),
    Object.freeze({ kind: "term", name: "متحف البحرين الوطني" }),
  ]),
  docs: Object.freeze([
    ...AR_NEWS_STORIES,
    Object.freeze({
      suffix: "rundowns/day",
      title: "جدول بث نشرة الخليج المسائية",
      kind: "rundown",
      format: "variety",
      authorUserId: "ana",
      createdAt: "N−4:10",
      direction: "rtl",
      blocks: Object.freeze([]),
    }),
  ]),
  rundown: Object.freeze({
    docSuffix: "rundowns/day",
    createdAt: "N−4:10",
    airDayOffset: 0,
    targetMs: 1_800_000,
    rows: Object.freeze([
      Object.freeze({
        kind: "header",
        title: "الافتتاحية والأخبار الرئيسية",
      }),
      Object.freeze({
        kind: "item",
        story: "الافتتاحية والعناوين الرئيسية",
        presenter: "خالد، سارة",
        type: "استوديو/فيديو",
        durMs: 60_000,
        unnumbered: true,
      }),
      Object.freeze({
        kind: "script",
        rowKey: "01",
        docSuffix: "stories/01",
        story: "قطار الخليج: بدء التجارب التشغيلية بين الدوحة والرياض",
        presenter: "خالد / المنصور",
        type: "تقرير + جرافيك",
      }),
      Object.freeze({
        kind: "script",
        rowKey: "02",
        docSuffix: "stories/02",
        story: "دبي: افتتاح أرشيف الخليج للسينما والوثائق المصوّرة",
        presenter: "سارة",
        type: "قراءة + صوت",
      }),
      Object.freeze({
        kind: "header",
        title: "الطقس والختام",
      }),
      Object.freeze({
        kind: "item",
        story: "النشرة الجوية وحالة البحر في الخليج العربي",
        presenter: "ريم القحطاني",
        type: "مباشر + خريطة",
        durMs: 150_000,
        unnumbered: false,
      }),
      Object.freeze({
        kind: "script",
        rowKey: "03",
        docSuffix: "stories/03",
        story: "ختام: أقدم ساعة بحرية تعود إلى متحف البحرين الوطني",
        presenter: "خالد، سارة",
        type: "تقرير ختامي",
      }),
    ]),
    prompterSendRowKeys: Object.freeze(["01", "02"]),
    corrections: Object.freeze([
      Object.freeze({
        rowKey: "01",
        sentAt: "N−0:55",
        changedAt: "N−0:38",
        finalPhrase: "مئتين وأربعين كيلومتراً",
        earlierPhrase: "مئتين وعشرين كيلومتراً",
      }),
    ]),
  }),
});
