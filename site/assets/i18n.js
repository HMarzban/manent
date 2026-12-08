// Shared 5-locale site internationalisation runtime (en, ar, fa, fr, es).
// Strict CSP: lazy per-locale packs load via <script async> (script-src 'self'),
// zero network fetch calls, zero HTML injection, zero inline styles, 0 KB fetched on default English boot.
(() => {
  "use strict";
  const win = window;
  const doc = document;
  const root = doc.documentElement;
  const all = (sel, ctx = doc) => [...ctx.querySelectorAll(sel)];
  const qs = (sel, ctx = doc) => ctx.querySelector(sel);

  const STORE_KEY = "manent.site.lang";
  const LOCALES = Object.freeze([
    Object.freeze({
      id: "en",
      bcp47: "en-GB",
      dir: "ltr",
      code: "EN",
      native: "English",
      label: "English",
      script: "ltr",
    }),
    Object.freeze({
      id: "ar",
      bcp47: "ar",
      dir: "rtl",
      code: "AR",
      native: "العربية",
      label: "Arabic",
      script: "rtl",
    }),
    Object.freeze({
      id: "fa",
      bcp47: "fa-IR",
      dir: "rtl",
      code: "FA",
      native: "فارسی",
      label: "Persian",
      script: "rtl",
    }),
    Object.freeze({
      id: "fr",
      bcp47: "fr-FR",
      dir: "ltr",
      code: "FR",
      native: "Français",
      label: "French",
      script: "ltr",
    }),
    Object.freeze({
      id: "es",
      bcp47: "es-ES",
      dir: "ltr",
      code: "ES",
      native: "Español",
      label: "Spanish",
      script: "ltr",
    }),
  ]);
  const BY_ID = new Map(LOCALES.map((item) => [item.id, item]));

  const normalizeLocale = (raw) => {
    if (typeof raw !== "string") return null;
    const base = raw.trim().toLowerCase().split(/[-_]/)[0];
    return BY_ID.has(base) ? base : null;
  };

  const readStore = () => {
    try {
      return normalizeLocale(win.localStorage?.getItem(STORE_KEY));
    } catch {
      return null;
    }
  };
  const writeStore = (loc) => {
    try {
      win.localStorage?.setItem(STORE_KEY, loc);
    } catch {
      // storage can be blocked
    }
  };

  const readUrlLocale = () => {
    try {
      return normalizeLocale(
        new URLSearchParams(win.location.search).get("lang"),
      );
    } catch {
      return null;
    }
  };

  const writeUrlLocale = (loc) => {
    try {
      const url = new URL(win.location.href);
      if (loc === "en") url.searchParams.delete("lang");
      else url.searchParams.set("lang", loc);
      const next =
        url.pathname +
        (url.search ? url.search : "") +
        (url.hash ? url.hash : "");
      win.history?.replaceState?.(null, "", next);
    } catch {
      // history can be restricted
    }
  };

  const isCmp = () => Boolean(qs(".cmp-rail-shell"));
  const isDS = () => Boolean(doc.getElementById("ds-theme-grid"));
  const is404 = () => Boolean(qs(".lp-missing"));
  const isHome = () => !isCmp() && !isDS() && !is404();

  const SPRITE = root.dataset.mSprite || "assets/icons.svg";
  const BASE = SPRITE.startsWith("/manent/") ? "/manent/" : "./";

  const packs = new Map();
  const pendingLoads = new Map();
  const resolvers = new Map();
  const enText = new WeakMap();
  const enAttr = new WeakMap();
  let enMeta = null;

  let activeLocale = "en";
  let domLocale = "en";
  let reqEpoch = 0;

  const formatVars = (str, vars) => {
    if (!vars || typeof str !== "string") return str;
    return str.replace(/\{(\w+)\}/g, (match, key) =>
      Object.hasOwn(vars, key) && vars[key] !== undefined
        ? String(vars[key])
        : match,
    );
  };

  const lookup = (pack, key) => {
    if (!pack || !key) return undefined;
    if (pack.ui && typeof pack.ui[key] === "string") return pack.ui[key];
    if (pack.text && typeof pack.text[key] === "string") return pack.text[key];
    if (pack.attr && typeof pack.attr[key] === "string") return pack.attr[key];
    return undefined;
  };

  const t = (key, fallback = "", vars) => {
    const base =
      activeLocale === "en"
        ? fallback
        : (lookup(packs.get(activeLocale), key) ?? fallback);
    return formatVars(base, vars);
  };

  const parseAttrSpec = (raw) =>
    (raw || "")
      .split(",")
      .map((pair) => pair.trim())
      .filter(Boolean)
      .map((pair) => {
        const idx = pair.indexOf(":");
        if (idx < 1) return null;
        return [pair.slice(0, idx).trim(), pair.slice(idx + 1).trim()];
      })
      .filter(Boolean);

  const captureEnglish = () => {
    if (!enMeta) {
      const descEl = qs('meta[name="description"]');
      enMeta = {
        title: doc.title,
        description: descEl ? descEl.getAttribute("content") || "" : "",
      };
    }
    if (domLocale !== "en") return;
    for (const el of all("[data-i18n]")) {
      if (!enText.has(el)) enText.set(el, el.textContent || "");
    }
    for (const el of all("[data-i18n-attr]")) {
      let map = enAttr.get(el);
      if (!map) {
        map = new Map();
        enAttr.set(el, map);
      }
      for (const [attrName] of parseAttrSpec(el.dataset.i18nAttr)) {
        if (!map.has(attrName)) map.set(attrName, el.getAttribute(attrName));
      }
    }
  };

  const packUrlFor = (loc) => {
    const stamped = root.getAttribute(`data-i18n-${loc}`);
    if (stamped) return stamped;
    return `${BASE}assets/i18n-${loc}.js`;
  };

  const loadPack = (loc) => {
    if (loc === "en" || packs.has(loc)) return Promise.resolve(packs.get(loc));
    if (pendingLoads.has(loc)) return pendingLoads.get(loc);
    const promise = new Promise((resolve, reject) => {
      resolvers.set(loc, resolve);
      const script = doc.createElement("script");
      script.src = packUrlFor(loc);
      script.async = true;
      script.addEventListener("load", () => {
        if (packs.has(loc)) {
          resolvers.delete(loc);
          resolve(packs.get(loc));
        } else {
          pendingLoads.delete(loc);
          resolvers.delete(loc);
          reject(new Error(`Locale pack ${loc} did not register`));
        }
      });
      script.addEventListener("error", () => {
        pendingLoads.delete(loc);
        resolvers.delete(loc);
        script.remove();
        reject(new Error(`Could not load locale pack ${loc}`));
      });
      (doc.head || root).append(script);
    });
    pendingLoads.set(loc, promise);
    return promise;
  };

  const applyMeta = (loc, pack) => {
    if (!enMeta) return;
    const descEl = qs('meta[name="description"]');
    if (loc === "en") {
      doc.title = enMeta.title;
      if (descEl) descEl.setAttribute("content", enMeta.description);
      return;
    }
    if (isHome()) {
      doc.title = pack?.meta?.title || enMeta.title;
      if (descEl)
        descEl.setAttribute(
          "content",
          pack?.meta?.description || enMeta.description,
        );
    } else if (is404()) {
      doc.title = pack?.meta?.title404 || enMeta.title;
      if (descEl)
        descEl.setAttribute(
          "content",
          pack?.meta?.description404 || enMeta.description,
        );
    } else {
      doc.title = enMeta.title;
      if (descEl) descEl.setAttribute("content", enMeta.description);
    }
  };

  const applyDom = (loc) => {
    const meta = BY_ID.get(loc) || LOCALES[0];
    const pack = loc === "en" ? null : packs.get(loc) || null;
    if (loc !== "en") captureEnglish();

    root.lang = meta.bcp47;
    root.dir = meta.dir;
    root.dataset.siteLang = loc;

    applyMeta(loc, pack);

    for (const el of all("[data-i18n]")) {
      const key = el.dataset.i18n;
      const orig = enText.get(el);
      if (loc === "en") {
        if (orig !== undefined) el.textContent = orig;
      } else {
        const val =
          (pack?.text && typeof pack.text[key] === "string"
            ? pack.text[key]
            : undefined) ??
          (pack?.ui && typeof pack.ui[key] === "string"
            ? pack.ui[key]
            : undefined);
        if (val !== undefined) el.textContent = val;
        else if (orig !== undefined) el.textContent = orig;
      }
    }

    for (const el of all("[data-i18n-attr]")) {
      const origMap = enAttr.get(el);
      for (const [attrName, key] of parseAttrSpec(el.dataset.i18nAttr)) {
        const orig = origMap?.get(attrName);
        if (loc === "en") {
          if (orig === null) el.removeAttribute(attrName);
          else if (orig !== undefined) el.setAttribute(attrName, orig);
        } else {
          const val =
            (pack?.attr && typeof pack.attr[key] === "string"
              ? pack.attr[key]
              : undefined) ??
            (pack?.text && typeof pack.text[key] === "string"
              ? pack.text[key]
              : undefined) ??
            (pack?.ui && typeof pack.ui[key] === "string"
              ? pack.ui[key]
              : undefined);
          if (val !== undefined) el.setAttribute(attrName, val);
          else if (orig === null) el.removeAttribute(attrName);
          else if (orig !== undefined) el.setAttribute(attrName, orig);
        }
      }
    }

    for (const note of all("[data-lang-note]")) {
      note.hidden = loc === "en";
      const link = qs("a[href]", note);
      if (link) {
        link.setAttribute("href", loc === "en" ? "./" : `./?lang=${loc}`);
      }
    }

    domLocale = loc;
    syncLangUI();
    win.dispatchEvent(
      new CustomEvent("manent:locale-change", {
        detail: { locale: loc, dir: meta.dir, bcp47: meta.bcp47 },
      }),
    );
  };

  let langWrap = null;
  let langTrigger = null;
  let langPop = null;

  const closePopover = () => {
    if (!langPop || !langTrigger || langPop.hidden) return;
    langPop.hidden = true;
    langTrigger.setAttribute("aria-expanded", "false");
  };

  const syncLangUI = () => {
    const meta = BY_ID.get(activeLocale) || LOCALES[0];
    const triggerLabel = `${t("nav.langAria", "Choose language").replace(/\s*(?:—|-|\()\s*[A-Z]{2}\)?$/, "")} — ${meta.code}`;
    for (const trigger of all("[data-lang-trigger]")) {
      trigger.setAttribute("aria-label", triggerLabel);
    }
    for (const badge of all("[data-lang-code]")) {
      badge.textContent = meta.code;
    }
    for (const opt of all("[data-lang-opt]")) {
      const active = opt.dataset.langOpt === activeLocale;
      opt.setAttribute("aria-checked", String(active));
      opt.tabIndex = active ? 0 : -1;
    }
  };

  const setLocale = async (
    rawLoc,
    { persist = true, updateUrl = true } = {},
  ) => {
    const loc = normalizeLocale(rawLoc);
    if (!loc) return activeLocale;
    if (persist) writeStore(loc);
    if (updateUrl) writeUrlLocale(loc);
    if (loc === activeLocale && domLocale === loc) return loc;
    const epoch = ++reqEpoch;
    const meta = BY_ID.get(loc);

    if (loc === "en") {
      activeLocale = "en";
      applyDom("en");
      return "en";
    }

    // Set root direction early so RTL styling and fonts begin immediately.
    root.lang = meta.bcp47;
    root.dir = meta.dir;
    root.dataset.siteLang = loc;

    try {
      await loadPack(loc);
    } catch {
      if (epoch === reqEpoch) {
        const cur = BY_ID.get(activeLocale) || LOCALES[0];
        root.lang = cur.bcp47;
        root.dir = cur.dir;
        root.dataset.siteLang = cur.id;
        syncLangUI();
      }
      return activeLocale;
    }

    if (epoch !== reqEpoch) return activeLocale;
    activeLocale = loc;
    applyDom(loc);
    return loc;
  };

  const register = (rawLoc, pack) => {
    const loc = normalizeLocale(rawLoc);
    if (!loc || !pack || typeof pack !== "object") return;
    packs.set(loc, pack);
    pendingLoads.delete(loc);
    const resolve = resolvers.get(loc);
    if (resolve) {
      resolvers.delete(loc);
      resolve(pack);
    }
  };

  const bindRadioGroup = (container, { onChoose } = {}) => {
    if (!container) return;
    container.addEventListener("click", (e) => {
      const btn = e.target.closest?.("[data-lang-opt]");
      if (!btn) return;
      const loc = btn.dataset.langOpt;
      onChoose?.(loc, btn);
    });
    container.addEventListener("keydown", (e) => {
      const opts = all("[data-lang-opt]", container);
      const idx = opts.indexOf(e.target);
      if (idx < 0 || !opts.length) return;
      const rtl = root.dir === "rtl";
      const forward = (idx + 1) % opts.length;
      const backward = (idx - 1 + opts.length) % opts.length;
      let next;
      if (e.key === "ArrowDown") next = forward;
      else if (e.key === "ArrowUp") next = backward;
      else if (e.key === "ArrowRight") next = rtl ? backward : forward;
      else if (e.key === "ArrowLeft") next = rtl ? forward : backward;
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = opts.length - 1;
      if (next === undefined) return;
      e.preventDefault();
      opts[next].focus();
      onChoose?.(opts[next].dataset.langOpt, opts[next], { keepOpen: true });
    });
  };

  const wireUI = () => {
    langWrap = qs("[data-lang-picker]");
    if (langWrap) {
      langWrap.hidden = false;
      langTrigger = qs("[data-lang-trigger]", langWrap);
      langPop = qs("[data-lang-pop]", langWrap);
      if (langTrigger && langPop) {
        langTrigger.addEventListener("click", () => {
          const opening = langPop.hidden;
          if (opening) win.ManentNav?.closeOverlays?.("lang");
          langPop.hidden = !opening;
          langTrigger.setAttribute("aria-expanded", String(opening));
          if (opening) {
            syncLangUI();
            const current =
              qs(`[data-lang-opt="${activeLocale}"]`, langPop) ||
              qs("[data-lang-opt]", langPop);
            current?.focus();
          }
        });
        bindRadioGroup(langPop, {
          onChoose: (loc, _btn, opts = {}) => {
            void setLocale(loc);
            if (!opts.keepOpen) {
              closePopover();
              langTrigger.focus();
            }
          },
        });
        doc.addEventListener("click", (e) => {
          if (!langPop.hidden && !langWrap.contains(e.target)) closePopover();
        });
        doc.addEventListener("keydown", (e) => {
          if (e.key === "Escape" && !langPop.hidden) {
            closePopover();
            langTrigger.focus();
          }
        });
      }
    }

    for (const strip of all("[data-lang-strip]")) {
      bindRadioGroup(strip, {
        onChoose: (loc) => {
          void setLocale(loc);
        },
      });
    }

    syncLangUI();
  };

  win.ManentI18n = {
    getLocale: () => activeLocale,
    getDir: (loc) =>
      (BY_ID.get(normalizeLocale(loc) || activeLocale) || LOCALES[0]).dir,
    getLocales: () => LOCALES,
    setLocale,
    t,
    register,
    closePopover,
  };

  const init = () => {
    wireUI();
    const fromUrl = readUrlLocale();
    const initial = fromUrl || readStore() || "en";
    if (fromUrl) writeStore(fromUrl);
    if (initial !== "en") {
      void setLocale(initial, { persist: Boolean(fromUrl), updateUrl: false });
    } else {
      root.dataset.siteLang = "en";
    }
  };

  if (doc.readyState === "loading")
    doc.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
