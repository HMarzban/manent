// Shared site navigation runtime: sticky clearance, single Lenis scroll, unified scroll-spy,
// top-layer mobile sheet, and cross-page ⌘K palette. Strict CSP, zero inline style attributes.
(() => {
  "use strict";
  const win = window;
  const doc = document;
  const root = doc.documentElement;
  const qs = (sel, ctx = doc) => ctx.querySelector(sel);
  const all = (sel, ctx = doc) => [...ctx.querySelectorAll(sel)];
  const tr = (k, fb, vars) => win.ManentI18n?.t(k, fb, vars) ?? fb;
  const fmtNum = (n) => win.ManentI18n?.formatNumber?.(n) ?? String(n);
  const normSearch = (s) =>
    String(s || "")
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ك/g, "ک")
      .replace(/[يئى]/g, "ی")
      .replace(/[ةۀە]/g, "ه")
      .replace(/\u200c/g, " ")
      .normalize("NFD")
      .replace(/\p{Mn}/gu, "")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  const SPRITE = root.dataset.mSprite || "assets/icons.svg";
  const BASE = SPRITE.startsWith("/manent/") ? "/manent/" : "./";
  const IS_MAC = /mac|iphone|ipad/i.test(
    navigator.userAgentData?.platform || navigator.platform || "",
  );
  const mqReduced = matchMedia("(prefers-reduced-motion: reduce)");
  const mqForced = matchMedia("(forced-colors: active)");
  const mqRail = matchMedia("(min-width: 48rem)");
  const mqDesktop = matchMedia("(min-width: 64rem)");
  const isStill = () =>
    mqReduced.matches ||
    mqForced.matches ||
    root.dataset.motion === "reduce" ||
    root.dataset.motion === "paused";
  const isDialogOpen = () => Boolean(qs("dialog[open]"));

  // Progressive enhancement hydration
  root.dataset.navReady = "1";
  for (const el of all(".m-nav-menu-btn, .m-nav-utils, [data-pg-palette-open]"))
    el.hidden = false;

  // 1. Sticky clearance, 1px sub-rail sentinel & single Lenis
  const masthead = qs(".masthead");
  const subrail = qs(".m-subrail");
  let mastH = 60;
  let stickyPx = 60;
  let railObs = null;
  let lastStuck = "";

  const setStuck = (stuck) => {
    const val = stuck && mqRail.matches ? "true" : "false";
    if (val === lastStuck) return;
    lastStuck = val;
    if (subrail) subrail.dataset.stuck = val;
    root.dataset.subrailStuck = val;
  };
  let sentinel = null;
  if (subrail) {
    sentinel = doc.createElement("div");
    sentinel.className = "m-subrail-sentinel";
    sentinel.setAttribute("aria-hidden", "true");
    subrail.before(sentinel);
  }
  const bindSentinel = () => {
    if (!sentinel || !("IntersectionObserver" in win)) return;
    railObs?.disconnect();
    const top = Math.max(0, Math.round(mastH));
    railObs = new IntersectionObserver(
      (es) => {
        const e = es.at(-1);
        if (e) setStuck(!e.isIntersecting && e.boundingClientRect.top <= top);
      },
      { rootMargin: `-${top}px 0px 0px 0px`, threshold: 0 },
    );
    railObs.observe(sentinel);
    setStuck(sentinel.getBoundingClientRect().top <= top);
  };
  const measureSticky = () => {
    mastH = masthead ? masthead.getBoundingClientRect().height : 60;
    const rH =
      subrail && mqRail.matches ? subrail.getBoundingClientRect().height : 0;
    stickyPx = Math.max(0, Math.floor(mastH + rH) - (rH ? 1 : 0));
    const px = `${stickyPx}px`;
    root.style.setProperty("--site-sticky-top", px);
    root.style.setProperty("--cmp-sticky-top", px);
    root.style.setProperty("--ds-sticky-top", px);
    root.style.setProperty("--subrail-h", `${Math.round(rH)}px`);
    bindSentinel();
  };
  measureSticky();
  if ("ResizeObserver" in win) {
    const ro = new ResizeObserver(measureSticky);
    if (masthead) ro.observe(masthead);
    if (subrail) ro.observe(subrail);
  }
  win.addEventListener("resize", measureSticky, { passive: true });
  mqRail.addEventListener?.("change", measureSticky);

  let scrollRail = masthead ? qs(".m-scroll-rail", masthead) : null;
  if (masthead && !scrollRail) {
    scrollRail = doc.createElement("span");
    scrollRail.className = "m-scroll-rail";
    scrollRail.setAttribute("aria-hidden", "true");
    masthead.append(scrollRail);
  }
  const scrollCbs = new Set();
  let scrollRaf = 0;
  const paintScroll = () => {
    scrollRaf = 0;
    const y = win.scrollY;
    const stuckNow = sentinel
      ? sentinel.getBoundingClientRect().top <= Math.round(mastH)
      : false;
    if (sentinel) setStuck(stuckNow);
    masthead?.toggleAttribute("data-scrolled", y > 8);
    if (scrollRail) {
      const max = root.scrollHeight - win.innerHeight;
      const pct = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      scrollRail.style.setProperty("--m-scroll", pct.toFixed(4));
    }
    for (const cb of scrollCbs) cb(y);
  };
  const scheduleScroll = () => {
    if (!scrollRaf) scrollRaf = requestAnimationFrame(paintScroll);
  };
  win.addEventListener("scroll", scheduleScroll, { passive: true });
  win.addEventListener("resize", scheduleScroll, { passive: true });

  const LenisCtor = win.ManentVendor?.Lenis || null;
  let lenis = null;
  let lenisRaf = 0;
  const stopLoop = () => {
    if (lenisRaf) cancelAnimationFrame(lenisRaf);
    lenisRaf = 0;
  };
  const startLoop = () => {
    if (lenisRaf || !lenis || doc.hidden || isStill()) return;
    const tick = (now) => {
      if (!lenis || doc.hidden || isStill()) return void (lenisRaf = 0);
      lenis.raf(now);
      lenisRaf = requestAnimationFrame(tick);
    };
    lenisRaf = requestAnimationFrame(tick);
  };
  const syncLenis = () => {
    if (!LenisCtor) return;
    if (isStill()) {
      stopLoop();
      lenis?.destroy();
      lenis = null;
      return;
    }
    if (!lenis) {
      lenis = new LenisCtor({
        autoRaf: false,
        lerp: 0.1,
        smoothWheel: true,
        syncTouch: false,
        anchors: false,
      });
      lenis.on("scroll", scheduleScroll);
    }
    if (isDialogOpen()) lenis.stop();
    else lenis.start();
    startLoop();
  };
  const watchedDlgs = new WeakSet();
  const watchDialog = (dlg) => {
    if (!dlg || watchedDlgs.has(dlg)) return;
    watchedDlgs.add(dlg);
    const sync = () => {
      if (!lenis) return;
      if (dlg.open) lenis.stop();
      else if (!isDialogOpen() && !isStill()) lenis.start();
    };
    dlg.addEventListener("close", sync);
    new MutationObserver(sync).observe(dlg, {
      attributes: true,
      attributeFilter: ["open"],
    });
  };
  for (const dlg of all("dialog")) watchDialog(dlg);

  // 2. Hash hooks, anchor scroll & programmatic focus
  const hashHooks = [];
  const resolveTarget = (target) => {
    if (target instanceof HTMLElement) return target;
    const id = typeof target === "string" ? target.replace(/^#/, "") : "";
    if (!id) return null;
    for (const fn of hashHooks) {
      const hit = fn(id);
      if (hit) return hit;
    }
    return doc.getElementById(id);
  };
  const focusEl = (el) => {
    if (!el) return;
    if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
    el.focus({ preventScroll: true });
  };
  const scrollTo = (
    target,
    { instant = false, focus = false, hash = null } = {},
  ) => {
    const behavior = instant || isStill() ? "auto" : "smooth";
    if (lenis && !isDialogOpen() && !isStill()) lenis.start();
    if (target === "#top" || target === 0) {
      if (lenis && !isStill() && !instant) lenis.scrollTo(0);
      else win.scrollTo({ top: 0, behavior });
      if (focus)
        focusEl(doc.getElementById("top") || doc.getElementById("main"));
    } else {
      const el = resolveTarget(target);
      if (!el) return;
      const offset = -(stickyPx + 20);
      if (lenis && !isStill() && !instant) lenis.scrollTo(el, { offset });
      else
        win.scrollTo({
          top: Math.max(
            0,
            el.getBoundingClientRect().top + win.scrollY + offset,
          ),
          behavior,
        });
      if (focus) focusEl(el);
    }
    if (hash && hash !== "#main") {
      try {
        history.replaceState(null, "", hash);
      } catch {
        /* restricted history */
      }
    }
  };

  // 3. Unified scroll-spy, scene readout & strip focus
  const reachStrip = (item) => {
    const strip = item?.closest?.("[data-strip]");
    if (strip && strip.scrollWidth > strip.clientWidth) {
      const sr = strip.getBoundingClientRect();
      const ir = item.getBoundingClientRect();
      strip.scrollBy({
        left: ir.left + ir.width / 2 - (sr.left + sr.width / 2),
      });
    }
  };
  for (const st of all("[data-strip]"))
    st.addEventListener("focusin", (e) =>
      reachStrip(e.target.closest?.("a, button")),
    );

  const spyMap = new Map();
  for (const nav of all("[data-spy]"))
    for (const a of all('a[href^="#"]', nav)) {
      const id = a.getAttribute("href").slice(1);
      if (!id) continue;
      if (!spyMap.has(id)) spyMap.set(id, []);
      spyMap.get(id).push(a);
    }
  const scenes = all("[data-scene]");
  const readout = qs("[data-scene-readout]");
  const footerEl = qs("[data-footer-scene]");
  const lpRail = qs("[data-lp-rail]");
  let refreshReadout = () => {};
  if (scenes.length && "IntersectionObserver" in win) {
    const vis = new Set();
    let last = scenes[0];
    let inFoot = false;
    refreshReadout = () => {
      if (!readout) return;
      readout.textContent = inFoot
        ? footerEl?.dataset.footerScene || ""
        : last?.dataset.scene || "";
    };
    const paintScene = (active) => {
      if (!active) return;
      last = active;
      if (readout) readout.textContent = active.dataset.scene;
      const key = active.id;
      for (const [id, links] of spyMap)
        for (const a of links) {
          if (id === key) {
            a.setAttribute("aria-current", "location");
            reachStrip(a);
          } else a.removeAttribute("aria-current");
        }
    };
    const obs = new IntersectionObserver(
      (es) => {
        for (const e of es)
          e.isIntersecting ? vis.add(e.target) : vis.delete(e.target);
        if (!inFoot)
          paintScene(
            scenes.find((s) => vis.has(s)) ||
              (win.scrollY < 160 ? scenes[0] : last),
          );
      },
      { rootMargin: "-25% 0px -55% 0px" },
    );
    for (const s of scenes) obs.observe(s);
    if (footerEl)
      new IntersectionObserver(
        (es) => {
          inFoot = es.some((e) => e.isIntersecting);
          lpRail?.classList.toggle("is-in-footer", inFoot);
          if (inFoot) {
            if (readout) readout.textContent = footerEl.dataset.footerScene;
          } else paintScene(scenes.find((s) => vis.has(s)) || last);
        },
        { threshold: 0.15 },
      ).observe(footerEl);
  }

  // 4. Top-layer mobile/tablet sheet (#site-nav-drawer)
  const sheet = doc.getElementById("site-nav-drawer");
  const menuBtn = qs(".m-nav-menu-btn");
  let sheetNoFocus = false;
  let sheetBuilt = false;
  const syncSheet = () => {
    if (!sheet) return;
    const th = win.ManentTheme;
    if (th) {
      const sc = th.getScheme();
      for (const b of all("[data-sheet-scheme]", sheet))
        b.setAttribute("aria-pressed", String(b.dataset.sheetScheme === sc));
      const nm = qs("[data-sheet-theme-name]", sheet);
      if (nm) nm.textContent = th.getPaletteName();
      const box = qs("[data-sheet-swatches]", sheet);
      if (box && th.getPalettes) {
        const pals = th.getPalettes();
        if (!sheetBuilt) {
          sheetBuilt = true;
          box.innerHTML = pals
            .map(
              (p) =>
                `<button type="button" class="pg-swatch m-sheet-swatch" role="radio" data-sheet-palette="${p.id}"><span class="pg-swatch-chip" aria-hidden="true"></span><span data-sheet-palette-label>${th.getPaletteLabel?.(p.id) || p.name}</span></button>`,
            )
            .join("");
          for (const b of all("[data-sheet-palette]", box))
            b.addEventListener("click", () =>
              th.setPalette?.(b.dataset.sheetPalette, b),
            );
        }
        const cur = th.getPalette();
        for (const sw of all("[data-sheet-palette]", box)) {
          const p = pals.find((x) => x.id === sw.dataset.sheetPalette);
          sw.setAttribute(
            "aria-checked",
            String(sw.dataset.sheetPalette === cur),
          );
          const lbl = qs("[data-sheet-palette-label]", sw);
          if (p && lbl) lbl.textContent = th.getPaletteLabel?.(p.id) || p.name;
          const ch = qs(".pg-swatch-chip", sw);
          if (p && ch) {
            const tk = sc === "dark" ? p.k : p.l;
            ch.style.setProperty("--sw-bg", tk.p);
            ch.style.setProperty("--sw-ac", tk.a);
          }
        }
      }
    }
    const mb = qs("[data-sheet-motion-state]", sheet);
    if (mb)
      mb.textContent =
        root.dataset.motion === "play"
          ? tr("ui.state.on", "On")
          : tr("ui.state.paused", "Paused");
  };
  const closeOverlays = (keep) => {
    if (keep !== "theme") win.ManentTheme?.closePopover?.();
    if (keep !== "lang") win.ManentI18n?.closePopover?.();
    if (keep !== "sheet" && sheet?.open) {
      sheetNoFocus = true;
      sheet.close();
    }
    if (keep !== "palette" && palDlg?.open) {
      palNoFocus = true;
      palDlg.close();
    }
    const watchDlg = doc.getElementById("watch");
    if (keep !== "watch" && watchDlg?.open) {
      watchDlg.dataset.watchNoFocus = "1";
      watchDlg.close();
    }
    if (lenis && !isDialogOpen() && !isStill()) lenis.start();
  };
  if (sheet && menuBtn) {
    watchDialog(sheet);
    menuBtn.addEventListener("click", () => {
      if (sheet.open) return void sheet.close();
      closeOverlays("sheet");
      syncSheet();
      sheetNoFocus = false;
      if (!sheet.open) sheet.showModal();
      menuBtn.setAttribute("aria-expanded", "true");
    });
    sheet.addEventListener("click", (e) => {
      if (e.target === sheet || e.target.closest("[data-nav-sheet-close]"))
        sheet.close();
    });
    sheet.addEventListener("close", () => {
      menuBtn.setAttribute("aria-expanded", "false");
      if (!sheetNoFocus) menuBtn.focus();
      sheetNoFocus = false;
    });
    for (const b of all("[data-sheet-scheme]", sheet))
      b.addEventListener("click", () =>
        win.ManentTheme?.setScheme(b.dataset.sheetScheme, b),
      );
    mqDesktop.addEventListener?.("change", (e) => {
      if (e.matches && sheet.open) {
        sheetNoFocus = true;
        sheet.close();
      }
    });
  }

  // 5. Cross-page ⌘K Command & Jump Palette
  const isCmp = Boolean(qs(".cmp-rail-shell"));
  const isDS = Boolean(doc.getElementById("ds-theme-grid"));
  const is404 = Boolean(qs(".lp-missing"));
  const isHome = !isCmp && !isDS && !is404;
  let palProv = null;
  let palMode = "site";
  let palScope = "all";
  let palCtx = "dialogue";
  let palIdx = 0;
  let palRows = [];
  let palOpener = null;
  let palNoFocus = false;

  const palDlg = doc.createElement("dialog");
  palDlg.className = "pg-palette";
  palDlg.id = "pg-palette-dialog";
  palDlg.setAttribute("aria-labelledby", "pg-pal-title");
  palDlg.setAttribute("aria-modal", "true");
  palDlg.setAttribute("data-lenis-prevent", "");
  palDlg.innerHTML =
    `<div class="pg-pal-head"><svg class="m-icon" aria-hidden="true"><use href="${SPRITE}#i-search"/></svg>` +
    `<label class="m-sr" id="pg-pal-title" for="pg-pal-input">Command and navigation palette</label>` +
    `<input id="pg-pal-input" class="pg-pal-input" type="text" autocomplete="off" role="combobox" aria-expanded="true" aria-controls="pg-pal-list" aria-autocomplete="list" data-pal-input/>` +
    `<button type="button" class="pg-pal-close" data-pal-close><span class="m-sr" data-pal-close-sr>Close palette </span><kbd>Esc</kbd></button></div>` +
    `<div class="pg-pal-strip"><div class="pg-pal-scopes" role="tablist" aria-label="Palette scope" data-pal-scopes></div>` +
    `<div class="pg-pal-contexts" role="group" aria-label="Simulated editor context" data-pal-contexts hidden></div></div>` +
    `<ul id="pg-pal-list" class="pg-pal-list" role="listbox" aria-label="Matching items" data-pal-list></ul>` +
    `<div class="pg-pal-foot"><span data-pal-status aria-live="polite"></span>` +
    `<span class="pg-pal-keys"><span><kbd>↑</kbd><kbd>↓</kbd> <span data-pal-hint-move>move</span></span><span><kbd>←</kbd><kbd>→</kbd> <span data-pal-hint-scope>scope</span></span><span><kbd>↵</kbd> <span data-pal-hint-run>run</span></span></span></div>`;
  doc.body.append(palDlg);
  watchDialog(palDlg);

  const palTitle = qs("#pg-pal-title", palDlg);
  const palCloseSr = qs("[data-pal-close-sr]", palDlg);
  const palHintMove = qs("[data-pal-hint-move]", palDlg);
  const palHintScope = qs("[data-pal-hint-scope]", palDlg);
  const palHintRun = qs("[data-pal-hint-run]", palDlg);
  const palInput = qs("[data-pal-input]", palDlg);
  const palScopes = qs("[data-pal-scopes]", palDlg);
  const palCtxEl = qs("[data-pal-contexts]", palDlg);
  const palList = qs("[data-pal-list]", palDlg);
  const palStatus = qs("[data-pal-status]", palDlg);
  const getScopes = (mode) =>
    mode === "demo"
      ? [
          ["all", "", tr("ui.pal.scopeAll", "All")],
          ["commands", ">", tr("ui.pal.scopeCommands", "Commands")],
          ["settings", ",", tr("ui.pal.scopeSettings", "Settings")],
          ["goto", "#", tr("ui.pal.scopeGoto", "Go to")],
          ["scripts", "/", tr("ui.pal.scopeScripts", "Scripts")],
        ]
      : [
          ["all", "", tr("ui.pal.scopeAll", "All")],
          ...(!is404
            ? [["page", "#", tr("ui.pal.scopePage", "On this page")]]
            : []),
          ["pages", "/", tr("ui.pal.scopePages", "Pages")],
          ["tools", ">", tr("ui.pal.scopeTools", "Tools")],
          ["theme", ",", tr("ui.pal.scopeAppearance", "Appearance")],
        ];
  const jumpPal = (h) => {
    palNoFocus = true;
    palDlg.close();
    scrollTo(h, { focus: true, hash: h });
  };

  const buildSiteItems = (api) => {
    const th = win.ManentTheme;
    const dark = th
      ? th.getScheme() === "dark"
      : root.dataset.siteTheme !== "light";
    const paused = root.dataset.motion !== "play";
    const watch = qs('[data-watch="watch"]');
    const getHref =
      qs(".masthead [data-get]")?.getAttribute("href") || `${BASE}#download`;
    const seen = new Set();
    const out = [];
    const add = (group, scope, label, run, extra) =>
      out.push({ group, scope, label, run, ...extra });
    const grpPage = tr("ui.pal.groupPage", "On this page");
    const grpPages = tr("ui.pal.groupPages", "Pages");
    const grpAppear = tr("ui.pal.groupAppearance", "Appearance & motion");
    const grpLang = tr("ui.pal.groupLanguage", "Language");
    const grpActions = tr("ui.pal.groupActions", "Actions");
    const curLabel = tr("ui.pal.current", "Current");
    if (!is404) {
      for (const a of all(
        '.lp-rail a[href^="#"], .cmp-jump-list a[href^="#"], .ds-jump-list a[href^="#"]',
      )) {
        const h = a.getAttribute("href");
        const l = (a.textContent || "").replace(/\s+/g, " ").trim();
        if (h && l && !seen.has(h)) {
          seen.add(h);
          add(grpPage, "page", l, () => jumpPal(h), { hint: h });
        }
      }
    }
    if (palProv?.getAnchors) out.push(...palProv.getAnchors(api));
    for (const [label, here, url, hint] of [
      [
        tr("ui.pal.overview", "Overview"),
        isHome,
        BASE,
        tr("ui.pal.home", "Home"),
      ],
      [
        tr("ui.pal.compare", "Compare 11 tools"),
        isCmp,
        `${BASE}compare.html`,
        "compare.html",
      ],
      [
        tr("ui.pal.designSystem", "Design system & 24 themes"),
        isDS,
        `${BASE}design-system.html`,
        "design-system.html",
      ],
    ])
      add(
        grpPages,
        "pages",
        label,
        () => (here ? jumpPal("#top") : (location.href = url)),
        { hint: here ? curLabel : hint },
      );
    if (palProv?.getTools) out.push(...palProv.getTools(api));
    add(
      grpAppear,
      "theme",
      tr("ui.pal.darkMode", "Dark mode"),
      () => {
        th?.setScheme(dark ? "light" : "dark", palDlg);
        renderPal();
      },
      { toggle: dark, keywords: "dark light theme scheme" },
    );
    if (th?.cyclePalette)
      add(
        grpAppear,
        "theme",
        tr("ui.pal.cyclePalette", "Cycle studio palette"),
        () => {
          th.cyclePalette(palDlg);
          renderPal();
        },
        { hint: th.getPaletteName(), keywords: "theme palette colour color" },
      );
    add(
      grpAppear,
      "theme",
      tr("ui.pal.pauseMotion", "Pause animations"),
      () => {
        win.ManentMotion?.toggle?.();
        renderPal();
      },
      { toggle: paused, keywords: "motion animation reduce pause" },
    );
    const i18n = win.ManentI18n;
    if (i18n?.getLocales) {
      const curLoc = i18n.getLocale();
      for (const loc of i18n.getLocales()) {
        add(
          grpLang,
          "theme",
          loc.native,
          () => {
            void i18n.setLocale(loc.id).then(() => {
              if (palDlg.open) renderPal();
            });
          },
          {
            hint: loc.id === curLoc ? curLabel : loc.code,
            script: loc.script,
            keywords: `language lang locale ${loc.id} ${loc.code} ${loc.label} ${loc.native} ${loc.dir}`,
          },
        );
      }
    }
    add(
      grpActions,
      "tools",
      tr("ui.pal.download", "Download Manent"),
      () =>
        getHref.startsWith("#") ? jumpPal(getHref) : (location.href = getHref),
      { hint: tr("ui.pal.platforms", "Mac, Windows, Linux") },
    );
    add(
      grpActions,
      "tools",
      tr("ui.pal.copyDemo", "Copy bun run demo"),
      async () => {
        palDlg.close();
        try {
          await navigator.clipboard.writeText("bun run demo");
          win.ManentMotion?.toast(
            tr("ui.pal.copiedDemo", "Copied bun run demo"),
            { tone: "ok" },
          );
        } catch {
          win.ManentMotion?.toast(tr("ui.pal.runDemo", "Run: bun run demo"), {
            tone: "info",
          });
        }
      },
      { hint: tr("ui.pal.quickstart", "Quickstart") },
    );
    if (watch)
      add(
        grpActions,
        "tools",
        tr("ui.pal.watch", "Watch in 105 seconds"),
        () => {
          const returnEl = palOpener;
          api.close();
          if (win.ManentWatch) win.ManentWatch.open(returnEl);
          else watch.click();
        },
        { hint: tr("ui.pal.recording", "Recording") },
      );
    add(
      grpActions,
      "tools",
      tr("ui.pal.star", "Star on GitHub"),
      () => (location.href = "https://github.com/HMarzban/manent"),
      { hint: "github.com" },
    );
    add(
      grpActions,
      "tools",
      tr("ui.pal.docs", "Documentation"),
      () =>
        (location.href =
          "https://github.com/HMarzban/manent/blob/main/docs/README.md"),
      { hint: "docs/README.md" },
    );
    return out;
  };

  const updateSel = () => {
    const opts = all('[role="option"]', palList);
    opts.forEach((e, i) =>
      e.setAttribute("aria-selected", String(i === palIdx)),
    );
    if (opts[palIdx]) {
      palInput.setAttribute("aria-activedescendant", opts[palIdx].id);
      opts[palIdx].scrollIntoView({ block: "nearest" });
    } else palInput.removeAttribute("aria-activedescendant");
  };

  let builtScopeKey = "";
  let builtCtxList = null;

  const renderPal = () => {
    const locId = win.ManentI18n?.getLocale?.() || "en";
    if (palTitle)
      palTitle.textContent = tr(
        "ui.pal.title",
        "Command and navigation palette",
      );
    if (palCloseSr)
      palCloseSr.textContent = tr("ui.pal.close", "Close palette ");
    if (palHintMove) palHintMove.textContent = tr("ui.pal.hintMove", "move");
    if (palHintScope)
      palHintScope.textContent = tr("ui.pal.hintScope", "scope");
    if (palHintRun) palHintRun.textContent = tr("ui.pal.hintRun", "run");
    palScopes.setAttribute(
      "aria-label",
      tr("ui.pal.scopeAria", "Palette scope"),
    );
    palCtxEl.setAttribute(
      "aria-label",
      tr("ui.pal.ctxAria", "Simulated editor context"),
    );
    palList.setAttribute("aria-label", tr("ui.pal.listAria", "Matching items"));
    palInput.placeholder =
      palMode === "demo"
        ? tr(
            "ui.pal.placeholderDemo",
            "Type a command, setting (lines 52), or jump (page 12)…",
          )
        : is404
          ? tr(
              "ui.pal.placeholder404",
              "Jump to a page, change theme, or run an action…",
            )
          : tr(
              "ui.pal.placeholderSite",
              "Jump to a section, page, theme, or tool…",
            );
    const scopeKey = `${palMode}:${locId}`;
    if (builtScopeKey !== scopeKey) {
      builtScopeKey = scopeKey;
      palScopes.innerHTML = getScopes(palMode)
        .map(
          ([id, pre, lbl]) =>
            `<button type="button" class="pg-pal-scope" role="tab" data-pal-scope="${id}">${pre ? `<span class="pg-pal-prefix" aria-hidden="true">${pre}</span>` : ""}${lbl}</button>`,
        )
        .join("");
      for (const b of all("[data-pal-scope]", palScopes))
        b.addEventListener("click", (e) => {
          palScope = b.dataset.palScope;
          palIdx = 0;
          renderPal();
          if (e.detail > 0) palInput.focus();
        });
    }
    for (const b of all("[data-pal-scope]", palScopes)) {
      const selected = b.dataset.palScope === palScope;
      b.setAttribute("aria-selected", String(selected));
      b.tabIndex = selected ? 0 : -1;
    }

    const ctxs = palMode === "demo" ? palProv?.contexts : null;
    palCtxEl.hidden = !ctxs;
    if (ctxs) {
      if (builtCtxList !== ctxs) {
        builtCtxList = ctxs;
        palCtxEl.innerHTML = ctxs
          .map(
            ([id, lbl]) =>
              `<button type="button" class="pg-pal-ctx" data-pal-ctx="${id}">${lbl}</button>`,
          )
          .join("");
        for (const b of all("[data-pal-ctx]", palCtxEl))
          b.addEventListener("click", (e) => {
            palCtx = b.dataset.palCtx;
            palIdx = 0;
            renderPal();
            if (e.detail > 0) palInput.focus();
          });
      }
      for (const b of all("[data-pal-ctx]", palCtxEl))
        b.setAttribute("aria-pressed", String(b.dataset.palCtx === palCtx));
    }

    let raw = palInput.value.trim();
    let eff = palScope;
    const pm =
      palMode === "demo"
        ? { ">": "commands", ",": "settings", "#": "goto", "/": "scripts" }
        : { "#": "page", "/": "pages", ">": "tools", ",": "theme" };
    if (raw && pm[raw[0]]) {
      eff = pm[raw[0]];
      raw = raw.slice(1).trim();
    }
    const q = raw.toLowerCase();
    const qNorm = normSearch(raw);
    const api = {
      ctx: palCtx,
      jump: jumpPal,
      render: renderPal,
      close: () => {
        palNoFocus = true;
        palDlg.close();
      },
      switchToDemo: () => {
        palMode = "demo";
        palScope = "all";
        palIdx = 0;
        renderPal();
      },
      switchToSite: () => {
        palMode = "site";
        palScope = "all";
        palIdx = 0;
        renderPal();
      },
    };
    const special =
      palMode === "demo" && q ? palProv?.handleQuery?.(q, api) : null;
    const pool = special?.length
      ? special
      : palMode === "demo" && palProv?.getDemoItems
        ? palProv.getDemoItems(api)
        : buildSiteItems(api);
    palRows = special?.length
      ? special
      : pool.filter(
          (it) =>
            (eff === "all" || it.scope === eff) &&
            (!qNorm ||
              qNorm
                .split(/\s+/)
                .every((p) =>
                  normSearch(
                    `${it.label} ${it.hint || ""} ${it.keywords || ""} ${it.group}`,
                  ).includes(p),
                )),
        );
    if (palIdx >= palRows.length) palIdx = 0;
    palList.textContent = "";
    let grp = "";
    palRows.forEach((r, i) => {
      if (r.group !== grp) {
        grp = r.group;
        const g = doc.createElement("li");
        g.className = "pg-pal-group";
        g.setAttribute("role", "presentation");
        g.textContent = grp;
        palList.append(g);
      }
      const li = doc.createElement("li");
      li.id = `pg-pal-opt-${i}`;
      li.className = "pg-pal-item";
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", String(i === palIdx));
      const left = doc.createElement("span");
      left.className = "pg-pal-label";
      if (r.script) left.dataset.script = r.script;
      left.textContent = r.label;
      const meta = doc.createElement("span");
      meta.className = "pg-pal-meta";
      if (typeof r.toggle === "boolean")
        meta.innerHTML = `<span class="pg-pal-switch" data-on="${r.toggle}"><span>${r.toggle ? tr("ui.state.on", "On") : tr("ui.state.off", "Off")}</span><span class="pg-pal-track" aria-hidden="true"></span></span>`;
      else if (r.hint) {
        if (/^(⌘|Ctrl|Enter\b|\/$)/i.test(r.hint)) {
          const k = doc.createElement("kbd");
          k.textContent = IS_MAC ? r.hint : r.hint.replace("⌘", "Ctrl+");
          meta.append(k);
        } else meta.textContent = r.hint;
      }
      li.append(left, meta);
      li.addEventListener("mouseenter", () => {
        palIdx = i;
        updateSel();
      });
      li.addEventListener("click", () => r.run());
      palList.append(li);
    });
    if (!palRows.length) {
      const em = doc.createElement("li");
      em.className = "pg-pal-group";
      em.textContent =
        palMode === "demo"
          ? tr(
              "ui.pal.emptyDemo",
              "No matching commands — try 'lines 52', 'page 12', or 'dark'",
            )
          : tr(
              "ui.pal.emptySite",
              "No matches — try a section name, 'compare', 'themes', or 'dark'",
            );
      palList.append(em);
    }
    updateSel();
    palStatus.textContent =
      palMode === "demo" && palProv?.getDemoStatus
        ? tr("ui.pal.statusDemo", "{status} · {count} shown", {
            status: palProv.getDemoStatus(palCtx),
            count: fmtNum(palRows.length),
          })
        : palRows.length === 1
          ? tr("ui.pal.statusOne", "{count} result", {
              count: fmtNum(palRows.length),
            })
          : tr("ui.pal.statusMany", "{count} results", {
              count: fmtNum(palRows.length),
            });
  };

  const openPalette = (mode = "site", opener = null) => {
    palOpener = opener?.closest?.("#site-nav-drawer")
      ? menuBtn
      : opener || doc.activeElement;
    closeOverlays("palette");
    palMode = mode === "demo" && palProv?.getDemoItems ? "demo" : "site";
    palScope = "all";
    palInput.value = "";
    palIdx = 0;
    palNoFocus = false;
    if (!palDlg.open) palDlg.showModal();
    renderPal();
    palInput.focus();
  };
  qs("[data-pal-close]", palDlg).addEventListener("click", () =>
    palDlg.close(),
  );
  palDlg.addEventListener("click", (e) => {
    if (e.target === palDlg) palDlg.close();
  });
  palDlg.addEventListener("close", () => {
    if (!palNoFocus) palOpener?.focus?.();
    palNoFocus = false;
  });
  palScopes.addEventListener("keydown", (e) => {
    const tabs = all('[role="tab"]', palScopes);
    const i = tabs.indexOf(e.target);
    if (i < 0) return;
    const rtl = root.dir === "rtl";
    const fwd = (i + 1) % tabs.length;
    const bwd = (i - 1 + tabs.length) % tabs.length;
    const next = {
      ArrowRight: rtl ? bwd : fwd,
      ArrowLeft: rtl ? fwd : bwd,
      Home: 0,
      End: tabs.length - 1,
    }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    palScope = tabs[next].dataset.palScope;
    palIdx = 0;
    renderPal();
    qs(`[data-pal-scope="${palScope}"]`, palScopes)?.focus();
  });
  palInput.addEventListener("input", () => {
    palIdx = 0;
    renderPal();
  });
  palDlg.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" && palRows.length) {
      e.preventDefault();
      if (doc.activeElement !== palInput) palInput.focus();
      palIdx = (palIdx + 1) % palRows.length;
      updateSel();
    } else if (e.key === "ArrowUp" && palRows.length) {
      e.preventDefault();
      if (doc.activeElement !== palInput) palInput.focus();
      palIdx = (palIdx - 1 + palRows.length) % palRows.length;
      updateSel();
    } else if (e.key === "Enter" && e.target === palInput && palRows[palIdx]) {
      e.preventDefault();
      palRows[palIdx].run();
    }
  });

  // Global triggers, anchor scroll & ⌘K shortcut
  doc.addEventListener("click", (e) => {
    const pb = e.target.closest?.("[data-pg-palette-open]");
    if (pb) {
      e.preventDefault();
      return void openPalette(pb.dataset.pgPaletteOpen || "site", pb);
    }
    const link = e.target.closest?.('a[href^="#"]');
    if (!link || link.hasAttribute("data-watch")) return;
    const hash = link.getAttribute("href");
    if (!hash || hash === "#") return;
    const id = hash.slice(1);
    const target =
      id === "top" ? doc.getElementById("top") || doc.body : resolveTarget(id);
    if (!target) return;
    e.preventDefault();
    closeOverlays();
    scrollTo(id === "top" ? "#top" : target, {
      focus:
        link.classList.contains("skip") ||
        e.detail === 0 ||
        id === "main" ||
        Boolean(link.closest("#site-nav-drawer")),
      hash: id === "main" ? null : hash,
    });
  });
  doc.addEventListener("keydown", (e) => {
    if (
      (e.metaKey || e.ctrlKey) &&
      !e.altKey &&
      !e.shiftKey &&
      e.key.toLowerCase() === "k"
    ) {
      e.preventDefault();
      palDlg.open ? palDlg.close() : openPalette("site", doc.activeElement);
    }
  });
  const applyHash = (instant) => {
    const id = location.hash?.slice(1);
    const t = id ? resolveTarget(id) : null;
    if (t) {
      measureSticky();
      scrollTo(t, { instant });
    }
  };
  win.addEventListener("load", () => setTimeout(() => applyHash(true), 40), {
    once: true,
  });
  win.addEventListener("hashchange", () => applyHash(isStill()));
  win.addEventListener("manent:theme-change", () => {
    syncSheet();
    if (palDlg.open) renderPal();
    measureSticky();
  });
  win.addEventListener("manent:locale-change", () => {
    refreshReadout();
    syncSheet();
    if (palDlg.open) renderPal();
    measureSticky();
  });
  new MutationObserver(() => {
    syncLenis();
    syncSheet();
    if (palDlg.open) renderPal();
  }).observe(root, { attributes: true, attributeFilter: ["data-motion"] });
  new MutationObserver(measureSticky).observe(root, {
    attributes: true,
    attributeFilter: ["data-site-theme", "data-ds-theme"],
  });
  mqReduced.addEventListener?.("change", syncLenis);
  mqForced.addEventListener?.("change", syncLenis);
  doc.addEventListener("visibilitychange", () =>
    doc.hidden ? stopLoop() : syncLenis(),
  );

  win.ManentNav = {
    measureSticky,
    getStickyOffset: () => stickyPx,
    scrollTo,
    onScroll: (cb) => typeof cb === "function" && scrollCbs.add(cb),
    registerHashHook: (fn) => typeof fn === "function" && hashHooks.push(fn),
    registerPaletteProvider: (p) => (palProv = p),
    openPalette,
    closeOverlays,
    isDialogOpen,
  };
  syncSheet();
  syncLenis();
  paintScroll();
})();
