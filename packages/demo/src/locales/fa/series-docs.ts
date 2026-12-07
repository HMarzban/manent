// Screenplay and outline blocks for Project 2 («کوچهٔ بادگیرها», Yazd TV series).
import type { LocaleBlockSpec } from "../types.ts";

export const FA_SERIES_PILOT_BLOCKS: readonly LocaleBlockSpec[] = Object.freeze(
  [
    {
      element: "scene_heading",
      text: "خارجی. حیاط کارگاه کاشی، یزد - صبح",
    },
    {
      element: "action",
      text: "سایهٔ بادگیر بلند روی حوض فیروزه‌ای می‌افتد. سهراب یزدی (۴۴) کاشی‌های لعاب‌خورده را روی تخته‌های چوبی می‌چیند و به درِ حیاط چشم می‌دوزد.",
    },
    { element: "character", text: "سهراب" },
    {
      element: "dialogue",
      text: "باد امروز از سمت تفت می‌آید؛ کوره زودتر گرم می‌شود.",
    },
    {
      element: "scene_heading",
      text: "داخلی. راهروی بادگیر - ظهر",
    },
    {
      element: "action",
      text: "نور از شیشه‌های رنگی روی طاقچه می‌تابد. نرگس طباطبایی (۳۶)، معمار مرمت، دفترچهٔ چرمی تقسیم آب را از قفسه برمی‌دارد.",
    },
    { element: "character", text: "نرگس" },
    {
      element: "dialogue",
      text: "اگر این دفتر را بدون ثبت رسمی تحویل بدهیم، دیگر هیچ‌کس مسیر قدیم سنگاب را به یاد نمی‌آورد.",
    },
    { element: "character", text: "سهراب" },
    {
      element: "dialogue",
      text: "پدربزرگ همیشه می‌گفت آب کویر با امضا جریان پیدا نمی‌کند، با امانت‌داری می‌ماند.",
    },
    {
      element: "scene_heading",
      text: "داخلی. کارگاه استاد کاظم - عصر",
    },
    {
      element: "action",
      text: "استاد کاظم (۶۸) رنگ لاجورد را در کاسهٔ سفالی می‌ساید. پریسا (۲۵) طرح تازهٔ سردر حیاط را مقابل او باز می‌کند.",
    },
    { element: "character", text: "استاد کاظم" },
    {
      element: "dialogue",
      text: "این رنگ اگر دو روز استراحت نکند، توی کوره کدر می‌شود. کار خوب عجله برنمی‌دارد.",
    },
    {
      element: "scene_heading",
      text: "خارجی. مظهر قنات - غروب",
    },
    {
      element: "action",
      text: "صدای آب خنک از پله‌های سنگی بالا می‌آید. نرگس و سهراب با چراغ‌قوه به نشانه‌های حک‌شده روی دیوار خشتی نگاه می‌کنند.",
    },
    { element: "character", text: "نرگس" },
    {
      element: "dialogue",
      text: "این علامت‌ها همان نقشهٔ گمشدهٔ شاخهٔ شمالی است.",
    },
    { element: "character", text: "سهراب" },
    {
      element: "dialogue",
      text: "پس از فردا صبح، پیش از نشست محله، کار اندازه‌گیری را شروع می‌کنیم.",
    },
  ],
);

export const FA_SERIES_OUTLINE_102_BLOCKS: readonly LocaleBlockSpec[] =
  Object.freeze([
    { element: "act_break", kind: "new_act", text: "پردهٔ اول" },
    {
      element: "scene_heading",
      text: "ثبت نشانه‌های قنات",
      synopsis: "نرگس از سنگ‌نبشته‌های راهروی آب نسخه‌برداری می‌کند.",
    },
    {
      element: "scene_heading",
      text: "آمدن خریدار کارگاه",
      synopsis: "نمایندهٔ پروژهٔ هتل‌سازی پیشنهاد تازه‌ای به سهراب می‌دهد.",
    },
    {
      element: "scene_heading",
      text: "سکوت استاد کاظم",
      synopsis: "استاد کاظم کلید کورهٔ قدیمی را به پریسا می‌سپارد.",
    },
    { element: "act_break", kind: "new_act", text: "پردهٔ دوم" },
    {
      element: "scene_heading",
      text: "خشک شدن ناگهانی حوض",
      synopsis: "جریان شاخهٔ فرعی قنات در میانهٔ روز کم می‌شود.",
    },
    {
      element: "scene_heading",
      text: "یافتن سنگ‌بند قدیمی",
      synopsis: "سهراب و نرگس با کمک همسایه‌ها مسیر مسدود را باز می‌کنند.",
    },
    {
      element: "scene_heading",
      text: "قرار نشست محله",
      synopsis: "اهالی کوچه پای درخواست ثبت میراث کارگاه را امضا می‌کنند.",
    },
  ]);
