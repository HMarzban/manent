// Manent landing page: animejs v4 scrollytelling & SVG choreography, multi-plane parallax,
// sticky stacking compression, mature studio playgrounds, unified Production/History switcher,
// REST API route explorer, ⌘K editor-preview provider, and canonical 24-Theme Studio Prism.
// Strict CSP: zero inline styles via setAttribute, zero external hosts, full reduced-motion parity.
(() => {
  "use strict";

  const win = window;
  const doc = document;
  const root = doc.documentElement;
  const all = (sel, ctx = doc) => [...ctx.querySelectorAll(sel)];
  const readLocal = (k) => {
    try {
      return win.localStorage.getItem(k);
    } catch {
      return null;
    }
  };
  const writeLocal = (k, v) => {
    try {
      win.localStorage.setItem(k, v);
    } catch {
      // storage disabled
    }
  };
  const reducedMedia = matchMedia("(prefers-reduced-motion: reduce)");
  const forcedColors = matchMedia("(forced-colors: active)");
  const hoverFine = matchMedia("(hover: hover) and (pointer: fine)");

  const isStill = () =>
    reducedMedia.matches ||
    forcedColors.matches ||
    root.dataset.motion === "reduce" ||
    root.dataset.motion === "paused";

  const vendor = window.ManentVendor || {};
  const anime = vendor.anime || window.ManentAnime || null;

  const tr = (key, fallback, vars) => {
    if (win.ManentI18n && typeof win.ManentI18n.t === "function") {
      return win.ManentI18n.t(key, fallback, vars);
    }
    if (!vars || typeof fallback !== "string") return fallback;
    return fallback.replace(/\{(\w+)\}/g, (match, k) =>
      Object.hasOwn(vars, k) && vars[k] !== undefined ? String(vars[k]) : match,
    );
  };

  const fmtNum = (n) =>
    win.ManentI18n && typeof win.ManentI18n.formatNumber === "function"
      ? win.ManentI18n.formatNumber(n)
      : String(n);
  const pageDir = () => win.ManentI18n?.getDir?.() || root.dir || "ltr";
  const broadcastHourFor = () => {
    const loc = win.ManentI18n?.getLocale?.() || "en";
    if (loc === "fa" || loc === "es") return 21;
    if (loc === "ar" || loc === "fr") return 20;
    return 18;
  };

  const localeRenderers = [];
  const onLocaleChange = (fn) => {
    if (typeof fn === "function") localeRenderers.push(fn);
  };
  win.addEventListener("manent:locale-change", () => {
    for (const fn of localeRenderers) fn();
  });

  // ---------- 1. Hash Deep-Link Hooks & ⌘K Editor-Command Preview Provider ----------
  let activateProdTab = null;
  let activateTvView = null;

  const activateWriteTab = (panelId) => {
    const tab = doc.querySelector(
      `#write [role="tab"][aria-controls="${panelId}"]`,
    );
    if (tab && tab.getAttribute("aria-selected") !== "true") tab.click();
  };

  const prepareHashTarget = (id) => {
    if (id === "history") {
      activateProdTab?.("history");
      return doc.getElementById("revisions") || doc.getElementById("history");
    }
    if (id === "revisions") {
      activateProdTab?.("revisions");
      return doc.getElementById("revisions");
    }
    if (id === "series-room") {
      activateWriteTab("write-tv");
      activateTvView?.("board");
      return doc.getElementById("series-room") || doc.getElementById("write");
    }
    if (id.startsWith("write-")) {
      activateWriteTab(id);
      return doc.getElementById(id) || doc.getElementById("write");
    }
    return doc.getElementById(id);
  };

  win.ManentNav?.registerHashHook(prepareHashTarget);

  const toastPal = (msg) => win.ManentMotion?.toast(msg, { tone: "info" });
  const getDemoContext = (ctx) => {
    const grpJump = tr("js.pal.grp.jumpTo", "Jump to");
    const grpSug = tr("js.pal.grp.suggested", "Suggested here");
    if (ctx === "book") {
      return {
        caption: tr("js.pal.book.caption", "Book · Chapter 12 · Engine 3"),
        suggested: (jump) => [
          {
            group: grpSug,
            scope: "commands",
            label: tr(
              "js.pal.book.exportLabel",
              "Export facing spreads (PDF / EPUB 3)",
            ),
            hint: tr("js.pal.book.exportHint", "Whole book"),
            keywords: "export facing spreads pdf epub book",
            run: () => jump("#write-books"),
          },
          {
            group: grpSug,
            scope: "commands",
            label: tr("js.pal.book.checksLabel", "Open Book checks"),
            hint: tr("js.pal.book.checksHint", "Footnotes & targets"),
            keywords: "book checks footnotes targets",
            run: () =>
              toastPal(
                tr(
                  "js.pal.book.checksToast",
                  "Book checks: 0 empty footnotes, all chapters on target",
                ),
              ),
          },
          {
            group: grpSug,
            scope: "commands",
            label: tr("js.pal.book.dropCapLabel", "Toggle Drop cap on opening"),
            hint: tr("js.pal.book.dropCapHint", "Book Format Bar"),
            keywords: "drop cap opening book format bar",
            run: () => jump("#write-books"),
          },
        ],
      };
    }
    if (ctx === "locked") {
      return {
        caption: tr("js.pal.lock.caption", "Locked · Blue Revision"),
        suggested: (jump) => [
          {
            group: grpSug,
            scope: "commands",
            label: tr("js.pal.lock.issueLabel", "Issue Blue…"),
            hint: tr("js.pal.lock.issueHint", "14 pages revised"),
            keywords: "issue blue revision locked pages",
            run: () => jump("#revisions"),
          },
          {
            group: grpSug,
            scope: "commands",
            label: tr("js.pal.lock.sidesLabel", "Export Sides PDF…"),
            hint: tr("js.pal.lock.sidesHint", "Locked pages"),
            keywords: "export sides pdf locked pages",
            run: () =>
              toastPal(
                tr(
                  "js.pal.lock.sidesToast",
                  "Sides PDF keeps locked page numbers with other scenes struck through",
                ),
              ),
          },
          {
            group: grpSug,
            scope: "commands",
            label: tr("js.pal.lock.omitLabel", "Omit scene 18"),
            hint: tr("js.pal.lock.omitHint", "Keeps number"),
            keywords: "omit scene 18 locked",
            run: () =>
              toastPal(
                tr(
                  "js.pal.lock.omitToast",
                  "Scene 18 marked OMITTED — number preserved",
                ),
              ),
          },
        ],
      };
    }
    if (ctx === "rundown") {
      return {
        caption: tr("js.pal.rd.caption", "News Rundown · Inside Air Window"),
        suggested: (jump) => [
          {
            group: grpSug,
            scope: "commands",
            label: tr("js.pal.rd.sendLabel", "Send story to prompter"),
            hint: tr("js.pal.rd.sendHint", "Air window held"),
            keywords: "send story prompter air window",
            run: () => jump("#write-news"),
          },
          {
            group: grpSug,
            scope: "commands",
            label: tr("js.pal.rd.ctrlLabel", "Take control of Prompter"),
            hint: tr("js.pal.rd.ctrlHint", "Operator lease"),
            keywords: "take control prompter operator lease",
            run: () =>
              toastPal(
                tr(
                  "js.pal.rd.ctrlToast",
                  "Operator lease active · Play / Pause / Slow-Fast ready",
                ),
              ),
          },
          {
            group: grpSug,
            scope: "commands",
            label: tr("js.pal.rd.histLabel", "Open Rundown History"),
            hint: tr("js.pal.rd.histHint", "In the grid"),
            keywords: "rundown history grid diff",
            run: () => jump("#history"),
          },
        ],
      };
    }
    return {
      caption: tr("js.pal.dlg.caption", "Screenplay · Scene 4 · Dialogue"),
      suggested: [
        {
          group: grpJump,
          scope: "goto",
          label: tr("js.pal.dlg.maraLabel", "MARA's next line (p. 7)"),
          hint: tr("js.pal.dlg.maraHint", "3 more lines"),
          keywords: "mara next line dialogue jump",
          run: () =>
            toastPal(
              tr(
                "js.pal.dlg.maraToast",
                "Jumped to MARA's next line on page 7",
              ),
            ),
        },
        {
          group: grpSug,
          scope: "commands",
          label: tr("js.pal.dlg.dualLabel", "Dual dialogue"),
          hint: "⌘D",
          keywords: "dual dialogue",
          run: () =>
            toastPal(
              tr("js.pal.dlg.dualToast", "Dual dialogue applied · Undo"),
            ),
        },
        {
          group: grpSug,
          scope: "commands",
          label: tr("js.pal.dlg.renameLabel", "Rename character…"),
          hint: tr("js.pal.dlg.renameHint", "Single undo"),
          keywords: "rename character undo",
          run: () =>
            toastPal(
              tr(
                "js.pal.dlg.renameToast",
                "Rename character updates cues, dialogue and action in one undo",
              ),
            ),
        },
      ],
    };
  };

  let cachedCtxLocale = "";
  let cachedContexts = null;

  win.ManentNav?.registerPaletteProvider({
    get contexts() {
      const loc = win.ManentI18n?.getLocale?.() || "en";
      if (!cachedContexts || cachedCtxLocale !== loc) {
        cachedCtxLocale = loc;
        cachedContexts = [
          ["dialogue", tr("js.pal.ctx.dialogue", "Dialogue")],
          ["book", tr("js.pal.ctx.book", "Book")],
          ["locked", tr("js.pal.ctx.locked", "Locked")],
          ["rundown", tr("js.pal.ctx.rundown", "Rundown")],
        ];
      }
      return cachedContexts;
    },
    getAnchors: ({ jump }) =>
      [
        [
          tr("js.pal.anchor.film", "Format: Film & screenplay"),
          "#write-film",
          "film screenplay",
        ],
        [
          tr("js.pal.anchor.tv", "Format: TV & multi-cam"),
          "#write-tv",
          "tv multi-cam series room",
        ],
        [
          tr("js.pal.anchor.stage", "Format: Stage plays"),
          "#write-stage",
          "stage play theatre",
        ],
        [
          tr("js.pal.anchor.books", "Format: Books & Engine 3"),
          "#write-books",
          "books manuscript engine 3",
        ],
        [
          tr("js.pal.anchor.games", "Format: Games & Ink"),
          "#write-games",
          "games ink animation",
        ],
        [
          tr("js.pal.anchor.news", "Format: News & rundowns"),
          "#write-news",
          "news rundowns prompter podcast",
        ],
        [
          tr("js.pal.anchor.history", "Version History & Rundown diff"),
          "#history",
          "version history rundown diff",
        ],
        [
          tr("js.pal.anchor.languages", "Five languages & three calendars"),
          "#languages",
          "languages rtl calendars arabic persian french spanish",
        ],
      ].map(([label, hash, keywords]) => ({
        group: tr("ui.pal.groupPage", "On this page"),
        scope: "page",
        label,
        hint: hash,
        keywords,
        run: () => jump(hash),
      })),
    getTools: ({ switchToDemo }) => [
      {
        group: tr("js.pal.grp.pageTools", "Page tools"),
        scope: "tools",
        label: tr(
          "js.pal.tool.demoLabel",
          "Open interactive editor ⌘K preview",
        ),
        hint: tr("js.pal.tool.demoHint", "Dialogue · Book · Locked · Rundown"),
        keywords: "editor command palette preview demo",
        run: () => switchToDemo(),
      },
    ],
    getDemoStatus: (ctx) => getDemoContext(ctx).caption,
    handleQuery: (q, { close }) => {
      const numMatch = /^(lines|target)\s+(\d+)$/i.exec(q);
      if (numMatch) {
        const [, kind, rawNum] = numMatch;
        const num = fmtNum(rawNum);
        const isLines = kind.toLowerCase() === "lines";
        return [
          {
            group: tr("js.pal.grp.inlinePrompt", "Inline prompt"),
            scope: "settings",
            label: isLines
              ? tr("js.pal.q.setLines", "Set Lines per page to {num}", { num })
              : tr("js.pal.q.setTarget", "Set Target length to {num} pages", {
                  num,
                }),
            hint: tr("js.pal.q.enterUndo", "Enter · Undoable"),
            run: () => {
              close();
              toastPal(
                isLines
                  ? tr(
                      "js.pal.q.linesToast",
                      "Lines per page set to {num} · Undo",
                      { num },
                    )
                  : tr(
                      "js.pal.q.targetToast",
                      "Target length set to {num} pages · Undo",
                      { num },
                    ),
              );
            },
          },
        ];
      }
      const jumpMatch = /^(page|p|scene|sc)\s+(\d+)$/i.exec(q);
      if (jumpMatch) {
        const [, kind, rawNum] = jumpMatch;
        const num = fmtNum(rawNum);
        const isPage = /^p/i.test(kind);
        const label = isPage
          ? tr("js.pal.q.goPage", "Go to Page {num}", { num })
          : tr("js.pal.q.goScene", "Go to Scene {num}", { num });
        return [
          {
            group: tr("ui.pal.scopeGoto", "Go to"),
            scope: "goto",
            label,
            hint: tr("js.pal.q.exactMatch", "Exact match"),
            run: () => {
              close();
              toastPal(
                isPage
                  ? tr("js.pal.q.jumpedPage", "Jumped directly to Page {num}", {
                      num,
                    })
                  : tr(
                      "js.pal.q.jumpedScene",
                      "Jumped directly to Scene {num}",
                      { num },
                    ),
              );
            },
          },
        ];
      }
      return null;
    },
    getDemoItems: ({ ctx, jump, render, switchToSite }) => {
      const th = win.ManentTheme;
      const dark = th
        ? th.getScheme() === "dark"
        : root.dataset.siteTheme !== "light";
      const def = getDemoContext(ctx);
      const suggested =
        typeof def.suggested === "function"
          ? def.suggested(jump)
          : def.suggested;
      const grpSettings = tr("js.pal.grp.settingsHere", "Settings here");
      const grpGoTo = tr("ui.pal.scopeGoto", "Go to");
      const grpScripts = tr("ui.pal.scopeScripts", "Scripts");
      return [
        ...suggested,
        {
          group: grpSettings,
          scope: "settings",
          label: tr("ui.pal.darkMode", "Dark mode"),
          toggle: dark,
          keywords: "dark light theme scheme",
          run: () => {
            th?.setScheme(
              dark ? "light" : "dark",
              doc.getElementById("pg-palette-dialog"),
            );
            render();
          },
        },
        ...(th?.cyclePalette
          ? [
              {
                group: grpSettings,
                scope: "settings",
                label: tr("ui.pal.cyclePalette", "Cycle studio palette"),
                hint: th.getPaletteName(),
                keywords: "theme palette colour color",
                run: () => {
                  th.cyclePalette(doc.getElementById("pg-palette-dialog"));
                  render();
                },
              },
            ]
          : []),
        {
          group: grpSettings,
          scope: "settings",
          label: tr("js.pal.item.linesLabel", "Lines per page"),
          hint: tr("js.pal.item.linesHint", "Try: lines 52"),
          keywords: "lines 52 54 55",
          run: () =>
            toastPal(
              tr("js.pal.q.linesToast", "Lines per page set to {num} · Undo", {
                num: fmtNum(54),
              }),
            ),
        },
        {
          group: grpSettings,
          scope: "settings",
          label: tr("js.pal.item.targetLabel", "Target length"),
          hint: tr("js.pal.item.targetHint", "Try: target 110"),
          keywords: "target 110 pages",
          run: () =>
            toastPal(
              tr(
                "js.pal.q.targetToast",
                "Target length set to {num} pages · Undo",
                { num: fmtNum(110) },
              ),
            ),
        },
        {
          group: grpGoTo,
          scope: "goto",
          label: tr("ui.pal.compare", "Compare 11 tools"),
          hint: "compare.html",
          keywords: "compare tools",
          run: () => (location.href = "compare.html"),
        },
        {
          group: grpGoTo,
          scope: "goto",
          label: tr("ui.pal.designSystem", "Design system & 24 themes"),
          hint: "design-system.html",
          keywords: "design system themes",
          run: () => (location.href = "design-system.html"),
        },
        {
          group: grpGoTo,
          scope: "goto",
          label: tr(
            "js.pal.item.switchSiteLabel",
            "Switch to site & page navigation",
          ),
          hint: tr("js.pal.item.switchSiteHint", "Sections & pages"),
          keywords: "site navigation sections pages",
          run: () => switchToSite(),
        },
        {
          group: grpScripts,
          scope: "scripts",
          label: tr(
            "js.pal.item.scriptLongNight",
            "The Long Night (Feature · Blue Rev.)",
          ),
          hint: tr("js.pal.item.pagesShort", "{count} pp.", {
            count: fmtNum(104),
          }),
          keywords: "the long night feature blue revision",
          run: () => jump("#revisions"),
        },
        {
          group: grpScripts,
          scope: "scripts",
          label: tr(
            "js.pal.item.scriptSaltRoad",
            "The Salt Road (Book · Engine 3)",
          ),
          hint: tr("js.pal.item.pagesShort", "{count} pp.", {
            count: fmtNum(412),
          }),
          keywords: "the salt road book engine 3",
          run: () => jump("#write-books"),
        },
      ];
    },
  });

  // ---------- 2. Unified Scroll Engine: Parallax, Sticky Deck, Caliper & Ribbon ----------
  const parallaxEls = all("[data-parallax]");
  const stackSlots = all(".lp-stack-slot");
  stackSlots.forEach((slot, idx) => {
    slot.style.setProperty("--stack-i", String(idx));
  });
  const ribbonBand = doc.querySelector("[data-lp-ribbon]");
  const ribbonTracks = ribbonBand ? all(".lp-ribbon-track", ribbonBand) : [];
  const nativeViewTimeline =
    typeof CSS !== "undefined" &&
    typeof CSS.supports === "function" &&
    CSS.supports("animation-timeline", "view()");

  let scrollPending = false;
  const desktopQuery = matchMedia("(min-width: 62rem)");

  const updateScrollChoreography = () => {
    scrollPending = false;
    const vh = window.innerHeight || 800;
    const still = isStill();

    // Multi-plane parallax
    for (const el of parallaxEls) {
      if (still) {
        el.style.setProperty("--py", "0px");
        continue;
      }
      const speed = Number(el.dataset.parallax) || 0;
      const rect = el.getBoundingClientRect();
      if (rect.bottom < -120 || rect.top > vh + 120) continue;
      const center = (rect.top + rect.height * 0.5 - vh * 0.5) / vh;
      const shift = Math.max(-36, Math.min(36, center * speed * 145));
      el.style.setProperty("--py", `${shift.toFixed(1)}px`);
    }

    // Sticky stacking-card depth compression on desktop (solid surface + brightness depth)
    const useStack = !still && desktopQuery.matches;
    const isLight = root.dataset.siteTheme === "light";
    for (let i = 0; i < stackSlots.length; i++) {
      const card = stackSlots[i].querySelector(".lp-stack-card");
      if (!card) continue;
      if (!useStack || i === stackSlots.length - 1) {
        card.style.setProperty("--stack-scale", "1");
        card.style.setProperty("--stack-bright", "1");
        card.style.setProperty("--stack-y", "0px");
        continue;
      }
      const nextRect = stackSlots[i + 1].getBoundingClientRect();
      const progress = Math.max(
        0,
        Math.min(1, (vh * 0.85 - nextRect.top) / (vh * 0.65)),
      );
      const scale = 1 - progress * 0.038;
      const bright = 1 - progress * (isLight ? 0.06 : 0.2);
      const lift = -progress * 7;
      card.style.setProperty("--stack-scale", scale.toFixed(4));
      card.style.setProperty("--stack-bright", bright.toFixed(3));
      card.style.setProperty("--stack-y", `${lift.toFixed(1)}px`);
    }

    // Counter-drifting typographic ribbon fallback when CSS view() is unavailable
    if (ribbonBand && !nativeViewTimeline) {
      const rect = ribbonBand.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, (vh - rect.top) / (vh + rect.height)));
      for (const track of ribbonTracks) {
        if (still) {
          track.style.setProperty("--ribbon-x", "0px");
        } else {
          const dir = track.dataset.dir === "right" ? 1 : -1;
          const x = dir * (p - 0.5) * 200;
          track.style.setProperty("--ribbon-x", `${x.toFixed(1)}px`);
        }
      }
    }
  };

  function scheduleScrollFrame() {
    if (scrollPending) return;
    scrollPending = true;
    requestAnimationFrame(updateScrollChoreography);
  }

  if (win.ManentNav?.onScroll) win.ManentNav.onScroll(scheduleScrollFrame);
  else
    window.addEventListener("scroll", scheduleScrollFrame, { passive: true });
  window.addEventListener("resize", scheduleScrollFrame, { passive: true });

  // ---------- 3. Anime.js v4 Kinetic Masked Headlines & SVG Stroke-Draw ----------
  const kineticHeads = all("[data-kinetic-head]");
  const finishHead = (heading) => {
    for (const el of all(".lp-rise", heading)) el.style.transform = "";
    heading.classList.add("is-revealed");
  };
  const revealHead = (heading, instant) => {
    if (heading.classList.contains("is-revealed")) return;
    const rises = all(".lp-rise", heading);
    if (!rises.length || instant || isStill() || !anime) {
      finishHead(heading);
      return;
    }
    anime.animate(rises, {
      translateY: ["112%", "0%"],
      duration: 620,
      ease: "outExpo",
      delay: anime.stagger(85),
      onComplete: () => finishHead(heading),
    });
  };
  const flushHeadsIfStill = () => {
    if (!isStill()) return;
    for (const h of kineticHeads) finishHead(h);
  };

  if (anime && !isStill() && "IntersectionObserver" in window) {
    const vh = window.innerHeight || 900;
    const armed = [];
    for (const h of kineticHeads) {
      if (h.id === "hero-title" || h.getBoundingClientRect().top < vh * 0.94) {
        finishHead(h);
      } else {
        for (const el of all(".lp-rise", h)) {
          el.style.transform = "translateY(112%)";
        }
        armed.push(h);
      }
    }

    if (armed.length) {
      const headObs = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const target = entry.target;
            if (entry.isIntersecting) {
              headObs.unobserve(target);
              revealHead(target, false);
            } else if (entry.boundingClientRect.bottom < 0) {
              headObs.unobserve(target);
              revealHead(target, true);
            }
          }
        },
        { rootMargin: "0px 0px -3% 0px", threshold: 0.01 },
      );
      for (const h of armed) headObs.observe(h);
    }

    const svgObs = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting) continue;
          svgObs.unobserve(target);
          if (isStill() || !anime.svg?.createDrawable) continue;
          const paths = all(".lp-svg-draw", target);
          if (!paths.length) continue;
          try {
            const drawables = anime.svg.createDrawable(paths);
            anime.animate(drawables, {
              draw: ["0 0", "0 1"],
              duration: 880,
              ease: "outExpo",
              delay: anime.stagger(60),
            });
          } catch {
            // static SVG fallback stays crisp
          }
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    for (const svgEl of all("svg.lp-svg")) svgObs.observe(svgEl);
  } else {
    for (const h of kineticHeads) finishHead(h);
  }

  // ---------- 5. Magnetic CTAs & Card Specular Rim ----------
  if (hoverFine.matches) {
    for (const btn of all("[data-magnetic]")) {
      btn.addEventListener("pointermove", (e) => {
        if (isStill()) return;
        const r = btn.getBoundingClientRect();
        const dx = ((e.clientX - (r.left + r.width / 2)) / (r.width / 2)) * 4;
        const dy = ((e.clientY - (r.top + r.height / 2)) / (r.height / 2)) * 3;
        btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      });
      btn.addEventListener("pointerleave", () => {
        btn.style.transform = "";
      });
    }

    for (const card of all("[data-specular]")) {
      card.addEventListener("pointermove", (e) => {
        if (isStill()) return;
        const r = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${(e.clientX - r.left).toFixed(0)}px`);
        card.style.setProperty("--my", `${(e.clientY - r.top).toFixed(0)}px`);
      });
    }
  }

  // ---------- 6. Hero Real Manent Editor Slice (Element Picker + Tab Cycle + Margin Note) ----------
  const heroStudio = doc.querySelector("[data-hero-studio]");
  if (heroStudio) {
    const statusPill = heroStudio.querySelector("[data-hero-status]");
    const statusText = heroStudio.querySelector("[data-hero-status-text]");
    const netBtns = all("[data-hero-net]", heroStudio);
    const elBtns = all("[data-hero-el]", heroStudio);
    const tabBtn = heroStudio.querySelector("[data-hero-tab]");
    const activeWrap = heroStudio.querySelector("[data-hero-active-wrap]");
    const activeLine = heroStudio.querySelector("[data-hero-active-line]");
    const cueEl = heroStudio.querySelector("[data-hero-cue]");
    const dualEl = heroStudio.querySelector("[data-hero-dual]");
    const noteBtn = heroStudio.querySelector("[data-hero-note-btn]");
    const notePop = heroStudio.querySelector("[data-hero-note-pop]");
    const noteResolve = heroStudio.querySelector("[data-hero-note-resolve]");
    const noteText = heroStudio.querySelector("[data-hero-note-text]");
    const hlEl = heroStudio.querySelector("[data-hero-hl]");
    const metricsEl = heroStudio.querySelector("[data-hero-metrics]");

    const ELEMENTS = {
      heading: {
        cls: "lp-sh",
        labelKey: "js.hero.el.heading",
        label: "Scene Heading",
        cue: false,
        textKey: "spec.hero.heading",
        text: "INT. WHEELHOUSE - CONTINUOUS",
      },
      action: {
        cls: "",
        labelKey: "js.hero.el.action",
        label: "Action",
        cue: false,
        textKey: "spec.hero.action",
        text: "Cal sets the coiled line on the wet deck. The fog won't lift before noon.",
      },
      character: {
        cls: "lp-ch",
        labelKey: "js.hero.el.character",
        label: "Character",
        cue: false,
        textKey: "spec.hero.character",
        text: "CAL (CONT'D)",
      },
      parenthetical: {
        cls: "lp-pa",
        labelKey: "js.hero.el.parenthetical",
        label: "Parenthetical",
        cue: true,
        textKey: "spec.hero.parenthetical",
        text: "(quiet, watching the tide)",
      },
      dialogue: {
        cls: "lp-di",
        labelKey: "js.hero.el.dialogue",
        label: "Dialogue",
        cue: true,
        hlKey: "spec.hero.dialogueHl",
        hl: "Then we don't go.",
        tailKey: "spec.hero.dialogueTail",
        tail: " The fog won't lift before noon.",
      },
      dual: {
        cls: "",
        labelKey: "js.hero.el.dual",
        label: "Dual Dialogue",
        cue: false,
        dual: true,
      },
    };
    const CYCLE_ORDER = [
      "heading",
      "action",
      "character",
      "parenthetical",
      "dialogue",
      "dual",
    ];

    let activeEl = "dialogue";
    let offline = false;
    let queued = 0;
    let flushedCount = 0;
    let noteResolved = false;

    const syncStatus = () => {
      for (const b of netBtns) {
        const isOff = b.dataset.heroNet === "offline";
        b.setAttribute("aria-pressed", String(isOff === offline));
      }
      if (offline) {
        statusPill.dataset.tone = "warn";
        statusText.textContent =
          queued > 0
            ? tr(
                "js.hero.status.offlineQueued",
                "Saved · Offline, {count} waiting",
                {
                  count: fmtNum(queued),
                },
              )
            : tr("js.hero.status.offline", "Saved · Offline");
      } else {
        delete statusPill.dataset.tone;
        statusText.textContent =
          flushedCount === 1
            ? tr("js.hero.status.flushedOne", "Saved · 1 change synced")
            : flushedCount > 1
              ? tr(
                  "js.hero.status.flushedMany",
                  "Saved · {count} changes synced",
                  {
                    count: fmtNum(flushedCount),
                  },
                )
              : tr("js.hero.status.synced", "Saved · Synced");
      }
      const def = ELEMENTS[activeEl];
      const elementLabel = tr(def.labelKey, def.label);
      metricsEl.textContent = tr(
        "js.hero.metrics",
        "Page 3 of 104 · Scene 2 · 3/8 pg · {element}",
        { element: elementLabel },
      );
    };

    const syncNote = () => {
      if (noteResolve) {
        noteResolve.setAttribute("aria-pressed", String(noteResolved));
        noteResolve.textContent = noteResolved
          ? tr("js.action.reopen", "Reopen")
          : tr("js.action.resolve", "Resolve");
      }
      if (noteText) {
        noteText.textContent = noteResolved
          ? tr(
              "js.hero.note.resolved",
              "Resolved · Kept in History for the Network Round record.",
            )
          : tr(
              "js.hero.note.open",
              "Keep Cal's reply dry — let the pause carry the beat before the foghorn.",
            );
      }
      const liveMark = activeLine.querySelector(".lp-comment-hl") || hlEl;
      if (liveMark) liveMark.classList.toggle("is-resolved", noteResolved);
    };

    const setElement = (kind, countEdit) => {
      activeEl = ELEMENTS[kind] ? kind : "dialogue";
      const def = ELEMENTS[activeEl];
      for (const b of elBtns) {
        b.setAttribute("aria-pressed", String(b.dataset.heroEl === activeEl));
      }
      if (cueEl) cueEl.hidden = !def.cue;
      if (def.dual) {
        activeLine.hidden = true;
        dualEl.hidden = false;
      } else {
        activeLine.hidden = false;
        dualEl.hidden = true;
        activeLine.className = def.cls;
        activeLine.textContent = "";
        if (def.hl) {
          const mark = doc.createElement("mark");
          mark.className = noteResolved
            ? "lp-comment-hl is-resolved"
            : "lp-comment-hl";
          mark.textContent = tr(def.hlKey, def.hl);
          const tail = def.tailKey
            ? tr(def.tailKey, def.tail || "")
            : def.tail || "";
          activeLine.append(mark, doc.createTextNode(tail));
        } else {
          activeLine.append(
            doc.createTextNode(
              def.textKey ? tr(def.textKey, def.text) : def.text,
            ),
          );
        }
        const caret = doc.createElement("span");
        caret.className = "m-caret lp-caret-blink";
        caret.setAttribute("aria-hidden", "true");
        activeLine.append(caret);
      }
      if (countEdit) {
        flushedCount = 0;
        if (offline) queued += 1;
      }
      syncStatus();
    };

    for (const b of elBtns) {
      b.addEventListener("click", () => setElement(b.dataset.heroEl, true));
    }

    const cycleNext = () => {
      const next =
        CYCLE_ORDER[(CYCLE_ORDER.indexOf(activeEl) + 1) % CYCLE_ORDER.length];
      setElement(next, true);
    };

    if (tabBtn) tabBtn.addEventListener("click", cycleNext);
    if (activeWrap) {
      activeWrap.addEventListener("keydown", (e) => {
        if (e.key === "Tab") {
          e.preventDefault();
          cycleNext();
        }
      });
    }

    for (const b of netBtns) {
      b.addEventListener("click", () => {
        const nextOff = b.dataset.heroNet === "offline";
        if (nextOff === offline) return;
        if (!nextOff) {
          const flushed = queued;
          offline = false;
          queued = 0;
          flushedCount = flushed;
          syncStatus();
          if (flushed > 0) {
            window.ManentMotion?.toast(
              flushed === 1
                ? tr(
                    "js.hero.toast.flushedOne",
                    "1 local change synced · 0 lost",
                  )
                : tr(
                    "js.hero.toast.flushedMany",
                    "{count} local changes synced · 0 lost",
                    { count: fmtNum(flushed) },
                  ),
              { tone: "ok" },
            );
          }
        } else {
          offline = true;
          flushedCount = 0;
          syncStatus();
        }
      });
    }

    if (noteBtn && notePop) {
      noteBtn.addEventListener("click", () => {
        const open = notePop.hidden;
        notePop.hidden = !open;
        noteBtn.setAttribute("aria-expanded", String(open));
      });
    }

    if (noteResolve) {
      noteResolve.addEventListener("click", () => {
        noteResolved = !noteResolved;
        syncNote();
      });
    }

    onLocaleChange(() => {
      setElement(activeEl, false);
      syncNote();
    });
  }

  // ---------- 7. Card 01: Local-First Sync Centre, 1.4 s 200-Kill Replay & Inline Diff ----------
  const crdtSim = doc.querySelector("[data-sim-crdt]");
  if (crdtSim) {
    const pill = crdtSim.querySelector("[data-crdt-pill]");
    const status = crdtSim.querySelector("[data-crdt-status]");
    const toggleBtn = crdtSim.querySelector("[data-crdt-toggle]");
    const replayBtn = crdtSim.querySelector("[data-crdt-replay]");
    const telemetryEl = crdtSim.querySelector("[data-crdt-telemetry]");
    const countEl = crdtSim.querySelector("[data-crdt-count]");
    const meterEl = crdtSim.querySelector("[data-crdt-meter]");
    const lineEl = crdtSim.querySelector("[data-crdt-line]");
    const reviewBox = crdtSim.querySelector("[data-crdt-review]");
    const footEl = crdtSim.querySelector("[data-crdt-foot]");

    let offline = false;
    let crdtState = "initial";
    let resolvedChoice = null;
    let replayKills = 1;
    let replayRaf = 0;

    const syncCrdtLine = () => {
      if (!lineEl) return;
      if (crdtState === "offline" || crdtState === "review") {
        lineEl.textContent = tr(
          "spec.c1.offline",
          "IDA taps the brass barometer twice. Seven millibars down since midnight.",
        );
      } else if (crdtState === "resolved") {
        if (resolvedChoice === "merged") {
          lineEl.textContent = tr(
            "spec.c1.merged",
            "IDA taps the brass barometer twice. Seven millibars down — fog thickening along the channel.",
          );
        } else if (resolvedChoice === "mine") {
          lineEl.textContent = tr(
            "spec.c1.offline",
            "IDA taps the brass barometer twice. Seven millibars down since midnight.",
          );
        } else {
          lineEl.textContent = tr(
            "spec.c1.theirs",
            "IDA checks the barometer. Six millibars down — fog thickening along the channel.",
          );
        }
      } else {
        lineEl.textContent = tr(
          "spec.c1.initial",
          "IDA checks the barometer. Six millibars down in an hour.",
        );
      }
    };

    const renderCrdt = () => {
      syncCrdtLine();
      toggleBtn.setAttribute("aria-pressed", String(offline));
      toggleBtn.dataset.danger = String(offline);
      toggleBtn.textContent = offline
        ? tr("js.crdt.btnReconnect", "3. Reconnect & To review")
        : tr("js.crdt.btnOffline", "1. Offline train");

      if (crdtState === "offline") {
        pill.dataset.tone = "warn";
        status.textContent = tr(
          "js.crdt.status.offline",
          "Saved · Offline, 2 waiting",
        );
        telemetryEl.textContent = tr(
          "js.crdt.tel.offline",
          "Saved locally · Sc. 7 queued on disk · Dana editing remotely",
        );
        countEl.textContent = tr("js.crdt.count.waiting", "2 waiting on disk");
        meterEl.dataset.tone = "warn";
        meterEl.style.setProperty("--crdt-pct", "0.42");
        reviewBox.hidden = true;
        footEl.textContent = tr(
          "js.crdt.foot.offline",
          "Offline on local disk — click Reconnect & merge to inspect To review",
        );
      } else if (crdtState === "review") {
        delete pill.dataset.tone;
        delete meterEl.dataset.tone;
        meterEl.style.setProperty("--crdt-pct", "1");
        status.textContent = tr(
          "js.crdt.status.overlap",
          "Saved · Synced (1 overlap)",
        );
        telemetryEl.textContent = tr(
          "js.crdt.tel.review",
          "Reconnected · Character merge complete · 1 passage in To review",
        );
        countEl.textContent = tr("js.crdt.count.zeroLost", "0 updates lost");
        reviewBox.hidden = false;
        footEl.textContent = tr(
          "js.crdt.foot.review",
          "Both versions preserved under To review — choose how to resolve",
        );
      } else if (crdtState === "replaying") {
        pill.dataset.tone = "info";
        delete meterEl.dataset.tone;
        reviewBox.hidden = true;
        status.textContent = tr(
          "js.crdt.status.replaying",
          "Running 200-kill check…",
        );
        countEl.textContent = tr(
          "js.crdt.count.kill",
          "Kill {kills} / 200 · 0 lost",
          {
            kills: fmtNum(replayKills),
          },
        );
        telemetryEl.textContent = tr(
          "js.crdt.tel.replaying",
          "Crash test · shutdown #{kills} → reconnected cleanly",
          { kills: fmtNum(replayKills) },
        );
      } else if (crdtState === "replayed") {
        delete pill.dataset.tone;
        delete meterEl.dataset.tone;
        meterEl.style.setProperty("--crdt-pct", "1");
        reviewBox.hidden = true;
        status.textContent = tr(
          "js.crdt.status.replayed",
          "Reconnected · 0 lost",
        );
        telemetryEl.textContent = tr(
          "js.crdt.tel.replayed",
          "200 hard shutdowns · 0 updates lost · syncs in 0.1 ms",
        );
        countEl.textContent = tr("js.crdt.count.all", "200 / 200 · 0 lost");
        footEl.textContent = tr(
          "js.crdt.foot.replayed",
          "Durability check complete: 0 confirmed updates lost across 200 server kills",
        );
      } else if (crdtState === "resolved") {
        delete pill.dataset.tone;
        delete meterEl.dataset.tone;
        meterEl.style.setProperty("--crdt-pct", "1");
        reviewBox.hidden = true;
        status.textContent = tr("js.hero.status.synced", "Saved · Synced");
        telemetryEl.textContent = tr(
          "js.crdt.tel.idle",
          "Saved on disk · 0 waiting · syncs in 0.1 ms",
        );
        countEl.textContent = tr("js.crdt.count.all", "200 / 200 · 0 lost");
        footEl.textContent = tr(
          "js.crdt.foot.resolved",
          "Overlap resolved cleanly · Full history kept",
        );
      } else {
        delete pill.dataset.tone;
        delete meterEl.dataset.tone;
        status.textContent = tr("js.hero.status.synced", "Saved · Synced");
        telemetryEl.textContent = tr(
          "js.crdt.tel.idle",
          "Saved on disk · 0 waiting · syncs in 0.1 ms",
        );
        countEl.textContent = tr("js.crdt.count.all", "200 / 200 · 0 lost");
        footEl.textContent = tr(
          "js.crdt.foot.initial",
          "Local disk first · Click Offline train or 200 server kills",
        );
      }
    };

    toggleBtn.addEventListener("click", () => {
      if (replayRaf) {
        cancelAnimationFrame(replayRaf);
        replayRaf = 0;
      }
      offline = !offline;
      if (offline) {
        resolvedChoice = null;
        crdtState = "offline";
      } else {
        crdtState = "review";
      }
      renderCrdt();
    });

    replayBtn.addEventListener("click", () => {
      if (replayRaf) cancelAnimationFrame(replayRaf);
      offline = false;

      const finishReplay = () => {
        replayRaf = 0;
        crdtState = "replayed";
        renderCrdt();
      };

      if (isStill()) {
        finishReplay();
        return;
      }

      const start = performance.now();
      const duration = 1400;
      crdtState = "replaying";
      replayKills = 1;
      renderCrdt();

      const step = (now) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        replayKills = Math.max(1, Math.round(eased * 200));
        meterEl.style.setProperty("--crdt-pct", eased.toFixed(3));
        renderCrdt();
        if (t < 1) replayRaf = requestAnimationFrame(step);
        else finishReplay();
      };
      replayRaf = requestAnimationFrame(step);
    });

    for (const btn of all("[data-crdt-resolve]", crdtSim)) {
      btn.addEventListener("click", () => {
        resolvedChoice = btn.dataset.crdtResolve || "merged";
        crdtState = "resolved";
        renderCrdt();
      });
    }

    onLocaleChange(renderCrdt);
  }

  // ---------- 8. Card 02: Scrollable Ghost Follow, Take Keys, Alt 1/2 & Resolvable Comment ----------
  const roomSim = doc.querySelector("[data-sim-room]");
  if (roomSim) {
    const ALTS = [
      [
        "spec.c2.alt1",
        "If the clutch slips past the bar, we lose the rudder too.",
      ],
      [
        "spec.c2.alt2",
        "One bad shift past the bar and the tide takes the stern.",
      ],
    ];

    const sceneBtns = all("[data-room-scene]", roomSim);
    const scrollPane = roomSim.querySelector("[data-room-scroll]");
    const blocks = all("[data-room-block]", roomSim);
    const ghostBar = roomSim.querySelector("[data-room-ghost-bar]");
    const ghostText = roomSim.querySelector("[data-room-ghost-text]");
    const backBtn = roomSim.querySelector("[data-room-back]");
    const dialogueEl = roomSim.querySelector("[data-room-dialogue]");
    const driverPill = roomSim.querySelector("[data-room-driver]");
    const driverDot = driverPill?.querySelector(".lp-status-dot") || null;
    const keysBtn = roomSim.querySelector("[data-room-keys]");
    const altBtn = roomSim.querySelector("[data-room-alt]");
    const commentBox = roomSim.querySelector("[data-room-comment]");
    const commentText = roomSim.querySelector("[data-room-comment-text]");
    const resolveBtn = roomSim.querySelector("[data-room-resolve]");
    const readout = roomSim.querySelector("[data-room-readout]");

    let viewing = 3;
    let altIdx = 0;
    let myKeys = false;
    let resolved = false;

    const paintGhost = (sceneNum) => {
      viewing = sceneNum;
      for (const b of sceneBtns) {
        const n = Number(b.dataset.roomScene);
        b.dataset.caret = String(n === 1);
        b.dataset.ghost = String(n === viewing && viewing !== 1);
      }
      const away = viewing !== 1;
      if (ghostBar) ghostBar.hidden = !away;
      if (ghostText) {
        ghostText.textContent = tr(
          "js.room.ghost",
          "Ghost Follow · Viewing Sc. {scene} (Caret pinned in Sc. 1)",
          { scene: fmtNum(viewing) },
        );
      }
      if (readout) {
        readout.textContent = away
          ? tr(
              "js.room.readoutAway",
              "Ghost Follow viewing Sc. {scene} · Click Back to Sc. 1 to snap home",
              { scene: fmtNum(viewing) },
            )
          : tr("js.room.readoutAligned", "Caret and viewport aligned on Sc. 1");
      }
    };

    const syncKeys = () => {
      if (keysBtn) {
        keysBtn.setAttribute("aria-pressed", String(myKeys));
        keysBtn.textContent = myKeys
          ? tr("js.room.keysRelease", "Release keys")
          : tr("js.room.keysTake", "Take keys");
      }
      if (driverPill) {
        const driverLabel = myKeys
          ? tr("js.room.driverYou", "Driver: You")
          : tr("js.room.driverDana", "Driver: Dana Reyes");
        driverPill.textContent = "";
        if (driverDot) driverPill.append(driverDot);
        driverPill.append(doc.createTextNode(driverLabel));
      }
    };

    const syncAltLabel = () => {
      if (altBtn) {
        altBtn.textContent = tr("js.room.alt", "Alt {num}/2", {
          num: fmtNum(altIdx + 1),
        });
      }
    };

    const syncComment = () => {
      if (resolveBtn) {
        resolveBtn.setAttribute("aria-pressed", String(resolved));
        resolveBtn.textContent = resolved
          ? tr("js.action.reopen", "Reopen")
          : tr("js.action.resolve", "Resolve");
      }
      if (commentBox) commentBox.classList.toggle("is-resolved", resolved);
      if (commentText) {
        commentText.textContent = resolved
          ? tr(
              "js.room.commentResolved",
              "Resolved ✓ — kept in Network Round log.",
            )
          : tr(
              "js.room.commentOpen",
              "Trim Callum's second beat before table read.",
            );
      }
    };

    const alignScroll = (num, smooth) => {
      const target = roomSim.querySelector(`[data-room-block="${num}"]`);
      if (scrollPane && target) {
        const top = Math.max(0, target.offsetTop - 12);
        if (smooth && !isStill()) {
          scrollPane.scrollTo({ top, behavior: "smooth" });
        } else {
          scrollPane.scrollTop = top;
        }
      }
    };

    const scrollToScene = (num) => {
      alignScroll(num, true);
      paintGhost(num);
    };

    if (scrollPane && blocks.length) {
      let scrollTimer = 0;
      scrollPane.addEventListener(
        "scroll",
        () => {
          if (scrollTimer) return;
          scrollTimer = requestAnimationFrame(() => {
            scrollTimer = 0;
            const top = scrollPane.scrollTop + 28;
            let activeNum = 1;
            for (const blk of blocks) {
              if (blk.offsetTop <= top)
                activeNum = Number(blk.dataset.roomBlock);
            }
            if (activeNum !== viewing) paintGhost(activeNum);
          });
        },
        { passive: true },
      );
      // Start scrolled onto Scene 3 so Ghost Follow rail is immediately demonstrated
      alignScroll(3, false);
      doc.fonts?.ready?.then(() => alignScroll(viewing, false));
      paintGhost(3);
    }

    for (const b of sceneBtns) {
      b.addEventListener("click", () =>
        scrollToScene(Number(b.dataset.roomScene)),
      );
    }
    if (backBtn) backBtn.addEventListener("click", () => scrollToScene(1));

    keysBtn.addEventListener("click", () => {
      myKeys = !myKeys;
      syncKeys();
    });

    const renderDialogue = () => {
      if (!dialogueEl) return;
      const [altKey, altFallback] = ALTS[altIdx] || ALTS[0];
      dialogueEl.textContent = "";
      const mark = doc.createElement("mark");
      mark.className = resolved ? "lp-comment-hl is-resolved" : "lp-comment-hl";
      mark.textContent = tr(altKey, altFallback);
      const caret = doc.createElement("span");
      caret.className = "lp-caret-tag";
      caret.dataset.who = "1";
      caret.dataset.name = tr("spec.c2.caretSam", "Sam Okafor");
      dialogueEl.append(mark, caret);
    };

    if (altBtn) {
      altBtn.addEventListener("click", () => {
        altIdx = (altIdx + 1) % ALTS.length;
        syncAltLabel();
        renderDialogue();
        scrollToScene(3);
      });
    }

    if (resolveBtn) {
      resolveBtn.addEventListener("click", () => {
        resolved = !resolved;
        syncComment();
        renderDialogue();
      });
    }

    onLocaleChange(() => {
      paintGhost(viewing);
      syncKeys();
      syncAltLabel();
      syncComment();
      renderDialogue();
      requestAnimationFrame(() => alignScroll(viewing, false));
      doc.fonts?.ready?.then(() => alignScroll(viewing, false));
    });
  }

  // ---------- 9. Card 03: Reflowing Screen vs. White PDF Pagination Proof ----------
  const calSim = doc.querySelector("[data-sim-caliper]");
  if (calSim) {
    const caliperStage = calSim.querySelector(".lp-caliper-stage");
    const pageRule = calSim.querySelector(
      ".lp-proof-sheet.is-editor .lp-page-rule",
    );
    const screenPg = calSim.querySelector("[data-cal-screen-pg]");
    const pdfPg = calSim.querySelector("[data-cal-pdf-pg]");
    const beamLabel = calSim.querySelector("[data-cal-beam-label]");
    const sBefore = calSim.querySelector("[data-cal-screen-before]");
    const pBefore = calSim.querySelector("[data-cal-pdf-before]");
    const sAfter = calSim.querySelector("[data-cal-screen-after]");
    const pAfter = calSim.querySelector("[data-cal-pdf-after]");
    const sNext = calSim.querySelector("[data-cal-screen-next]");
    const pNext = calSim.querySelector("[data-cal-pdf-next]");
    const readout = calSim.querySelector("[data-cal-readout]");

    let paper = "letter";
    let lpp = "54";

    const MATRIX = {
      "letter:54": {
        cur: 47,
        tot: 104,
        beforeKey: "spec.c3.l54.before",
        before:
          "Tell the ferry master we hold berth four until the lights clear.",
        afterKey: "spec.c3.l54.after",
        after: "If he slips the lines early, the council keeps the jetty.",
        receiptKey: "js.cal.receipt.letter54",
        receipt:
          "US Letter · 54 lines/page · 0 px drift between screen and PDF",
      },
      "letter:55": {
        cur: 46,
        tot: 102,
        beforeKey: "spec.c3.l55.before",
        before:
          "Tell the ferry master we hold berth four until the lights clear. If he slips the lines early,",
        afterKey: "spec.c3.l55.after",
        after: "the council keeps the jetty before the morning tide.",
        receiptKey: "js.cal.receipt.letter55",
        receipt: "Changed to 55 lines/page · 104 → 102 pages · 0 px drift",
      },
      "a4:54": {
        cur: 45,
        tot: 99,
        beforeKey: "spec.c3.a54.before",
        before:
          "Tell the ferry master we hold berth four until the lights clear. If he slips the lines early, the council",
        afterKey: "spec.c3.a54.after",
        after: "keeps the jetty and the whole slipway goes dark.",
        receiptKey: "js.cal.receipt.a454",
        receipt: "Sam changed paper size to A4 · 104 → 99 pages · 0 px drift",
      },
      "a4:55": {
        cur: 44,
        tot: 97,
        beforeKey: "spec.c3.a55.before",
        before:
          "Tell the ferry master we hold berth four until the lights clear. If he slips the lines early, the council keeps",
        afterKey: "spec.c3.a55.after",
        after: "the jetty — and the harbour board signs tonight.",
        receiptKey: "js.cal.receipt.a455",
        receipt: "A4 · 55 lines/page · 104 → 97 pages · 0 px drift",
      },
    };

    const alignCaliperBeam = () => {
      if (!caliperStage || !pageRule) return;
      const sr = caliperStage.getBoundingClientRect();
      const rr = pageRule.getBoundingClientRect();
      if (sr.height > 0 && rr.height > 0) {
        const ruleTopY = rr.top - sr.top + 0.5;
        caliperStage.style.setProperty(
          "--caliper-y",
          `${ruleTopY.toFixed(1)}px`,
        );
      }
    };

    const renderCal = () => {
      const m = MATRIX[`${paper}:${lpp}`];
      const pgRatio = tr("spec.c3.pageRatio", "{cur} / {tot}", {
        cur: fmtNum(m.cur),
        tot: fmtNum(m.tot),
      });
      screenPg.textContent = pgRatio;
      pdfPg.textContent = pgRatio;
      if (beamLabel) {
        beamLabel.textContent = tr("js.cal.beam", "PG {page} · LINE {lpp}", {
          page: fmtNum(m.cur),
          lpp: fmtNum(lpp),
        });
      }
      const beforeTxt = tr(m.beforeKey, m.before);
      const afterTxt = tr(m.afterKey, m.after);
      sBefore.textContent = beforeTxt;
      pBefore.textContent = beforeTxt;
      sAfter.textContent = afterTxt;
      pAfter.textContent = afterTxt;
      const nextPgLabel = tr("js.cal.pageNext", "Page {page}", {
        page: fmtNum(m.cur + 1),
      });
      sNext.textContent = nextPgLabel;
      pNext.textContent = nextPgLabel;
      readout.textContent = tr(m.receiptKey, m.receipt);
      for (const b of all("[data-cal-paper]", calSim))
        b.setAttribute("aria-pressed", String(b.dataset.calPaper === paper));
      for (const b of all("[data-cal-lpp]", calSim))
        b.setAttribute("aria-pressed", String(b.dataset.calLpp === lpp));
      requestAnimationFrame(alignCaliperBeam);
      doc.fonts?.ready?.then(alignCaliperBeam);
    };

    for (const b of all("[data-cal-paper]", calSim)) {
      b.addEventListener("click", () => {
        paper = b.dataset.calPaper;
        renderCal();
      });
    }
    for (const b of all("[data-cal-lpp]", calSim)) {
      b.addEventListener("click", () => {
        lpp = b.dataset.calLpp;
        renderCal();
      });
    }

    if (caliperStage && "ResizeObserver" in win) {
      new ResizeObserver(alignCaliperBeam).observe(caliperStage);
    }
    win.addEventListener("resize", alignCaliperBeam, { passive: true });
    requestAnimationFrame(alignCaliperBeam);
    doc.fonts?.ready?.then(alignCaliperBeam);
    onLocaleChange(renderCal);
  }

  // ---------- 10. Format Atlas Interactive Studios (Film, TV + Series Board, News, Stage, Books, Games) ----------

  // 10a. Film Studio (Write | Alternates & Cuts | Send draft)
  const filmSim = doc.querySelector("[data-sim-film]");
  if (filmSim) {
    const modeBtns = all("[data-film-mode]", filmSim);
    const dualBtn = filmSim.querySelector("[data-film-dual]");
    const altBtn = filmSim.querySelector("[data-film-alt]");
    const cutBtn = filmSim.querySelector("[data-film-restore-cut]");
    const draftBtn = filmSim.querySelector("[data-film-draft]");
    const wmBtn = filmSim.querySelector("[data-film-watermark]");
    const filmSheet = filmSim.querySelector("[data-film-sheet]");
    const headLbl = filmSim.querySelector("[data-film-head-label]");
    const singleBlock = filmSim.querySelector("[data-film-single-block]");
    const dualBlock = filmSim.querySelector("[data-film-dual-block]");
    const lineEl = filmSim.querySelector("[data-film-line]");
    const cutLine = filmSim.querySelector("[data-film-cut-line]");
    const footEl = filmSim.querySelector("[data-film-foot]");

    const FILM_ALTS = [
      ["spec.film.alt1", "We wait for the fog to lift."],
      ["spec.film.alt2", "No boat leaves this wall till I see the beacon."],
    ];
    let mode = "write";
    let dual = false;
    let alt = 0;
    let cutRestored = false;
    let draftBlue = false;
    let wmOn = true;

    const renderFilm = () => {
      for (const b of modeBtns)
        b.setAttribute("aria-pressed", String(b.dataset.filmMode === mode));
      dualBtn.hidden = mode !== "write";
      altBtn.hidden = mode !== "alts";
      cutBtn.hidden = mode !== "alts";
      draftBtn.hidden = mode !== "send";
      wmBtn.hidden = mode !== "send";

      singleBlock.hidden = mode === "write" && dual;
      dualBlock.hidden = !(mode === "write" && dual);
      cutLine.hidden = !cutRestored;
      if (filmSheet) filmSheet.dataset.wm = String(mode === "send" && wmOn);
      if (lineEl) {
        const [altKey, altFallback] = FILM_ALTS[alt] || FILM_ALTS[0];
        lineEl.textContent = tr(altKey, altFallback);
      }

      altBtn.textContent = tr("js.room.alt", "Alt {num}/2", {
        num: fmtNum(alt + 1),
      });
      cutBtn.setAttribute("aria-pressed", String(cutRestored));
      cutBtn.textContent = cutRestored
        ? tr("js.film.btnCutReturn", "Return beat to Cuts")
        : tr("js.film.btnCutRestore", "Restore cut beat");

      const draftName = draftBlue
        ? tr("js.film.draftBlue", "Shooting Blue")
        : tr("js.film.draftFirst", "Writer's First");
      draftBtn.textContent = tr("js.film.btnDraft", "Draft: {name}", {
        name: draftName,
      });
      headLbl.textContent =
        mode === "send" && wmOn
          ? tr("js.film.headWm", "Prepared for J. Reader · {draft}", {
              draft: draftName,
            })
          : tr("js.film.headClean", "{draft} · Scene 31", {
              draft: draftName,
            });

      if (mode === "write") {
        footEl.textContent = dual
          ? tr(
              "js.film.foot.writeDual",
              "Dual dialogue active · Tab/Enter flow · 1:1 PDF parity",
            )
          : tr(
              "js.film.foot.writeSingle",
              "Screenplay · Tab/Enter flow · 1:1 PDF parity",
            );
      } else if (mode === "alts") {
        footEl.textContent = cutRestored
          ? tr(
              "js.film.foot.altsRestored",
              "Restored cut beat from Cuts tray · Alt lines kept in place",
            )
          : tr(
              "js.film.foot.altsDefault",
              "Switch pitched Alternates or restore a trimmed beat from Cuts",
            );
      } else {
        footEl.textContent = wmOn
          ? tr(
              "js.film.foot.sendWm",
              "Watermarked Reader link · History log: Opened by J. Reader (16:04)",
            )
          : tr(
              "js.film.foot.sendClean",
              "Clean {draft} PDF ready for export offline",
              { draft: draftName },
            );
      }
    };

    for (const b of modeBtns) {
      b.addEventListener("click", () => {
        mode = b.dataset.filmMode;
        renderFilm();
      });
    }
    dualBtn.addEventListener("click", () => {
      dual = !dual;
      dualBtn.setAttribute("aria-pressed", String(dual));
      renderFilm();
    });
    altBtn.addEventListener("click", () => {
      alt = (alt + 1) % FILM_ALTS.length;
      renderFilm();
    });
    cutBtn.addEventListener("click", () => {
      cutRestored = !cutRestored;
      renderFilm();
    });
    draftBtn.addEventListener("click", () => {
      draftBlue = !draftBlue;
      renderFilm();
    });
    wmBtn.addEventListener("click", () => {
      wmOn = !wmOn;
      wmBtn.setAttribute("aria-pressed", String(wmOn));
      renderFilm();
    });
    renderFilm();
    onLocaleChange(renderFilm);
  }

  // 10b. TV & Rooms Studio (Interactive Season Index + 2D Series Board #series-room)
  const tvSim = doc.querySelector("[data-sim-tv]");
  if (tvSim) {
    const viewBtns = all("[data-tv-view]", tvSim);
    const panes = all("[data-tv-pane]", tvSim);
    const epRows = all("[data-tv-ep]", tvSim);
    const epTitle = tvSim.querySelector("[data-tv-ep-title]");
    const epBody = tvSim.querySelector("[data-tv-ep-body]");
    const promoteBtn = tvSim.querySelector("[data-tv-promote]");
    const ep105Stage = tvSim.querySelector("[data-tv-ep105-stage]");
    const ep105Pages = tvSim.querySelector("[data-tv-ep105-pages]");

    const EPISODES = {
      101: {
        titleKey: "js.tv.ep101.title",
        title: "Ep 101 Ardle Slip · Outline Beside",
        bodyKey: "js.tv.ep101.body",
        body: "Act 1: Ida confronts the harbour board over the 1998 berth deed. Room log: Sam pinned tide timings. Pre-send Checks: 0 warnings.",
      },
      102: {
        titleKey: "js.tv.ep102.title",
        title: "Ep 102 Fog Bell · Room Log Beside",
        bodyKey: "js.tv.ep102.body",
        body: "Act 2: Maren finds three torn ledger leaves in the terminal binder. Locked White draft at 56 pages (target 58).",
      },
      103: {
        titleKey: "js.tv.ep103.title",
        title: "Ep 103 The Licence · Network Round (3 open)",
        bodyKey: "js.tv.ep103.body",
        body: "3 pages over target (61 / 58). Priya flagged Act 3 council vote pacing; Writers-only alt ready on page 44.",
      },
      105: {
        titleKey: "js.tv.ep105.title",
        title: "Ep 105 Neap · Outline Beside",
        bodyKey: "js.tv.ep105.body",
        body: "Writer's First at 31 pages. Click 'Name draft: Studio' to lock the Studio milestone and log the snapshot in History.",
      },
    };

    const BEATS = {
      "101a": {
        titleKey: "js.tv.beat101a.title",
        title: "Ep 101 · Sc. 4 — Berth Dispute (A-Story)",
        bodyKey: "js.tv.beat101a.body",
        body: 'INT. HARBOUR OFFICE - DAY — Ida slides the 1998 berth deed across the counter. Names & facts ✓ ("Ardle Slip").',
      },
      "101b": {
        titleKey: "js.tv.beat101b.title",
        title: "Ep 101 · Sc. 11 — Fog Signal (B-Story)",
        bodyKey: "js.tv.beat101b.body",
        body: "EXT. LIGHTHOUSE GALLERY - DUSK — Cal trims the brass wick as mist rolls over the bar. Pre-send Checks: 0 warnings.",
      },
      "102a": {
        titleKey: "js.tv.beat102a.title",
        title: "Ep 102 · Sc. 8 — Licence Audit (A-Story)",
        bodyKey: "js.tv.beat102a.body",
        body: "INT. TERMINAL OFFICE - MORNING — Maren spots three missing log pages in the council binder. Linked Outline Beside.",
      },
      "102c": {
        titleKey: "js.tv.beat102c.title",
        title: "Ep 102 · Sc. 19 — Night Ferry (C-Story)",
        bodyKey: "js.tv.beat102c.body",
        body: "INT. ENGINE ROOM - NIGHT — Clutch slips three minutes off the jetty. Room log note pinned by Sam Okafor.",
      },
      "103b": {
        titleKey: "js.tv.beat103b.title",
        title: "Ep 103 · Sc. 2 — Channel Watch (B-Story)",
        bodyKey: "js.tv.beat103b.body",
        body: "INT. COASTGUARD DESK - NIGHT — Radar sweeps blank east of the headland. Network round: 3 comments resolved.",
      },
      "103c": {
        titleKey: "js.tv.beat103c.title",
        title: "Ep 103 · Sc. 27 — Harbour Vote (C-Story)",
        bodyKey: "js.tv.beat103c.body",
        body: "INT. COUNCIL CHAMBER - EVENING — Deadlock vote sends berth four into emergency review. Target: 61 pp.",
      },
    };

    let tvPromoted = false;
    let selectedEp = "101";
    let selectedBeat = "101a";

    activateTvView = (nextView) => {
      for (const b of viewBtns)
        b.setAttribute("aria-pressed", String(b.dataset.tvView === nextView));
      for (const p of panes) p.hidden = p.dataset.tvPane !== nextView;
    };

    for (const b of viewBtns) {
      b.addEventListener("click", () => activateTvView(b.dataset.tvView));
    }

    const selectEp = (id) => {
      selectedEp = EPISODES[id] ? id : "101";
      for (const r of epRows) {
        const selected = r.dataset.tvEp === selectedEp;
        r.dataset.selected = String(selected);
        r.setAttribute("aria-selected", String(selected));
      }
      const info = EPISODES[selectedEp];
      if (!info) return;
      epTitle.textContent = tr(info.titleKey, info.title);
      epBody.textContent =
        selectedEp === "105" && tvPromoted
          ? tr(
              "js.tv.ep105.bodyPromoted",
              "Named draft 'Studio' saved at 44 pages · Snapshot recorded in Version History.",
            )
          : tr(info.bodyKey, info.body);
    };

    const syncPromote = () => {
      if (promoteBtn) {
        promoteBtn.setAttribute("aria-pressed", String(tvPromoted));
        promoteBtn.textContent = tvPromoted
          ? tr("js.tv.btnRevert", "Revert Ep 105 to Writer's First")
          : tr("js.tv.btnPromote", "Name draft: Studio (Ep 105)");
      }
      if (ep105Stage) {
        ep105Stage.textContent = tvPromoted
          ? tr("js.tv.stageStudio", "Studio")
          : tr("js.film.draftFirst", "Writer's First");
      }
      if (ep105Pages) {
        ep105Pages.textContent = tr("spec.tv.pagesRatio", "{cur} / {tot}", {
          cur: fmtNum(tvPromoted ? 44 : 31),
          tot: fmtNum(56),
        });
      }
    };

    for (const r of epRows) {
      r.addEventListener("click", () => selectEp(r.dataset.tvEp));
      r.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          selectEp(r.dataset.tvEp);
        }
      });
    }

    if (promoteBtn) {
      promoteBtn.addEventListener("click", () => {
        tvPromoted = !tvPromoted;
        syncPromote();
        selectEp("105");
      });
    }

    const filterBtns = all("[data-board-filter]", tvSim);
    const laneRows = all("[data-lane]", tvSim);
    for (const b of filterBtns) {
      b.addEventListener("click", () => {
        const strand = b.dataset.boardFilter;
        for (const f of filterBtns)
          f.setAttribute("aria-pressed", String(f === b));
        for (const row of laneRows) {
          row.hidden = strand !== "all" && row.dataset.lane !== strand;
        }
      });
    }

    const beatCards = all("[data-beat]", tvSim);
    const beatTitle = tvSim.querySelector("[data-beat-title]");
    const beatBody = tvSim.querySelector("[data-beat-body]");
    const selectBeat = (id) => {
      const data = BEATS[id];
      if (!data) return;
      selectedBeat = id;
      for (const c of beatCards)
        c.setAttribute("aria-pressed", String(c.dataset.beat === selectedBeat));
      if (beatTitle) beatTitle.textContent = tr(data.titleKey, data.title);
      if (beatBody) beatBody.textContent = tr(data.bodyKey, data.body);
    };
    for (const card of beatCards) {
      card.addEventListener("click", () => selectBeat(card.dataset.beat));
    }

    onLocaleChange(() => {
      syncPromote();
      selectEp(selectedEp);
      selectBeat(selectedBeat);
    });
  }

  // 10c. Broadcast Air-Window Console (Clean Spoken Prompter Copy — zero brackets!)
  const rdSim = doc.querySelector("[data-sim-rundown]");
  if (rdSim) {
    const overPill = rdSim.querySelector("[data-rd-over]");
    const cutBtn = rdSim.querySelector("[data-rd-cut]");
    const sendBtn = rdSim.querySelector("[data-rd-send]");
    const dur4 = rdSim.querySelector("[data-rd-dur4]");
    const back1 = rdSim.querySelector('[data-rd-back="1"]');
    const back3 = rdSim.querySelector('[data-rd-back="3"]');
    const back4 = rdSim.querySelector('[data-rd-back="4"]');
    const row3 = rdSim.querySelector("[data-rd-row3]");
    const state3 = rdSim.querySelector("[data-rd-state3]");
    const leaseEl = rdSim.querySelector("[data-rd-lease]");
    const ctrlBtn = rdSim.querySelector("[data-rd-control]");
    const freeBtn = rdSim.querySelector("[data-rd-free]");
    const mirrorBtn = rdSim.querySelector("[data-rd-mirror]");
    const prompterText = rdSim.querySelector("[data-rd-prompter-text]");
    const footEl = rdSim.querySelector("[data-rd-foot]");
    const newsSideClocks = all('#write-news ol > li > b[dir="ltr"]');

    let cut = false;
    let sent = false;
    let lease = "init";
    let free = false;
    let mirrored = false;
    let lastFoot = "default";

    const RD_FOOT_MAP = {
      default: [
        "js.rd.foot.default",
        "MOS 2.8.5 · Autoscript WinPlus-IP · Desktop LAN MOS relay · mock MOS prompter verified",
      ],
      cut: [
        "js.rd.foot.cut",
        "Harbour fog warning cut to 1:00 · Back-times shifted +0:30",
      ],
      uncut: [
        "js.rd.foot.uncut",
        "Restored 1:30 duration · Show running Over 0:10",
      ],
      sent: [
        "js.rd.foot.sent",
        "A3 pushed over MOS 2.8.5 / WinPlus-IP · Send previous armed",
      ],
      unsent: [
        "js.rd.foot.unsent",
        "Previous script restored on prompter · Air window held",
      ],
      free: [
        "js.rd.foot.free",
        "Prompter in Free scroll · Feed-loss pause armed",
      ],
      follow: [
        "js.rd.foot.follow",
        "Prompter synced to Follow operator scroll lease",
      ],
    };

    const renderRd = () => {
      const hr = broadcastHourFor();
      const hPrev = String(hr - 1).padStart(2, "0");
      const hCur = String(hr).padStart(2, "0");
      cutBtn.setAttribute("aria-pressed", String(cut));
      dur4.textContent = cut ? "1:00" : "1:30";
      back1.textContent = cut ? `${hCur}:00:20` : `${hPrev}:59:50`;
      back3.textContent = cut ? `${hCur}:05:20` : `${hCur}:04:50`;
      back4.textContent = cut ? `${hCur}:08:10` : `${hCur}:07:40`;
      const sideTimes = [`${hPrev}:20`, `${hPrev}:58`, `${hCur}:06`];
      newsSideClocks.forEach((el, i) => {
        if (sideTimes[i]) el.textContent = sideTimes[i];
      });
      overPill.textContent = cut
        ? tr("js.rd.under", "Under 0:20")
        : tr("js.rd.over", "Over 0:10");
      if (cut) delete overPill.dataset.tone;
      else overPill.dataset.tone = "warn";

      row3.classList.toggle("lp-rd-row-hold", !sent);
      state3.textContent = sent
        ? tr("js.rd.stateOn", "On prompter (18:04:59)")
        : tr("js.rd.stateChanged", "Changed — not on prompter");
      sendBtn.textContent = sent
        ? tr("js.rd.btnSendPrev", "Send previous")
        : tr("js.rd.btnSend", "Send A3 to prompter");
      // Pure spoken anchor text — brackets & chyron cues stripped per ADR 0050
      const pDir = pageDir();
      prompterText.dir = pDir;
      prompterText.dataset.script = pDir;
      prompterText.textContent = sent
        ? tr(
            "spec.news.cueSent",
            "Lannick Athletic are into the fourth round after a two-nil win over Port Allard under floodlights.",
          )
        : tr(
            "spec.news.cueDefault",
            "…last tram left the city centre at twenty past twelve, and morning buses are diverting past Kell Street depot.",
          );

      if (lease === "you") {
        leaseEl.textContent = tr(
          "js.rd.leaseYou",
          "Prompter · Operator lease: You",
        );
        ctrlBtn.textContent = tr("js.rd.btnStopCtrl", "Stop controlling");
      } else {
        leaseEl.textContent = tr(
          "js.rd.leaseAna",
          "Prompter · Operator lease: Ana Costa",
        );
        ctrlBtn.textContent =
          lease === "ana"
            ? tr("js.rd.btnTakeOver", "Take over")
            : tr("js.rd.btnTakeControl", "Take control");
      }

      freeBtn.setAttribute("aria-pressed", String(free));
      mirrorBtn.setAttribute("aria-pressed", String(mirrored));
      prompterText.dataset.mirrored = String(mirrored);

      const [fKey, fFallback] = RD_FOOT_MAP[lastFoot] || RD_FOOT_MAP.default;
      footEl.textContent = tr(fKey, fFallback);
      if (root.dir === "rtl") footEl.dir = "rtl";
      else footEl.dir = "ltr";
    };

    cutBtn.addEventListener("click", () => {
      cut = !cut;
      lastFoot = cut ? "cut" : "uncut";
      renderRd();
    });

    sendBtn.addEventListener("click", () => {
      sent = !sent;
      lastFoot = sent ? "sent" : "unsent";
      renderRd();
    });

    ctrlBtn.addEventListener("click", () => {
      lease = lease === "you" ? "ana" : "you";
      renderRd();
    });

    freeBtn.addEventListener("click", () => {
      free = !free;
      lastFoot = free ? "free" : "follow";
      renderRd();
    });

    mirrorBtn.addEventListener("click", () => {
      mirrored = !mirrored;
      renderRd();
    });

    onLocaleChange(renderRd);
  }

  // 10d. Stage Play Studio (Rehearsal changes | Full draft | Book Beside)
  const stageSim = doc.querySelector("[data-sim-stage]");
  if (stageSim) {
    const modeBtns = all("[data-stage-mode]", stageSim);
    const splitEl = stageSim.querySelector("[data-stage-split]");
    const bookEl = stageSim.querySelector("[data-stage-book]");
    const astEl = stageSim.querySelector("[data-stage-ast]");
    const titleEl = stageSim.querySelector("[data-stage-title]");
    const footEl = stageSim.querySelector("[data-stage-foot]");
    const metaEl = doc.querySelector("[data-stage-meta]");

    let stageMode = "changes";

    const renderStage = () => {
      for (const m of modeBtns)
        m.setAttribute(
          "aria-pressed",
          String(m.dataset.stageMode === stageMode),
        );
      bookEl.hidden = stageMode !== "beside";
      splitEl.classList.toggle("is-beside", stageMode === "beside");
      astEl.hidden = stageMode === "full";
      if (stageMode === "changes") {
        titleEl.textContent = tr(
          "js.stage.changes.title",
          "Thursday · Changes since Tuesday's rehearsal",
        );
        if (metaEl)
          metaEl.textContent = tr(
            "js.stage.changes.meta",
            "TODAY'S NEW PAGES: 14, 15",
          );
        footEl.textContent = tr(
          "js.stage.changes.foot",
          "Showing new pages 14–15 since Tuesday's rehearsal",
        );
      } else if (stageMode === "full") {
        titleEl.textContent = tr(
          "js.stage.full.title",
          "Thursday · Full Stage Draft",
        );
        if (metaEl)
          metaEl.textContent = tr(
            "js.stage.full.meta",
            "ACT ONE · CLEAN PRINT",
          );
        footEl.textContent = tr(
          "js.stage.full.foot",
          "Clean rehearsal script · Centred cues & auto-parentheses",
        );
      } else {
        titleEl.textContent = tr(
          "js.stage.beside.title",
          "Adaptation · The Salt Road Beside Play",
        );
        if (metaEl)
          metaEl.textContent = tr(
            "js.stage.beside.meta",
            "BOOK BESIDE STAGE PLAY",
          );
        footEl.textContent = tr(
          "js.stage.beside.foot",
          "Source novel pinned Beside — zero copy-paste clutter",
        );
      }
    };

    for (const b of modeBtns) {
      b.addEventListener("click", () => {
        stageMode = b.dataset.stageMode;
        renderStage();
      });
    }

    onLocaleChange(renderStage);
  }

  // 10e. Book Checks Popover inside [data-inst-book]
  const bookChecksBtn = doc.querySelector("[data-book-checks-btn]");
  const bookChecksPop = doc.querySelector("[data-book-checks-pop]");
  if (bookChecksBtn && bookChecksPop) {
    bookChecksBtn.addEventListener("click", () => {
      const open = bookChecksPop.hidden;
      bookChecksPop.hidden = !open;
      bookChecksBtn.setAttribute("aria-expanded", String(open));
    });
  }

  // 10f. Games Studio (Ink | Game Script toggle + Compact Ink SVG Bridge)
  const inkInst = doc.querySelector("[data-inst-ink]");
  if (inkInst) {
    const modeBtns = all("[data-games-mode]", inkInst);
    const inkViews = all("[data-games-ink-view]", inkInst);
    const scriptView = inkInst.querySelector("[data-games-script-view]");
    const titleEl = inkInst.querySelector("[data-games-title]");
    const titleDot = titleEl?.querySelector(".inst-dot") || null;
    const backBtn = inkInst.querySelector("[data-ink-back]");
    const restartBtn = inkInst.querySelector("[data-ink-restart]");

    let gamesMode = "ink";

    const renderGamesMode = () => {
      const isGame = gamesMode === "game";
      for (const m of modeBtns)
        m.setAttribute(
          "aria-pressed",
          String(m.dataset.gamesMode === gamesMode),
        );
      for (const v of inkViews) v.hidden = isGame;
      if (scriptView) scriptView.hidden = !isGame;
      if (backBtn) backBtn.hidden = isGame;
      if (restartBtn) restartBtn.hidden = isGame;
      if (titleEl) {
        const label = isGame
          ? tr("js.games.titleGame", "Harbour Watch.game · Unified Play Beside")
          : tr("js.games.titleInk", "The Keeper's Logbook.ink · 0 problems");
        titleEl.textContent = "";
        if (titleDot) titleEl.append(titleDot);
        titleEl.append(doc.createTextNode(label));
      }
    };

    for (const b of modeBtns) {
      b.addEventListener("click", () => {
        gamesMode = b.dataset.gamesMode === "game" ? "game" : "ink";
        renderGamesMode();
      });
    }

    onLocaleChange(renderGamesMode);

    const inkSvg = inkInst.querySelector("[data-ink-svg]");
    if (inkSvg) {
      const isInkVisited = (ln) =>
        inkInst.querySelector(`[data-ink-line="${ln}"]`)?.dataset.visited ===
        "true";
      const syncInkGraph = () => {
        const map = [
          ["1", isInkVisited("5") || isInkVisited("6")],
          ["2", isInkVisited("8") || isInkVisited("9")],
          ["3", isInkVisited("10") || isInkVisited("11")],
        ];
        let any = false;
        for (const [key, on] of map) {
          if (on) any = true;
          inkSvg
            .querySelector(`[data-ink-edge="${key}"]`)
            ?.classList.toggle("is-active", on);
          inkSvg
            .querySelector(`[data-ink-node="${key}"]`)
            ?.classList.toggle("is-active", on);
        }
        inkSvg
          .querySelector('[data-ink-edge="join"]')
          ?.classList.toggle("is-active", any);
      };
      new MutationObserver(syncInkGraph).observe(inkInst, {
        subtree: true,
        attributes: true,
        attributeFilter: ["data-visited"],
      });
      syncInkGraph();
    }
  }

  // ---------- 11. Act 4 Unified Production & History Switcher + Omit/Sides + Rundown History ----------
  const prodTabList = doc.querySelector("[data-prod-tabs]");
  if (prodTabList) {
    const prodTabs = all("[data-prod-tab]", prodTabList);
    const prodPanels = all("[data-prod-panel]");

    activateProdTab = (which, focusTab = false) => {
      for (const t of prodTabs) {
        const active = t.dataset.prodTab === which;
        t.setAttribute("aria-selected", String(active));
        t.tabIndex = active ? 0 : -1;
        if (active && focusTab) t.focus();
      }
      for (const p of prodPanels) p.hidden = p.dataset.prodPanel !== which;
    };

    prodTabs.forEach((t, idx) => {
      t.tabIndex = t.getAttribute("aria-selected") === "true" ? 0 : -1;
      t.addEventListener("click", () => activateProdTab(t.dataset.prodTab));
      t.addEventListener("keydown", (e) => {
        const rtl = root.dir === "rtl";
        let next = -1;
        if (e.key === "ArrowRight") next = rtl ? idx - 1 : idx + 1;
        else if (e.key === "ArrowLeft") next = rtl ? idx + 1 : idx - 1;
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = prodTabs.length - 1;
        if (next === -1) return;
        e.preventDefault();
        const target = prodTabs[(next + prodTabs.length) % prodTabs.length];
        if (target) activateProdTab(target.dataset.prodTab, true);
      });
    });
  }

  // Omit Sc. 18 & Sides PDF controls inside [data-inst-rev]
  const revStudio = doc.querySelector("[data-inst-rev]");
  if (revStudio) {
    const omitBtn = revStudio.querySelector("[data-rev-omit]");
    const sidesBtn = revStudio.querySelector("[data-rev-sides]");
    const p12 = revStudio.querySelector("[data-rev-p12]");
    const p12a = revStudio.querySelector("[data-rev-p12a]");
    const sc18Live = revStudio.querySelector("[data-rev-sc18-live]");
    const sc18Omit = revStudio.querySelector("[data-rev-sc18-omitted]");
    const extraNote = revStudio.querySelector("[data-rev-extra-note]");

    let omitted = false;
    let sides = false;
    let lastRevAction = "default";

    const renderRevExtra = () => {
      if (omitBtn) {
        omitBtn.setAttribute("aria-pressed", String(omitted));
        omitBtn.textContent = omitted
          ? tr("js.rev.btnRestore", "Restore Sc. 18")
          : tr("js.rev.btnOmit", "Omit Sc. 18");
      }
      if (sidesBtn) sidesBtn.setAttribute("aria-pressed", String(sides));
      if (sc18Live) sc18Live.hidden = omitted;
      if (sc18Omit) sc18Omit.hidden = !omitted;
      if (p12) {
        p12.dataset.omitted = String(omitted);
        p12.dataset.sides = String(sides);
      }
      if (p12a) p12a.dataset.sides = String(sides);
      if (extraNote) {
        if (lastRevAction === "sides" && sides) {
          extraNote.textContent = tr(
            "js.rev.noteSides",
            "Sides PDF · Sc. 17 struck through, Sc. 18 selected",
          );
        } else if (omitted) {
          extraNote.textContent = tr(
            "js.rev.noteOmitted",
            "Scene 18 OMITTED · Number preserved",
          );
        } else if (sides) {
          extraNote.textContent = tr(
            "js.rev.noteSides",
            "Sides PDF · Sc. 17 struck through, Sc. 18 selected",
          );
        } else {
          extraNote.textContent = tr("js.rev.noteDefault", "Page 13 stays 13");
        }
      }
    };

    if (omitBtn && sc18Live && sc18Omit) {
      omitBtn.addEventListener("click", () => {
        omitted = !omitted;
        lastRevAction = "omit";
        renderRevExtra();
      });
    }

    if (sidesBtn) {
      sidesBtn.addEventListener("click", () => {
        sides = !sides;
        lastRevAction = "sides";
        renderRevExtra();
      });
    }

    onLocaleChange(renderRevExtra);
  }

  // Script | Rundown History mode toggle inside [data-inst-hist]
  const histStudio = doc.querySelector("[data-inst-hist]");
  if (histStudio) {
    const kindBtns = all("[data-hist-kind]", histStudio);
    const scriptModes = histStudio.querySelector("[data-hist-script-modes]");
    const scriptPane = histStudio.querySelector("[data-hist-script-pane]");
    const rundownPane = histStudio.querySelector("[data-hist-rundown-pane]");
    const rViewBtns = all("[data-rhist-view]", histStudio);
    const rBody = histStudio.querySelector("[data-rhist-body]");

    for (const b of kindBtns) {
      b.addEventListener("click", () => {
        const isRd = b.dataset.histKind === "rundown";
        for (const k of kindBtns)
          k.setAttribute("aria-pressed", String(k === b));
        if (scriptModes) scriptModes.hidden = isRd;
        if (scriptPane) scriptPane.hidden = isRd;
        if (rundownPane) rundownPane.hidden = !isRd;
      });
    }

    const getRhistRows = (view) => {
      const segHead = tr("js.rhist.seg.headlines", "Headlines");
      const segCup = tr("js.rhist.seg.cup", "Cup replay");
      const segFog = tr("js.rhist.seg.fog", "Harbour fog warning");
      if (view === "side") {
        return [
          [
            "1",
            segHead,
            tr("js.rhist.badge.match", "Match"),
            "",
            false,
            "1:20 | 1:20",
            tr("js.rhist.safe.identical", "Identical"),
          ],
          [
            "3",
            segCup,
            tr("js.rhist.badge.pos5to3", "Pos 5 → 3"),
            "move",
            false,
            "2:50 | 2:50",
            tr("js.rhist.safe.reordered", "Reordered"),
          ],
          [
            "4",
            segFog,
            tr("js.rhist.badge.trimmed", "Trimmed"),
            "dur",
            false,
            "1:30 | 1:00",
            "−0:30",
          ],
        ];
      }
      if (view === "aswas") {
        const ro = tr("js.rhist.safe.readonly", "Read-only snapshot");
        const snapTime = `${String(broadcastHourFor() - 1).padStart(2, "0")}:45`;
        return [
          ["1", segHead, snapTime, "", true, "1:20", ro],
          ["4", segFog, snapTime, "", true, "1:30", ro],
          ["5", segCup, snapTime, "", true, "2:50", ro],
        ];
      }
      return [
        [
          "1",
          segHead,
          tr("js.rhist.badge.unchanged", "Unchanged"),
          "",
          false,
          "1:20",
          tr("js.rhist.safe.guarded", "Air-window guarded"),
        ],
        [
          "3",
          segCup,
          tr("js.rhist.badge.movedUp2", "Moved ↑2"),
          "move",
          false,
          "2:50",
          tr("js.rhist.safe.singleRow", "Single-row restore"),
        ],
        [
          "4",
          segFog,
          "−0:30",
          "dur",
          true,
          "1:30 → 1:00",
          tr("js.rhist.safe.beforeRestore", "'Before restore' saved"),
        ],
      ];
    };

    let rView = "grid";

    const renderRhist = () => {
      for (const v of rViewBtns)
        v.setAttribute("aria-pressed", String(v.dataset.rhistView === rView));
      const rows = getRhistRows(rView);
      if (!rBody) return;
      rBody.textContent = "";
      for (const [num, seg, badge, tone, ltrBadge, dur, safe] of rows) {
        const trEl = doc.createElement("tr");
        const td1 = doc.createElement("td");
        td1.textContent = fmtNum(num);
        const td2 = doc.createElement("td");
        td2.textContent = seg;
        const td3 = doc.createElement("td");
        const pill = doc.createElement("span");
        pill.className = "lp-diff-pill";
        if (tone) pill.dataset.tone = tone;
        if (ltrBadge) pill.dir = "ltr";
        pill.textContent = badge;
        td3.append(pill);
        const td4 = doc.createElement("td");
        td4.dir = "ltr";
        td4.textContent = dur;
        const td5 = doc.createElement("td");
        if (safe === "−0:30") td5.dir = "ltr";
        td5.textContent = safe;
        trEl.append(td1, td2, td3, td4, td5);
        rBody.append(trEl);
      }
    };

    for (const b of rViewBtns) {
      b.addEventListener("click", () => {
        rView = b.dataset.rhistView || "grid";
        renderRhist();
      });
    }

    onLocaleChange(renderRhist);
  }

  // ---------- 12. Act 5 Tile 3: Authentic /api/v1/ Route Explorer ----------
  const apiSim = doc.querySelector("[data-sim-api]");
  if (apiSim) {
    const routeBtns = all("[data-api-route]", apiSim);
    const pathEl = apiSim.querySelector("[data-api-path]");
    const outEl = apiSim.querySelector("[data-api-out]");
    const ROUTES = {
      folder: {
        path: "/api/v1/folder",
        out: '{"folder":"Harbour Lights","docs":6,"private":"404 excluded"}',
      },
      lines: {
        path: "/api/v1/lines?docId=doc_long_night",
        out: '{"docId":"doc_long_night","blocks":642,"revision":"blue"}',
      },
      fdx: {
        path: "/api/v1/fdx?docId=doc_long_night",
        out: '<FinalDraft DocumentType="Script" Template="No" Version="5"><!-- 104 pp. --></FinalDraft>',
      },
      ink: {
        path: "/api/v1/ink?docId=doc_logbook",
        out: '{"inkVersion":21,"knots":["harbour_sill","trimmed","bell"],"problems":0}',
      },
    };
    for (const b of routeBtns) {
      b.addEventListener("click", () => {
        const r = ROUTES[b.dataset.apiRoute];
        if (!r) return;
        for (const btn of routeBtns)
          btn.setAttribute("aria-pressed", String(btn === b));
        pathEl.textContent = r.path;
        outEl.textContent = r.out;
      });
    }
  }

  // ---------- 13. Canonical Live 24-Theme Studio Prism (#themes-prism, verbatim appearance.ts) ----------
  const prismRoot = doc.querySelector("[data-theme-prism]");
  if (prismRoot) {
    const CATEGORIES = [
      ["all", "All"],
      ["film", "Film"],
      ["tv", "TV"],
      ["news", "News"],
      ["books", "Books"],
      ["stage", "Stage"],
      ["podcast", "Podcast"],
      ["games", "Games"],
    ];

    const THEMES_24 = [
      {
        id: "studio",
        name: "Studio",
        badge: "Default",
        cats: ["film", "tv", "news", "books", "stage", "podcast", "games"],
        whisper: "Two brads, three holes and a clean first draft.",
        l: {
          d: "#e9e6e0",
          r: "#f6f4f0",
          p: "#ffffff",
          f: "#1f1d1a",
          m: "#5a564f",
          ln: "#d8d3ca",
          a: "#2450be",
          s: "#e2e9f8",
          oa: "#ffffff",
        },
        k: {
          d: "#121211",
          r: "#1a1918",
          p: "#2a2826",
          f: "#efece6",
          m: "#b8b2a7",
          ln: "#423f3a",
          a: "#8daeff",
          s: "#25324f",
          oa: "#121211",
        },
      },
      {
        id: "hyperdrive",
        name: "Twin suns",
        badge: "Film",
        cats: ["film"],
        whisper: "A long time ago, on page one of the draft.",
        l: {
          d: "#eae1d1",
          r: "#f6f1e6",
          p: "#fdfbf6",
          f: "#1b1b22",
          m: "#575248",
          ln: "#d6cbb8",
          a: "#734900",
          s: "#f5e8c4",
          oa: "#ffffff",
        },
        k: {
          d: "#0b0e18",
          r: "#111626",
          p: "#1c2336",
          f: "#f0eee8",
          m: "#a4adc4",
          ln: "#2d3857",
          a: "#f0c446",
          s: "#352e1c",
          oa: "#0b0e18",
        },
      },
      {
        id: "starfleet",
        name: "Starlog",
        badge: "Film",
        cats: ["film", "tv"],
        whisper: "Stardate today. Draft in progress.",
        l: {
          d: "#e2e4ee",
          r: "#f2f3f8",
          p: "#fafafd",
          f: "#161724",
          m: "#50536b",
          ln: "#cdd0e0",
          a: "#8c3c08",
          s: "#e6e3f7",
          oa: "#ffffff",
        },
        k: {
          d: "#0b0c12",
          r: "#12141e",
          p: "#1e212f",
          f: "#ececf2",
          m: "#a9add0",
          ln: "#323652",
          a: "#f5a654",
          s: "#2b284a",
          oa: "#0b0c12",
        },
      },
      {
        id: "celluloid",
        name: "Celluloid",
        badge: "Film",
        cats: ["film"],
        whisper:
          "Sixty-five millimetres, desert light and a clean cut before dawn.",
        l: {
          d: "#e6dfd3",
          r: "#f4efe6",
          p: "#fdfbf7",
          f: "#211c17",
          m: "#5c5246",
          ln: "#d4cab9",
          a: "#853910",
          s: "#f2e2cf",
          oa: "#ffffff",
        },
        k: {
          d: "#110f0d",
          r: "#191613",
          p: "#282420",
          f: "#efe8dd",
          m: "#bdb2a2",
          ln: "#3e3831",
          a: "#e8a454",
          s: "#3a2b1d",
          oa: "#110f0d",
        },
      },
      {
        id: "nightwire",
        name: "Electric sheep",
        badge: "Film and games",
        cats: ["film", "games"],
        whisper: "Rain on the glass, calibrated cyan and quiet dreams.",
        l: {
          d: "#dce3e8",
          r: "#eef3f6",
          p: "#fbfdfe",
          f: "#121920",
          m: "#485966",
          ln: "#c5d0d8",
          a: "#005971",
          s: "#d4edf5",
          oa: "#ffffff",
        },
        k: {
          d: "#0b0e12",
          r: "#11161d",
          p: "#1d242e",
          f: "#e6ecee",
          m: "#a3b5c4",
          ln: "#2c3847",
          a: "#3fd4ec",
          s: "#143242",
          oa: "#0b0e12",
        },
      },
      {
        id: "viridian",
        name: "Cold harbour",
        badge: "TV and shows",
        cats: ["tv"],
        whisper: "Please try to enjoy each scene equally.",
        l: {
          d: "#dfe6e4",
          r: "#eff4f2",
          p: "#fcfefd",
          f: "#162020",
          m: "#4a5b59",
          ln: "#c7d3d0",
          a: "#0c5a56",
          s: "#d4eae6",
          oa: "#ffffff",
        },
        k: {
          d: "#0d1316",
          r: "#131b1f",
          p: "#1f292e",
          f: "#e5efee",
          m: "#a7bdbb",
          ln: "#2f4047",
          a: "#67d4c8",
          s: "#19393c",
          oa: "#0d1316",
        },
      },
      {
        id: "marquee",
        name: "Fifty-third",
        badge: "TV and shows",
        cats: ["tv"],
        whisper: "Beneath the dome — cue cards ready in five.",
        l: {
          d: "#dfe4f0",
          r: "#f0f3f9",
          p: "#fafbfd",
          f: "#14192b",
          m: "#4c536e",
          ln: "#c9d0e3",
          a: "#764308",
          s: "#e2e7f7",
          oa: "#ffffff",
        },
        k: {
          d: "#0b1021",
          r: "#111830",
          p: "#20273c",
          f: "#eef1fa",
          m: "#a5b0d1",
          ln: "#2d3a66",
          a: "#f5c162",
          s: "#33203d",
          oa: "#0b1021",
        },
      },
      {
        id: "newsdesk",
        name: "Dateline",
        badge: "News",
        cats: ["news"],
        whisper: "Top of the hour — sharp copy, straight face.",
        l: {
          d: "#e2e4e7",
          r: "#f2f3f5",
          p: "#fafbfc",
          f: "#141619",
          m: "#525760",
          ln: "#cfd3d9",
          a: "#902c06",
          s: "#fce6dc",
          oa: "#ffffff",
        },
        k: {
          d: "#0c0d0f",
          r: "#141619",
          p: "#22252b",
          f: "#eceef2",
          m: "#a7aeb8",
          ln: "#333842",
          a: "#ff8c38",
          s: "#3a2518",
          oa: "#0c0d0f",
        },
      },
      {
        id: "breakingdesk",
        name: "Breaking desk",
        badge: "News",
        cats: ["news"],
        whisper: "Key bulletin ready — crisp copy, calm hands.",
        l: {
          d: "#dfe4ec",
          r: "#eff3f8",
          p: "#fafbfd",
          f: "#141923",
          m: "#4c5666",
          ln: "#c9d2e0",
          a: "#1552a8",
          s: "#dce9fa",
          oa: "#ffffff",
        },
        k: {
          d: "#0c111b",
          r: "#121926",
          p: "#202836",
          f: "#eceff4",
          m: "#a8b4c7",
          ln: "#2e3d57",
          a: "#66c0ff",
          s: "#1b3454",
          oa: "#0c111b",
        },
      },
      {
        id: "broadsheet",
        name: "Broadsheet",
        badge: "News",
        cats: ["news"],
        whisper: "Broadsheet on the desk — verify twice, print once.",
        l: {
          d: "#eedfd5",
          r: "#f8eee7",
          p: "#fef8f4",
          f: "#1f1917",
          m: "#5e504b",
          ln: "#dccbc0",
          a: "#963428",
          s: "#f5dfd6",
          oa: "#ffffff",
        },
        k: {
          d: "#121010",
          r: "#1a1717",
          p: "#2b2626",
          f: "#f2ece8",
          m: "#bfb2ad",
          ln: "#453c3c",
          a: "#f29b7e",
          s: "#3f2723",
          oa: "#121010",
        },
      },
      {
        id: "telegraph",
        name: "Telegraph",
        badge: "News",
        cats: ["news"],
        whisper: "Clatter of the wire — clear facts, clean paragraphs.",
        l: {
          d: "#e0e6e1",
          r: "#f1f5f1",
          p: "#fafcfa",
          f: "#141d18",
          m: "#4a5950",
          ln: "#cad4cd",
          a: "#14633e",
          s: "#d8ede1",
          oa: "#ffffff",
        },
        k: {
          d: "#0c120f",
          r: "#121a16",
          p: "#1e2723",
          f: "#eaf0ec",
          m: "#a5b8ad",
          ln: "#2e4238",
          a: "#5cd69a",
          s: "#193b2a",
          oa: "#0c120f",
        },
      },
      {
        id: "sylvan",
        name: "West march",
        badge: "Books",
        cats: ["books"],
        whisper: "The faithful chronicle — amber light, chapter by chapter.",
        l: {
          d: "#e6e2d5",
          r: "#f4f1e7",
          p: "#fdfbf5",
          f: "#19201a",
          m: "#50594e",
          ln: "#d1ccbc",
          a: "#185a39",
          s: "#dcece1",
          oa: "#ffffff",
        },
        k: {
          d: "#0d130f",
          r: "#131b16",
          p: "#1f2922",
          f: "#efece0",
          m: "#aab6a6",
          ln: "#2f4236",
          a: "#6dd49a",
          s: "#1d3b2b",
          oa: "#0d130f",
        },
      },
      {
        id: "clothbound",
        name: "Clothbound",
        badge: "Books",
        cats: ["books"],
        whisper: "Sewn binding, uncut edges and a quiet library desk.",
        l: {
          d: "#e8e3d9",
          r: "#f6f3ec",
          p: "#fdfbf6",
          f: "#1b1d21",
          m: "#52565e",
          ln: "#d4cec3",
          a: "#1a4875",
          s: "#dee8f2",
          oa: "#ffffff",
        },
        k: {
          d: "#0f141c",
          r: "#151b26",
          p: "#232a36",
          f: "#efede6",
          m: "#adb5c4",
          ln: "#344054",
          a: "#d8ca9c",
          s: "#24344c",
          oa: "#0f141c",
        },
      },
      {
        id: "ambercourt",
        name: "Amber court",
        badge: "Books",
        cats: ["books"],
        whisper: "Walk the pattern steadily, page by page.",
        l: {
          d: "#ece4dc",
          r: "#f7f2ec",
          p: "#fdfbf7",
          f: "#221817",
          m: "#5f4f4c",
          ln: "#d9cdc4",
          a: "#93380d",
          s: "#f5e2d4",
          oa: "#ffffff",
        },
        k: {
          d: "#140d0f",
          r: "#1c1316",
          p: "#2c2124",
          f: "#f2ebe8",
          m: "#bfaead",
          ln: "#473339",
          a: "#ebb854",
          s: "#422526",
          oa: "#140d0f",
        },
      },
      {
        id: "seaandink",
        name: "Sea and ink",
        badge: "Books",
        cats: ["books"],
        whisper: "Only in silence the word — chart the outer reach.",
        l: {
          d: "#e3e5e2",
          r: "#f2f4f2",
          p: "#fbfcfa",
          f: "#171f24",
          m: "#4c5961",
          ln: "#cdd4d4",
          a: "#235270",
          s: "#dde9f0",
          oa: "#ffffff",
        },
        k: {
          d: "#0e1419",
          r: "#141d24",
          p: "#222c34",
          f: "#ebeef0",
          m: "#a9b7c2",
          ln: "#324352",
          a: "#e0ba60",
          s: "#233642",
          oa: "#0e1419",
        },
      },
      {
        id: "copperplate",
        name: "Copperplate",
        badge: "Books",
        cats: ["books"],
        whisper: "Steady lines set in archival ink.",
        l: {
          d: "#e6dfd4",
          r: "#f4efe6",
          p: "#fcf9f3",
          f: "#1f1c18",
          m: "#595349",
          ln: "#d4ccbe",
          a: "#155e59",
          s: "#daeae6",
          oa: "#ffffff",
        },
        k: {
          d: "#12100e",
          r: "#1a1714",
          p: "#2a2622",
          f: "#efeae2",
          m: "#bab2a6",
          ln: "#423a32",
          a: "#6bc9be",
          s: "#1e3633",
          oa: "#12100e",
        },
      },
      {
        id: "proscenium",
        name: "Ghost light",
        badge: "Stage play",
        cats: ["stage"],
        whisper: "The ghost light stays lit till the final curtain.",
        l: {
          d: "#ebe3d8",
          r: "#f7f2ea",
          p: "#fefcf7",
          f: "#221918",
          m: "#61524e",
          ln: "#d9cec2",
          a: "#8c1d31",
          s: "#f5e2e4",
          oa: "#ffffff",
        },
        k: {
          d: "#120e0d",
          r: "#1b1514",
          p: "#2b2321",
          f: "#f2ebe2",
          m: "#bdaea2",
          ln: "#473935",
          a: "#f095a4",
          s: "#422328",
          oa: "#120e0d",
        },
      },
      {
        id: "globetimber",
        name: "Globe timber",
        badge: "Stage play",
        cats: ["stage"],
        whisper: "Quill ink and afternoon daylight on the stage.",
        l: {
          d: "#e6dccb",
          r: "#f5efe3",
          p: "#fcf9f2",
          f: "#211a13",
          m: "#5c5042",
          ln: "#d4c8b4",
          a: "#734813",
          s: "#f0e3ca",
          oa: "#ffffff",
        },
        k: {
          d: "#130f0b",
          r: "#1b1611",
          p: "#2a231d",
          f: "#f0e8dc",
          m: "#bdb09e",
          ln: "#45382c",
          a: "#dfb05c",
          s: "#3d2f1c",
          oa: "#130f0b",
        },
      },
      {
        id: "velvetbox",
        name: "Velvet box",
        badge: "Stage play",
        cats: ["stage"],
        whisper: "Overture in two — quiet in the stalls.",
        l: {
          d: "#eae2de",
          r: "#f7f2ef",
          p: "#fdfbf8",
          f: "#21171d",
          m: "#5e4e58",
          ln: "#d9ced5",
          a: "#732258",
          s: "#f2e1ec",
          oa: "#ffffff",
        },
        k: {
          d: "#140d14",
          r: "#1c131c",
          p: "#2c212c",
          f: "#f2ecf0",
          m: "#bfaebe",
          ln: "#473447",
          a: "#e8c266",
          s: "#42283c",
          oa: "#140d14",
        },
      },
      {
        id: "soundbooth",
        name: "Green room",
        badge: "Podcast",
        cats: ["podcast"],
        whisper: "Levels steady at minus twelve; quiet in the booth.",
        l: {
          d: "#e4e0da",
          r: "#f3f0ec",
          p: "#fdfcf9",
          f: "#1e1a17",
          m: "#5b534c",
          ln: "#d4cdc5",
          a: "#823715",
          s: "#f5e4d8",
          oa: "#ffffff",
        },
        k: {
          d: "#120f0d",
          r: "#1a1613",
          p: "#28231f",
          f: "#f0ebe4",
          m: "#b8aea4",
          ln: "#423831",
          a: "#ed9655",
          s: "#3c281c",
          oa: "#120f0d",
        },
      },
      {
        id: "reeltoreel",
        name: "Reel to reel",
        badge: "Podcast",
        cats: ["podcast"],
        whisper: "Fifteen inches per second — warm tape, steady needles.",
        l: {
          d: "#dfe0e2",
          r: "#f2f0ec",
          p: "#fcfbf8",
          f: "#1b1a19",
          m: "#575551",
          ln: "#cfcdc8",
          a: "#8b3b13",
          s: "#f2e4d8",
          oa: "#ffffff",
        },
        k: {
          d: "#101113",
          r: "#17191c",
          p: "#24262a",
          f: "#edeae4",
          m: "#b5b2ac",
          ln: "#3b3f46",
          a: "#eb9b52",
          s: "#3a2b1e",
          oa: "#101113",
        },
      },
      {
        id: "nightfreq",
        name: "Night frequency",
        badge: "Podcast",
        cats: ["podcast"],
        whisper: "Past midnight — calm phosphor on the dial.",
        l: {
          d: "#e2e0ea",
          r: "#f2f1f7",
          p: "#fafafe",
          f: "#1a1826",
          m: "#545066",
          ln: "#cfccd9",
          a: "#0b5a51",
          s: "#d6ede9",
          oa: "#ffffff",
        },
        k: {
          d: "#0f0e1a",
          r: "#151424",
          p: "#242234",
          f: "#eceaf2",
          m: "#b2aec7",
          ln: "#373354",
          a: "#64d9ba",
          s: "#193836",
          oa: "#0f0e1a",
        },
      },
      {
        id: "chiaroscuro",
        name: "Gilded die",
        badge: "Games",
        cats: ["games"],
        whisper: "Graph paper, twenty facets and ink set in gold.",
        l: {
          d: "#e7e1d6",
          r: "#f5f1e8",
          p: "#fdfbf6",
          f: "#1c1915",
          m: "#5a5244",
          ln: "#d5ccba",
          a: "#684b0f",
          s: "#f2e7ca",
          oa: "#ffffff",
        },
        k: {
          d: "#0d0c0a",
          r: "#151310",
          p: "#23201b",
          f: "#f0eadc",
          m: "#b5ab98",
          ln: "#3b3429",
          a: "#d9b566",
          s: "#342b1a",
          oa: "#0d0c0a",
        },
      },
      {
        id: "nocturne",
        name: "Crossroads",
        badge: "Games",
        cats: ["games"],
        whisper: "By lantern light and sea mist, every path kept.",
        l: {
          d: "#e4dfe8",
          r: "#f3f0f5",
          p: "#fcfaf6",
          f: "#1d1826",
          m: "#574f66",
          ln: "#d1cad9",
          a: "#5b3896",
          s: "#e6def5",
          oa: "#ffffff",
        },
        k: {
          d: "#0f0d17",
          r: "#161322",
          p: "#252136",
          f: "#ede9f5",
          m: "#b1a8c7",
          ln: "#3b3354",
          a: "#b69cff",
          s: "#312652",
          oa: "#0f0d17",
        },
      },
    ];

    const SCHEME_KEY = "manent.site.scheme";
    const PALETTE_KEY = "manent.site.palette";
    const catsEl = prismRoot.querySelector("[data-prism-cats]");
    const gridEl = prismRoot.querySelector("[data-prism-grid]");
    const nameEl = prismRoot.querySelector("[data-prism-active-name]");
    const whisperEl = prismRoot.querySelector("[data-prism-whisper]");
    const schemeBtns = all("[data-prism-scheme]", prismRoot);

    let scheme = readLocal(SCHEME_KEY) === "light" ? "light" : "dark";
    let paletteId = readLocal(PALETTE_KEY) || "newsdesk";
    if (!THEMES_24.some((t) => t.id === paletteId)) paletteId = "newsdesk";
    let activeCat = "all";

    const MASTHEAD_PALETTES = new Set([
      "studio",
      "celluloid",
      "viridian",
      "clothbound",
      "newsdesk",
      "nocturne",
    ]);
    let syncingOwn = false;

    const applyPrism = (nextScheme, nextPalette) => {
      if (nextScheme) {
        scheme = nextScheme;
        writeLocal(SCHEME_KEY, scheme);
      }
      if (nextPalette) {
        paletteId = nextPalette;
        writeLocal(PALETTE_KEY, paletteId);
      }
      const theme = THEMES_24.find((t) => t.id === paletteId) || THEMES_24[7];
      const tok = scheme === "dark" ? theme.k : theme.l;
      syncingOwn = true;
      root.dataset.siteTheme = scheme;
      if (!matchMedia("(prefers-contrast: more)").matches) {
        root.style.setProperty("--desk", tok.d);
        root.style.setProperty(
          "--desk-deep",
          scheme === "dark"
            ? `color-mix(in srgb, ${tok.d} 76%, black)`
            : `color-mix(in srgb, ${tok.d} 93%, black)`,
        );
        root.style.setProperty("--raised", tok.r);
        root.style.setProperty("--paper", tok.p);
        root.style.setProperty("--fg", tok.f);
        root.style.setProperty("--fg-muted", tok.m);
        root.style.setProperty("--line", tok.ln);
        root.style.setProperty("--accent", tok.a);
        root.style.setProperty("--accent-soft", tok.s);
        root.style.setProperty("--on-accent", tok.oa);
      }
      syncingOwn = false;
      syncPrismUI();
    };

    const syncPrismUI = () => {
      const theme = THEMES_24.find((t) => t.id === paletteId) || THEMES_24[7];
      const themeName = tr(`theme.${theme.id}.name`, theme.name);
      const themeBadge = tr(`theme.${theme.id}.badge`, theme.badge);
      const themeWhisper = tr(`theme.${theme.id}.whisper`, theme.whisper);
      if (nameEl) nameEl.textContent = `${themeName} · ${themeBadge}`;
      if (whisperEl) {
        whisperEl.textContent = tr("js.prism.whisperQuote", "“{text}”", {
          text: themeWhisper,
        });
      }
      for (const b of schemeBtns)
        b.setAttribute(
          "aria-pressed",
          String(b.dataset.prismScheme === scheme),
        );
      if (catsEl) {
        for (const c of all(".lp-prism-cat-btn", catsEl)) {
          const id = c.dataset.prismCat;
          const pair = CATEGORIES.find(([cid]) => cid === id);
          if (pair) c.textContent = tr(`theme.cat.${id}`, pair[1]);
        }
      }
      for (const btn of all("[data-prism-id]", gridEl)) {
        const t = THEMES_24.find((x) => x.id === btn.dataset.prismId);
        btn.setAttribute(
          "aria-checked",
          String(btn.dataset.prismId === paletteId),
        );
        btn.hidden = activeCat !== "all" && !(t && t.cats.includes(activeCat));
        if (t) {
          const tok = scheme === "dark" ? t.k : t.l;
          const dot = btn.querySelector(".lp-prism-dot");
          if (dot) {
            dot.style.setProperty("--p-bg", tok.p);
            dot.style.setProperty("--p-ac", tok.a);
          }
          const lbl = btn.querySelector("[data-prism-label]");
          if (lbl) lbl.textContent = tr(`theme.${t.id}.name`, t.name);
        }
      }
    };

    if (catsEl) {
      for (const [id, label] of CATEGORIES) {
        const btn = doc.createElement("button");
        btn.type = "button";
        btn.className = "lp-prism-cat-btn";
        btn.dataset.prismCat = id;
        btn.setAttribute("aria-pressed", String(id === activeCat));
        btn.textContent = tr(`theme.cat.${id}`, label);
        btn.addEventListener("click", () => {
          activeCat = id;
          for (const c of all(".lp-prism-cat-btn", catsEl))
            c.setAttribute("aria-pressed", String(c === btn));
          syncPrismUI();
        });
        catsEl.append(btn);
      }
    }

    for (const t of THEMES_24) {
      const btn = doc.createElement("button");
      btn.type = "button";
      btn.className = "lp-prism-chip";
      btn.setAttribute("role", "radio");
      btn.dataset.prismId = t.id;
      const dot = doc.createElement("span");
      dot.className = "lp-prism-dot";
      dot.setAttribute("aria-hidden", "true");
      const lbl = doc.createElement("span");
      lbl.dataset.prismLabel = "";
      lbl.textContent = tr(`theme.${t.id}.name`, t.name);
      btn.append(dot, lbl);
      btn.addEventListener("click", () => {
        if (MASTHEAD_PALETTES.has(t.id) && window.ManentTheme?.setPalette)
          window.ManentTheme.setPalette(t.id, btn);
        else applyPrism(null, t.id);
      });
      gridEl.append(btn);
    }

    onLocaleChange(syncPrismUI);

    for (const b of schemeBtns) {
      b.addEventListener("click", () => {
        if (window.ManentTheme?.setScheme)
          window.ManentTheme.setScheme(b.dataset.prismScheme, b);
        else applyPrism(b.dataset.prismScheme, null);
      });
    }

    // Keep Prism synced with masthead theme picker (preserving all 18 Prism-only palettes across Light/Dark flips)
    new MutationObserver(() => {
      if (syncingOwn) return;
      const nextScheme = root.dataset.siteTheme === "light" ? "light" : "dark";
      const storedPal = readLocal(PALETTE_KEY) || paletteId;
      const schemeChanged = nextScheme !== scheme;
      scheme = nextScheme;
      if (THEMES_24.some((t) => t.id === storedPal)) paletteId = storedPal;
      if (schemeChanged && !MASTHEAD_PALETTES.has(paletteId)) {
        applyPrism(scheme, paletteId);
        return;
      }
      syncPrismUI();
    }).observe(root, {
      attributes: true,
      attributeFilter: ["data-site-theme", "style"],
    });

    if (readLocal(SCHEME_KEY) || readLocal(PALETTE_KEY))
      applyPrism(scheme, paletteId);
    else syncPrismUI();
  }

  // ---------- 14. Fixed-Height Split Editorial Q&A Desk (#faq) ----------
  const faqDesk = doc.querySelector("[data-faq-desk]");
  if (faqDesk) {
    const items = all(":scope > details", faqDesk);
    const faqDesktop = matchMedia("(min-width: 56rem)");

    const openFaqIndex = (idx, focusSummary) => {
      const clamped = Math.max(0, Math.min(items.length - 1, idx));
      items.forEach((d, i) => {
        d.open = i === clamped;
      });
      if (focusSummary) {
        items[clamped]?.querySelector("summary")?.focus();
      }
    };

    items.forEach((details, idx) => {
      const summary = details.querySelector("summary");
      if (summary) {
        summary.addEventListener("click", (e) => {
          if (faqDesktop.matches && details.open) {
            e.preventDefault();
          }
        });
      }
      details.addEventListener("toggle", () => {
        if (!details.open) return;
        for (const other of items) {
          if (other !== details && other.open) other.open = false;
        }
      });
      for (const btn of all("[data-faq-step]", details)) {
        btn.addEventListener("click", () => {
          const delta = Number(btn.dataset.faqStep) || 0;
          const next = idx + delta;
          if (next < 0 || next >= items.length) return;
          openFaqIndex(next, false);
          const nextBtn = items[next]?.querySelector(
            `[data-faq-step="${delta}"]`,
          );
          if (nextBtn && !nextBtn.disabled) nextBtn.focus();
          else items[next]?.querySelector("summary")?.focus();
        });
      }
    });

    if (faqDesktop.matches && !items.some((d) => d.open) && items[0]) {
      items[0].open = true;
    }
  }

  // ---------- 15. Initial Hash Routing + Lifecycle Hooks ----------
  if (location.hash && location.hash.length > 1) {
    prepareHashTarget(location.hash.slice(1));
  }

  new MutationObserver(() => {
    flushHeadsIfStill();
    scheduleScrollFrame();
  }).observe(root, { attributes: true, attributeFilter: ["data-motion"] });

  if (typeof reducedMedia.addEventListener === "function") {
    reducedMedia.addEventListener("change", () => {
      flushHeadsIfStill();
      scheduleScrollFrame();
    });
  }

  if (win.ManentI18n?.getLocale?.() && win.ManentI18n.getLocale() !== "en") {
    for (const fn of localeRenderers) fn();
  }

  updateScrollChoreography();
})();
