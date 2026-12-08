// Manent landing page: Global Studio Workbench (#languages).
// Interactive 5-locale studio flip, UTC-noon multi-calendar air-date strip,
// RTL beam-splitter broadcast prompter glass, and live Arabic/Persian/Latin orthographic search.
// Zero external dependencies, strict CSP (class/data-attribute states, DOM nodes only, offline-safe).
(() => {
  "use strict";

  const win = window;
  const doc = document;
  const root = doc.documentElement;
  const bench = doc.querySelector("[data-inst-global]");
  if (!bench) return;

  const qs = (sel, ctx = bench) => ctx.querySelector(sel);
  const all = (sel, ctx = bench) => [...ctx.querySelectorAll(sel)];
  const reducedMedia = matchMedia("(prefers-reduced-motion: reduce)");
  const isStill = () =>
    reducedMedia.matches ||
    root.dataset.motion === "reduce" ||
    root.dataset.motion === "paused";

  const t = (key, fallback, vars) => {
    if (win.ManentI18n && typeof win.ManentI18n.t === "function") {
      return win.ManentI18n.t(key, fallback, vars);
    }
    if (!vars) return fallback;
    return String(fallback).replace(/\{(\w+)\}/g, (_, k) =>
      Object.hasOwn(vars, k) ? String(vars[k]) : `{${k}}`,
    );
  };
  const fmtNum = (n) => win.ManentI18n?.formatNumber?.(n) ?? String(n);
  const pageDir = () => win.ManentI18n?.getDir?.() || root.dir || "ltr";

  // ---------- 1. Authentic Five-Studio Folios & Broadcast Cues ----------
  const STUDIOS = {
    en: {
      id: "en",
      autonym: "English",
      dir: "ltr",
      defaultCal: "gregory",
      weekStart: 1,
      studioName: "Lanternfield",
      breadcrumb: "Library › Writers' room",
      avatar: "DR",
      docTitle: "The Long Night · p. 14",
      sceneHead: "14 EXT. ARDLE SLIP - BEFORE DAWN",
      char: "CAL",
      dialogue:
        "Then we don't go. The fog won't lift before noon, and every page stays locked until the tide turns.",
      note: "Dana Reyes: Keep Cal's reply dry — let the pause carry the beat before the foghorn.",
      receiptKey: "lab.receiptLatin",
      receiptFallback: "1:1 PDF match · 54 lines/page · 0 px drift",
      cue: "Last tram left the city centre at twenty past twelve, and morning buses are diverting past Kell Street depot.",
      airHour: 18,
      showTitle: "Lannick One News · 18:00",
    },
    ar: {
      id: "ar",
      autonym: "العربية",
      dir: "rtl",
      defaultCal: "islamic-umalqura",
      weekStart: 0,
      studioName: "استوديو الخليج",
      breadcrumb: "المكتبة ‹ 5 مشاريع",
      avatar: "ر",
      docTitle: "رمال الخور · المسودة البيضاء",
      sceneHead: "خارجي. رصيف خور دبي - فجر",
      char: "راشد",
      dialogue:
        "أصغِ للخشب قبل أن تصل الحفارات، الدفتر ما زال في المخزن السفلي.",
      note: "نورة: أبقِ وقفة الشريط الصوتي قبل دخول راشد.",
      printDocTitle: "The Long Night · 12A (LTR paper)",
      printSceneHead: "12A INT. HARBOUR OFFICE - NIGHT 12A",
      printChar: "MAREN",
      printDialogue:
        "Hold berth four until the fog clears. If he slips the lines early, we lose the quay.",
      printNote:
        "54 lines/page · 0 px drift · Print sheets keep fixed left-to-right pagination.",
      cue: "انطلقت فجر اليوم التجارب التشغيلية لقطار الخليج بين الدوحة والرياض وفق الجدول المعلن.",
      airHour: 20,
      showTitle: "نشرة الخليج المسائية · 20:00",
    },
    fa: {
      id: "fa",
      autonym: "فارسی",
      dir: "rtl",
      defaultCal: "persian",
      weekStart: 6,
      studioName: "استودیو نگارش",
      breadcrumb: "کتابخانه ‹ ۵ پروژه",
      avatar: "ف",
      docTitle: "ایستگاه آخر باران · پیش‌نویس سفید",
      sceneHead: "داخلی. آپاراتخانهٔ سینما خورشید - شب",
      char: "فرهاد",
      dialogue:
        "این حلقه را با عجله نبند مهتاب، نیمی از صدای شهر توی همین نوار مانده.",
      note: "مهتاب: مکث پیش از دیالوگ فرهاد صحنه را عمیق‌تر می‌کند؛ نگهش دارید.",
      printDocTitle: "The Long Night · 12A (LTR paper)",
      printSceneHead: "12A EXT. EAST CHANNEL - NIGHT 12A",
      printChar: "IDA",
      printDialogue:
        "The channel light went out ten minutes ago. Either the ferry turns back now, or we guide her in by horn.",
      printNote:
        "54 lines/page · 0 px drift · Print sheets keep fixed left-to-right pagination.",
      cue: "حرکت آزمایشی قطار برقی حومهٔ تهران و کرج از بامداد امروز با حضور کارشناسان آغاز شد.",
      airHour: 21,
      showTitle: "بخش خبری ساعت ۲۱ · 21:00",
    },
    fr: {
      id: "fr",
      autonym: "Français",
      dir: "ltr",
      defaultCal: "gregory",
      weekStart: 1,
      studioName: "Atelier Scénario",
      breadcrumb: "Bibliothèque › 5 projets",
      avatar: "CL",
      docTitle: "Le Dernier Train de Lyon · p. 14",
      sceneHead: "EXT. QUAI 4, LYON PART-DIEU - NUIT",
      char: "CLAIRE",
      dialogue:
        "«\u202FNe libérez pas la voie 4\u202F: ce wagon transporte l’orgue de 1954.\u202F»",
      note: "Julien\u202F: gardez le silence ferroviaire juste avant la réplique.",
      receiptKey: "lab.receiptFrench",
      receiptFallback: "French spacing & Ÿ in PDF · 54 lines/page · 0 px drift",
      cue: "À l’heure pile — premiers essais nocturnes réussis entre Marseille et Nice sur la nouvelle ligne.",
      airHour: 20,
      showTitle: "Journal de 20 Heures · 20:00",
    },
    es: {
      id: "es",
      autonym: "Español",
      dir: "ltr",
      defaultCal: "gregory",
      weekStart: 1,
      studioName: "Estudio Guion",
      breadcrumb: "Biblioteca › 5 proyectos",
      avatar: "MT",
      docTitle: "Niebla en el Mirador · p. 14",
      sceneHead: "EXT. ESTACIÓN DEL FUNICULAR - AMANECER",
      char: "MATEO",
      dialogue:
        "¿Escuchas esa polea? ¡El plano municipal sigue detrás del tablero!",
      note: "Valeria: deja respirar el silencio antes de abrir el cajón.",
      receiptKey: "lab.receiptLatin",
      receiptFallback: "1:1 PDF match · 54 lines/page · 0 px drift",
      cue: "Al toque de la hora, comienzan las pruebas nocturnas del tren eléctrico hacia el puerto.",
      airHour: 21,
      showTitle: "Informativo Nocturno · 21:00",
    },
  };

  // ---------- 2. UTC-Noon Multi-Calendar Formatting (Exact Manent ICU Rules) ----------
  const DAY_MS = 86_400_000;
  const MIN_ISO_MS = Date.UTC(2020, 0, 1, 12, 0, 0);
  const MAX_ISO_MS = Date.UTC(2035, 11, 31, 12, 0, 0);

  // Corrects 6 CLDR/ICU misspellings for Arabic + Persian Solar Hijri months.
  const AR_PERSIAN_MONTHS = [
    "فروردين",
    "أرديبهشت",
    "خرداد",
    "تير",
    "مرداد",
    "شهريور",
    "مهر",
    "آبان",
    "آذر",
    "دي",
    "بهمن",
    "إسفند",
  ];

  const pad2 = (n) => String(n).padStart(2, "0");

  const isoToUtcNoon = (iso) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    if (!m) return Date.UTC(2026, 11, 8, 12, 0, 0);
    return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0);
  };

  const utcNoonToIso = (ms) => {
    const d = new Date(ms);
    return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
  };

  const intlTagFor = (locale, cal) => {
    if (locale === "ar") {
      if (cal === "gregory") return "ar-u-ca-gregory-nu-latn";
      return `ar-u-ca-${cal}-nu-latn`;
    }
    if (locale === "fa") {
      return `fa-IR-u-ca-${cal}-nu-arabext`;
    }
    const base =
      locale === "fr" ? "fr-FR" : locale === "es" ? "es-ES" : "en-GB";
    return `${base}-u-ca-${cal}-nu-latn`;
  };

  const weekStartFor = (cal, studioId) => {
    if (cal === "persian") return 6; // Saturday
    if (cal === "islamic-umalqura") return 0; // Sunday
    return studioId === "ar" ? 0 : 1; // Sunday for GCC Arabic, Monday for EN/FR/ES
  };

  const formatCalendarFull = (ms, locale, cal) => {
    const tag = intlTagFor(locale, cal);
    const d = new Date(ms);
    try {
      if (locale === "ar" && cal === "persian") {
        const partsFmt = new Intl.DateTimeFormat("en-u-ca-persian-nu-latn", {
          year: "numeric",
          month: "numeric",
          day: "numeric",
          timeZone: "UTC",
        });
        const parts = Object.fromEntries(
          partsFmt.formatToParts(d).map((p) => [p.type, p.value]),
        );
        const monthIdx = Math.max(0, Math.min(11, Number(parts.month) - 1));
        return `${parts.day} ${AR_PERSIAN_MONTHS[monthIdx]} ${parts.year}`;
      }
      const monthStyle =
        locale === "fa"
          ? "short"
          : cal !== "gregory" && locale !== "ar"
            ? "long"
            : "short";
      const fmt = new Intl.DateTimeFormat(tag, {
        day: "numeric",
        month: monthStyle,
        year: "numeric",
        timeZone: "UTC",
      });
      return fmt.format(d);
    } catch {
      return utcNoonToIso(ms);
    }
  };

  const formatDayCell = (ms, locale, cal) => {
    const tag = intlTagFor(locale, cal);
    const d = new Date(ms);
    try {
      const wk = new Intl.DateTimeFormat(tag, {
        weekday: "narrow",
        timeZone: "UTC",
      }).format(d);
      const day = new Intl.DateTimeFormat(tag, {
        day: "numeric",
        timeZone: "UTC",
      }).format(d);
      return { wk, day };
    } catch {
      return { wk: "·", day: String(d.getUTCDate()) };
    }
  };

  // ---------- 3. Exact Arabic/Persian + Latin Orthographic Normalisation ----------
  const ARABIC_NORM_TRIGGER =
    /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0622-\u0626\u0629\u0640\u0649\u0671\u06A9\u06C0\u06CC\u06D5]/;
  const ARABIC_CHAR_MAP = {
    "\u0622": "\u0627", // آ -> ا
    "\u0623": "\u0627", // أ -> ا
    "\u0625": "\u0627", // إ -> ا
    "\u0671": "\u0627", // ٱ -> ا
    "\u0629": "\u0647", // ة -> ه
    "\u06C0": "\u0647", // ۀ -> ه
    "\u06D5": "\u0647", // ە -> ه
    "\u0649": "\u064A", // ى -> ي
    "\u06CC": "\u064A", // ی -> ي
    "\u0626": "\u064A", // ئ -> ي
    "\u0624": "\u0648", // ؤ -> و
    "\u06A9": "\u0643", // ک -> ك
  };
  const COMBINING_MARKS = /\p{Mn}/gu;
  const ARABIC_STRIP = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/;
  const SEARCH_SPACES = new RegExp("[\\s\\u200c]+", "g");

  // Maps normalised string characters back to source UTF-16 code unit indices for true highlight spans.
  const normalizeWithMap = (text) => {
    let norm = "";
    const starts = [];
    const ends = [];
    let prevSpace = true;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch === "\u200c" || /\s/.test(ch)) {
        if (!prevSpace) {
          norm += " ";
          starts.push(i);
          ends.push(i + 1);
          prevSpace = true;
        }
        continue;
      }
      if (ARABIC_STRIP.test(ch)) continue;
      const mapped = Object.hasOwn(ARABIC_CHAR_MAP, ch)
        ? ARABIC_CHAR_MAP[ch]
        : ch;
      const folded = mapped
        .normalize("NFD")
        .replace(COMBINING_MARKS, "")
        .toLowerCase();
      if (!folded) continue;
      for (const fch of folded) {
        norm += fch;
        starts.push(i);
        ends.push(i + 1);
        prevSpace = false;
      }
    }
    if (norm.endsWith(" ")) {
      norm = norm.slice(0, -1);
      starts.pop();
      ends.pop();
    }
    return { norm, starts, ends };
  };

  const normalizeQuery = (raw) => {
    let out = raw;
    if (ARABIC_NORM_TRIGGER.test(out)) {
      out = out.replace(
        new RegExp(ARABIC_NORM_TRIGGER.source, "g"),
        (ch) => ARABIC_CHAR_MAP[ch] ?? "",
      );
    }
    return out
      .normalize("NFD")
      .replace(COMBINING_MARKS, "")
      .toLowerCase()
      .replace(SEARCH_SPACES, " ")
      .trim();
  };

  const detectFoldingRules = (raw) => {
    const rules = [];
    if (/[أإآٱ]/.test(raw)) rules.push("\u2066أ/إ/آ→ا\u2069");
    if (/[\u064B-\u065F\u0670]/.test(raw))
      rules.push(t("lab.fold.harakat", "harakat"));
    if (/\u0640/.test(raw)) rules.push(t("lab.fold.tatweel", "tatweel"));
    if (/[کك]/.test(raw)) rules.push("\u2066ک/ك\u2069");
    if (/[یيئى]/.test(raw)) rules.push("\u2066ی/ي\u2069");
    if (/\u200c/.test(raw) || /\s/.test(raw.trim()))
      rules.push(t("lab.fold.zwnj", "ZWNJ"));
    if (/[éèêëàâçîïôùûüñáíóú]/i.test(raw) || /[a-z]/i.test(raw))
      rules.push(t("lab.fold.accents", "accents"));
    return rules.length ? rules.join(" · ") : t("lab.fold.exact", "exact");
  };

  const SEARCH_INDEX = [
    {
      studio: "استوديو الخليج",
      dir: "rtl",
      text: "دبي: الأرشيف السينمائي وأخبار نشرة الخليج · رمال الخور",
    },
    {
      studio: "استوديو الخليج",
      dir: "rtl",
      text: "قطار الخليج: التجارب التشغيلية بين الدوحة والرياض",
    },
    {
      studio: "استودیو نگارش",
      dir: "rtl",
      text: "نمایشگاه کتاب‌های خطی کتابخانهٔ ملی · کوچهٔ بادگیرها",
    },
    {
      studio: "استودیو نگارش",
      dir: "rtl",
      text: "ایستگاه آخر باران · آپاراتخانهٔ سینما خورشید",
    },
    {
      studio: "Atelier Scénario",
      dir: "ltr",
      text: "Atelier Scénario · Le Dernier Train de Lyon",
    },
    {
      studio: "Estudio Guion",
      dir: "ltr",
      text: "Estudio Guion · Estación del funicular",
    },
    {
      studio: "Lanternfield",
      dir: "ltr",
      text: "The Long Night · Lannick One News",
    },
  ].map((item) => ({ ...item, idx: normalizeWithMap(item.text) }));

  // ---------- 4. DOM References & State ----------
  const studioBtns = all("[data-gl-studio-btn]");
  const studioChrome =
    qs("[data-gl-chrome]") || qs(".gl-studio-head") || qs(".gl-studio-pane");
  const studioNameEl = qs("[data-gl-studio-name]");
  const breadcrumbEl = qs("[data-gl-breadcrumb]");
  const avatarEl = qs("[data-gl-avatar]");
  const viewGroup = qs("[data-gl-view-group]");
  const viewBtns = all("[data-gl-view-btn]");
  const paperEl = qs("[data-gl-paper]");
  const docTitleEl = qs("[data-gl-doc-title]");
  const sceneHeadEl = qs("[data-gl-scene-head]");
  const charEl = qs("[data-gl-char]");
  const dialogueEl = qs("[data-gl-dialogue]");
  const noteEl = qs("[data-gl-note]");
  const receiptEl = qs("[data-gl-receipt]");

  const calBtns = all("[data-gl-cal-btn]");
  const isoEl = qs("[data-gl-iso]");
  const prevDateBtn = qs("[data-gl-date-prev]");
  const nextDateBtn = qs("[data-gl-date-next]");
  const formattedDateEl = qs("[data-gl-date-formatted]");
  const airClockEl = qs(".gl-air-clock");
  const weekEl = qs("[data-gl-week]");
  const calNoteEl = qs("[data-gl-cal-note]");

  const modeBtns = all("[data-gl-mode-btn]");
  const prompterPanel = qs('[data-gl-panel="prompter"]');
  const searchPanel = qs('[data-gl-panel="search"]');
  const glassEl = qs("[data-gl-glass]");
  const chevronEl = qs("[data-gl-chevron]");
  const cueEl = qs("[data-gl-cue]");
  const mirrorBtn = qs("[data-gl-mirror-btn]");

  const searchInput = qs("[data-gl-search-input]");
  const chipBtns = all("[data-gl-chip]");
  const resultsEl = qs("[data-gl-search-results]");
  const traceEl = qs("[data-gl-search-trace]");
  const applyLocaleBtn = qs("[data-gl-apply-locale]");

  const STUDIO_SEARCH_SEEDS = {
    en: "الأَرْشِيف",
    ar: "الأَرْشِيف",
    fa: "كتاب ها",
    fr: "scenario",
    es: "estacion",
  };
  const bootLocale = win.ManentI18n?.getLocale?.();
  let activeStudio =
    bootLocale && STUDIOS[bootLocale]
      ? bootLocale
      : STUDIOS[bench.dataset.glStudio]
        ? bench.dataset.glStudio
        : "en";
  let activeView =
    STUDIOS[activeStudio].dir === "rtl"
      ? "reflow"
      : bench.dataset.glView === "print"
        ? "print"
        : "reflow";
  let activeCal =
    bootLocale && STUDIOS[bootLocale]
      ? STUDIOS[bootLocale].defaultCal
      : bench.dataset.glCal || STUDIOS[activeStudio].defaultCal;
  let activeIsoMs = isoToUtcNoon(isoEl?.textContent?.trim() || "2026-12-08");
  let activeMode = bench.dataset.glMode === "search" ? "search" : "prompter";
  let mirrored = bench.dataset.glMirror === "on";
  let searchDirty = false;
  let swapTimer = 0;

  // Ensure 7 clickable day buttons inside [data-gl-week]
  const ensureWeekButtons = () => {
    if (!weekEl) return [];
    let btns = all("[data-gl-day-idx]", weekEl);
    if (btns.length === 7) return btns;
    weekEl.textContent = "";
    btns = [];
    for (let i = 0; i < 7; i++) {
      const btn = doc.createElement("button");
      btn.type = "button";
      btn.className = "gl-day";
      btn.dataset.glDayIdx = String(i);
      weekEl.append(btn);
      btns.push(btn);
    }
    return btns;
  };
  const dayBtns = ensureWeekButtons();

  // Roving arrow-key navigation helper for radiogroups & tablists (RTL-aware)
  const bindRovingKeys = (buttons, activate) => {
    buttons.forEach((btn, idx) => {
      btn.addEventListener("keydown", (e) => {
        const rtl = root.dir === "rtl";
        let nextIdx = -1;
        if (e.key === "ArrowRight") nextIdx = rtl ? idx - 1 : idx + 1;
        else if (e.key === "ArrowLeft") nextIdx = rtl ? idx + 1 : idx - 1;
        else if (e.key === "Home") nextIdx = 0;
        else if (e.key === "End") nextIdx = buttons.length - 1;
        if (nextIdx === -1) return;
        e.preventDefault();
        const wrapped = (nextIdx + buttons.length) % buttons.length;
        const target = buttons[wrapped];
        if (!target) return;
        activate(target);
        target.focus();
      });
    });
  };

  // ---------- 5. Render Functions ----------
  const renderStudio = (animateSwap) => {
    const st = STUDIOS[activeStudio] || STUDIOS.en;
    const isRtlStudio = st.dir === "rtl";
    const showPrintProof = isRtlStudio && activeView === "print";
    bench.dataset.glStudio = st.id;
    bench.dataset.glView = activeView;

    for (const btn of studioBtns) {
      const checked = btn.dataset.glStudioBtn === st.id;
      btn.setAttribute("aria-checked", String(checked));
      btn.tabIndex = checked ? 0 : -1;
    }

    if (studioChrome) {
      studioChrome.dir = st.dir;
      studioChrome.dataset.script = st.dir;
    }
    if (studioNameEl) studioNameEl.textContent = st.studioName;
    if (breadcrumbEl) breadcrumbEl.textContent = st.breadcrumb;
    if (avatarEl) avatarEl.textContent = st.avatar;

    if (viewGroup) viewGroup.hidden = !isRtlStudio;
    for (const btn of viewBtns) {
      const isReflow = btn.dataset.glViewBtn === "reflow";
      btn.setAttribute(
        "aria-pressed",
        String(btn.dataset.glViewBtn === activeView),
      );
      btn.textContent = isReflow
        ? t("lab.viewReflow", "Reflow RTL")
        : t("lab.viewPrint", "Invariant print");
    }

    const paintPaper = () => {
      if (paperEl) {
        paperEl.dir = showPrintProof ? "ltr" : st.dir;
        paperEl.dataset.paperMode =
          isRtlStudio && !showPrintProof ? "reflow" : "print";
        paperEl.dataset.script = isRtlStudio && !showPrintProof ? "rtl" : "ltr";
      }
      if (docTitleEl) {
        docTitleEl.dir = showPrintProof ? pageDir() : st.dir;
        docTitleEl.dataset.script = showPrintProof ? pageDir() : st.dir;
        docTitleEl.textContent = showPrintProof
          ? t("lab.printDocTitle", st.printDocTitle)
          : st.docTitle;
      }
      if (sceneHeadEl) {
        sceneHeadEl.textContent = showPrintProof
          ? st.printSceneHead
          : st.sceneHead;
      }
      if (charEl) charEl.textContent = showPrintProof ? st.printChar : st.char;
      if (dialogueEl) {
        dialogueEl.textContent = showPrintProof
          ? st.printDialogue
          : st.dialogue;
      }
      if (noteEl) {
        noteEl.dir = showPrintProof ? pageDir() : st.dir;
        noteEl.dataset.script = showPrintProof ? pageDir() : st.dir;
        noteEl.textContent = showPrintProof
          ? t("lab.printNote", st.printNote)
          : st.note;
      }
      if (receiptEl) {
        if (isRtlStudio) {
          receiptEl.textContent = showPrintProof
            ? t(
                "lab.receiptPrint",
                "RTL interface · Fixed LTR print · 54 lines/page · 0 px drift",
              )
            : t(
                "lab.receiptReflow",
                "RTL drafting · Native RTL EPUB 3 & Word (.docx)",
              );
        } else {
          receiptEl.textContent = t(st.receiptKey, st.receiptFallback);
        }
      }
    };

    if (animateSwap && paperEl && !isStill()) {
      clearTimeout(swapTimer);
      paperEl.classList.add("is-swapping");
      paintPaper();
      swapTimer = setTimeout(() => {
        paperEl.classList.remove("is-swapping");
      }, 150);
    } else {
      paperEl?.classList.remove("is-swapping");
      paintPaper();
    }

    if (applyLocaleBtn) {
      const currentPageLocale = win.ManentI18n?.getLocale?.() || "en";
      const sameAsPage = currentPageLocale === st.id;
      applyLocaleBtn.hidden = sameAsPage;
      applyLocaleBtn.textContent = t(
        "lab.applyLocale",
        "View this site in {autonym}",
        { autonym: st.autonym },
      );
    }
  };

  const renderCalendar = () => {
    bench.dataset.glCal = activeCal;
    const st = STUDIOS[activeStudio] || STUDIOS.en;
    const calLocale =
      activeCal === "persian" && st.id !== "ar" && st.id !== "fa"
        ? "fa"
        : activeCal === "islamic-umalqura" && st.id !== "ar" && st.id !== "fa"
          ? "ar"
          : st.id;
    const isRtlCal = calLocale === "ar" || calLocale === "fa";

    for (const btn of calBtns) {
      const checked = btn.dataset.glCalBtn === activeCal;
      btn.setAttribute("aria-checked", String(checked));
      btn.tabIndex = checked ? 0 : -1;
    }

    const iso = utcNoonToIso(activeIsoMs);
    if (isoEl) isoEl.textContent = iso;
    if (formattedDateEl) {
      formattedDateEl.dir = isRtlCal ? "rtl" : "ltr";
      formattedDateEl.dataset.script = isRtlCal ? "rtl" : "ltr";
      formattedDateEl.textContent = formatCalendarFull(
        activeIsoMs,
        calLocale,
        activeCal,
      );
    }
    if (airClockEl) {
      airClockEl.textContent = `${pad2(st.airHour || 18)}:00 · T=2:30`;
    }

    const weekStart = weekStartFor(activeCal, calLocale);
    const activeDow = new Date(activeIsoMs).getUTCDay();
    const offset = (activeDow - weekStart + 7) % 7;
    const startMs = activeIsoMs - offset * DAY_MS;

    if (weekEl) {
      weekEl.dir = isRtlCal ? "rtl" : "ltr";
      weekEl.dataset.script = isRtlCal ? "rtl" : "ltr";
    }

    dayBtns.forEach((btn, idx) => {
      const cellMs = startMs + idx * DAY_MS;
      const cellIso = utcNoonToIso(cellMs);
      const { wk, day } = formatDayCell(cellMs, calLocale, activeCal);
      const active = cellIso === iso;
      const fullLabel = `${formatCalendarFull(cellMs, calLocale, activeCal)} (${cellIso})`;
      btn.dataset.glDayIso = cellIso;
      btn.setAttribute("aria-pressed", String(active));
      btn.removeAttribute("aria-label");
      btn.title = fullLabel;
      btn.textContent = "";
      const wkSpan = doc.createElement("span");
      wkSpan.className = "gl-day-wk";
      wkSpan.textContent = wk;
      const numSpan = doc.createElement("span");
      numSpan.className = "gl-day-num";
      numSpan.textContent = day;
      const srSpan = doc.createElement("span");
      srSpan.className = "m-sr";
      srSpan.textContent = `, ${fullLabel}`;
      btn.append(wkSpan, doc.createTextNode(" "), numSpan, srSpan);
    });

    if (calNoteEl) {
      calNoteEl.hidden = activeCal !== "islamic-umalqura";
      calNoteEl.textContent = t(
        "lab.calNote",
        "Umm al-Qura tabular dates may differ by one day from local crescent sighting.",
      );
    }
  };

  const renderPrompter = () => {
    const st = STUDIOS[activeStudio] || STUDIOS.en;
    const isRtl = st.dir === "rtl";
    bench.dataset.glMirror = mirrored ? "on" : "off";

    if (glassEl) {
      glassEl.dir = st.dir;
      glassEl.dataset.mirrored = String(mirrored);
    }
    if (chevronEl) {
      chevronEl.textContent = isRtl ? "◀" : "▶";
    }
    if (cueEl) {
      cueEl.dataset.script = st.dir;
      cueEl.textContent = st.cue;
    }
    if (mirrorBtn) {
      mirrorBtn.setAttribute("aria-pressed", String(mirrored));
      mirrorBtn.textContent = mirrored
        ? t("lab.mirrored", "Mirrored")
        : t("lab.mirror", "Mirror glass");
    }
  };

  const renderSearch = () => {
    if (!resultsEl || !searchInput) return;
    const raw = searchInput.value.trim();
    const normQ = normalizeQuery(raw);

    for (const chip of chipBtns) {
      const chipVal = chip.dataset.glChip || chip.textContent.trim();
      chip.setAttribute("aria-pressed", String(raw === chipVal));
    }

    resultsEl.textContent = "";

    if (!normQ) {
      const li = doc.createElement("li");
      li.className = "gl-result-item";
      li.textContent = t(
        "lab.searchEmpty",
        "Type or pick a variant above to test orthographic folding.",
      );
      resultsEl.append(li);
      if (traceEl) {
        traceEl.textContent = t(
          "lab.traceDefault",
          "Folded: أ/إ/آ→ا · ک/ك · ی/ي · harakat · tatweel · ZWNJ · accents",
        );
      }
      return;
    }

    const hits = [];
    for (const item of SEARCH_INDEX) {
      const pos = item.idx.norm.indexOf(normQ);
      if (pos !== -1) hits.push({ item, pos });
    }

    if (hits.length === 0) {
      const li = doc.createElement("li");
      li.className = "gl-result-item";
      li.textContent = t(
        "lab.searchNoMatch",
        "No studio lines matched — try a variant chip above.",
      );
      resultsEl.append(li);
      if (traceEl) {
        traceEl.textContent = `${raw} → ${normQ} (${fmtNum(0)})`;
      }
      return;
    }

    for (const { item, pos } of hits.slice(0, 3)) {
      const li = doc.createElement("li");
      li.className = "gl-result-item";
      li.dir = item.dir;
      li.dataset.script = item.dir;

      const textSpan = doc.createElement("span");
      const startOrig = item.idx.starts[pos] ?? 0;
      const endOrig = item.idx.ends[pos + normQ.length - 1] ?? item.text.length;

      if (startOrig > 0) {
        textSpan.append(doc.createTextNode(item.text.slice(0, startOrig)));
      }
      const mark = doc.createElement("mark");
      mark.className = "gl-hit";
      mark.textContent = item.text.slice(startOrig, endOrig);
      textSpan.append(mark);
      if (endOrig < item.text.length) {
        textSpan.append(doc.createTextNode(item.text.slice(endOrig)));
      }

      const studioSpan = doc.createElement("span");
      studioSpan.className = "gl-result-studio";
      studioSpan.textContent = item.studio;

      li.append(textSpan, studioSpan);
      resultsEl.append(li);
    }

    if (traceEl) {
      const rules = detectFoldingRules(raw);
      traceEl.textContent = t("lab.traceMatched", "{count} matched · {rules}", {
        count: fmtNum(hits.length),
        rules,
      });
    }
  };

  const renderCastMode = () => {
    bench.dataset.glMode = activeMode;
    for (const btn of modeBtns) {
      const isSearch = btn.dataset.glModeBtn === "search";
      const selected = btn.dataset.glModeBtn === activeMode;
      btn.setAttribute("aria-selected", String(selected));
      btn.tabIndex = selected ? 0 : -1;
      btn.textContent = isSearch
        ? t("lab.modeSearch", "Smart search")
        : t("lab.modePrompter", "Prompter glass");
    }
    if (prompterPanel) prompterPanel.hidden = activeMode !== "prompter";
    if (searchPanel) searchPanel.hidden = activeMode !== "search";
    if (mirrorBtn) mirrorBtn.hidden = activeMode !== "prompter";
    if (activeMode === "prompter") renderPrompter();
    else renderSearch();
  };

  const renderAll = (animateSwap) => {
    renderStudio(animateSwap);
    renderCalendar();
    renderCastMode();
  };

  // ---------- 6. Event Wiring ----------
  const selectStudio = (id, animateSwap = true) => {
    if (!STUDIOS[id]) return;
    activeStudio = id;
    activeCal = STUDIOS[id].defaultCal;
    if (STUDIOS[id].dir === "rtl") activeView = "reflow";
    renderAll(animateSwap);
  };

  for (const btn of studioBtns) {
    btn.addEventListener("click", () => selectStudio(btn.dataset.glStudioBtn));
  }
  bindRovingKeys(studioBtns, (btn) => selectStudio(btn.dataset.glStudioBtn));

  for (const btn of viewBtns) {
    btn.addEventListener("click", () => {
      activeView = btn.dataset.glViewBtn === "print" ? "print" : "reflow";
      renderStudio(true);
    });
  }

  const selectCal = (cal) => {
    if (!["gregory", "persian", "islamic-umalqura"].includes(cal)) return;
    activeCal = cal;
    renderCalendar();
  };

  for (const btn of calBtns) {
    btn.addEventListener("click", () => selectCal(btn.dataset.glCalBtn));
  }
  bindRovingKeys(calBtns, (btn) => selectCal(btn.dataset.glCalBtn));

  const stepDate = (deltaDays) => {
    const next = activeIsoMs + deltaDays * DAY_MS;
    if (next < MIN_ISO_MS || next > MAX_ISO_MS) return;
    activeIsoMs = next;
    renderCalendar();
  };

  prevDateBtn?.addEventListener("click", () => stepDate(-1));
  nextDateBtn?.addEventListener("click", () => stepDate(1));

  for (const btn of dayBtns) {
    btn.addEventListener("click", () => {
      const iso = btn.dataset.glDayIso;
      if (!iso) return;
      activeIsoMs = isoToUtcNoon(iso);
      renderCalendar();
    });
  }

  const selectMode = (mode) => {
    activeMode = mode === "search" ? "search" : "prompter";
    renderCastMode();
  };

  for (const btn of modeBtns) {
    btn.addEventListener("click", () => selectMode(btn.dataset.glModeBtn));
  }
  bindRovingKeys(modeBtns, (btn) => selectMode(btn.dataset.glModeBtn));

  mirrorBtn?.addEventListener("click", () => {
    mirrored = !mirrored;
    renderPrompter();
  });

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      searchDirty = true;
      renderSearch();
    });
  }
  for (const chip of chipBtns) {
    chip.addEventListener("click", () => {
      if (!searchInput) return;
      searchDirty = true;
      searchInput.value = chip.dataset.glChip || chip.textContent.trim();
      renderSearch();
    });
  }

  applyLocaleBtn?.addEventListener("click", () => {
    win.ManentI18n?.setLocale?.(activeStudio);
  });

  const seedSearchForStudio = (studioId) => {
    if (!searchInput || searchDirty) return;
    const firstChip = chipBtns[0];
    searchInput.value =
      STUDIO_SEARCH_SEEDS[studioId] ||
      firstChip?.dataset.glChip ||
      firstChip?.textContent?.trim() ||
      "الأَرْشِيف";
  };

  // Stay in sync when the visitor changes site language from masthead/drawer/⌘K
  win.addEventListener("manent:locale-change", (e) => {
    const nextLoc = e?.detail?.locale || win.ManentI18n?.getLocale?.();
    if (nextLoc && STUDIOS[nextLoc]) {
      activeStudio = nextLoc;
      activeCal = STUDIOS[nextLoc].defaultCal;
      if (STUDIOS[nextLoc].dir === "rtl") activeView = "reflow";
      seedSearchForStudio(activeStudio);
    }
    renderAll(false);
  });

  // Initial seed for Smart Search matching the active studio/page locale
  if (searchInput && !searchInput.value) {
    seedSearchForStudio(activeStudio);
  }

  renderAll(false);
})();
