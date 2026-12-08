// Manent compare page: global/per-table Expand all notes coordinator, per-category
// filter feedback, ⌘K compare tools, kinetic reveals, and magnetic CTAs.
// Strict CSP: zero inline style attributes, zero external hosts, full reduced-motion parity.
(() => {
  "use strict";

  const win = window;
  const doc = document;
  const root = doc.documentElement;
  const all = (sel, ctx = doc) => [...ctx.querySelectorAll(sel)];
  const tr = (k, fb, vars) => win.ManentI18n?.t(k, fb, vars) ?? fb;
  const fmtNum = (n) => win.ManentI18n?.formatNumber?.(n) ?? String(n);

  const reducedMedia = matchMedia("(prefers-reduced-motion: reduce)");
  const forcedColors = matchMedia("(forced-colors: active)");
  const hoverFine = matchMedia("(hover: hover) and (pointer: fine)");

  const isStill = () =>
    reducedMedia.matches ||
    forcedColors.matches ||
    root.dataset.motion === "reduce" ||
    root.dataset.motion === "paused";
  const isDialogOpen = () =>
    win.ManentNav?.isDialogOpen?.() ||
    Boolean(doc.querySelector("dialog[open]"));

  const vendor = win.ManentVendor || {};
  const anime = vendor.anime || win.ManentAnime || null;

  // ---------- 1. Global & Per-Table Expand/Collapse Notes Coordinator ----------
  const expandAllBtn = doc.querySelector("[data-cmp-expand-all]");
  const allNotes = all(".compare-table details.m-note");
  const namedSections = all("section.named");
  const pinnedNotes = new Set();

  const syncExpandButtons = () => {
    for (const section of namedSections) {
      const btn = section.querySelector(".cmp-notes-toggle");
      if (!btn) continue;
      const notes = all("details.m-note", section);
      const allOpen =
        notes.length > 0 && notes.every((d) => pinnedNotes.has(d));
      btn.setAttribute("aria-pressed", String(allOpen));
      btn.textContent = allOpen
        ? tr("cmpjs.collapseTableNotes", "Collapse notes in this table")
        : tr("cmpjs.expandTableNotes", "Expand all notes in this table");
    }
    if (expandAllBtn) {
      const allOpen =
        allNotes.length > 0 && allNotes.every((d) => pinnedNotes.has(d));
      expandAllBtn.setAttribute("aria-pressed", String(allOpen));
      expandAllBtn.textContent = allOpen
        ? tr("cmpjs.collapseNotes", "Collapse notes")
        : tr("cmpjs.expandAllNotes", "Expand all notes");
    }
  };

  const setNotesState = (notes, open) => {
    for (const d of notes) {
      if (open) pinnedNotes.add(d);
      else pinnedNotes.delete(d);
      d.open = open;
    }
    syncExpandButtons();
  };

  if (expandAllBtn && allNotes.length > 0) {
    expandAllBtn.hidden = false;
    expandAllBtn.addEventListener("click", () => {
      const nextOpen = expandAllBtn.getAttribute("aria-pressed") !== "true";
      setNotesState(allNotes, nextOpen);
    });
  }

  // Intercept per-table .cmp-notes-toggle buttons injected by playgrounds.js
  for (const section of namedSections) {
    const btn = section.querySelector(".cmp-notes-toggle");
    if (!btn) continue;
    btn.addEventListener("click", () => {
      const isOpen = btn.getAttribute("aria-pressed") === "true";
      const notes = all("details.m-note", section);
      for (const d of notes) {
        if (isOpen) pinnedNotes.add(d);
        else pinnedNotes.delete(d);
        d.open = isOpen;
      }
      syncExpandButtons();
    });
  }

  // Keep bulk-expanded notes open against motion.js's single-note capture listener
  win.addEventListener(
    "toggle",
    (event) => {
      if (pinnedNotes.size === 0) return;
      const target = event.target;
      if (target instanceof HTMLElement && target.matches("details.m-note")) {
        event.stopPropagation();
      }
    },
    true,
  );

  // Sync manual clicks on individual note summaries when bulk-expanded
  doc.addEventListener(
    "click",
    (event) => {
      const summary = event.target.closest?.("details.m-note > summary");
      if (!summary || pinnedNotes.size === 0) return;
      const note = summary.parentElement;
      if (note) {
        if (note.open) pinnedNotes.delete(note);
        else pinnedNotes.add(note);
        requestAnimationFrame(syncExpandButtons);
      }
    },
    true,
  );

  // Restore pinned bulk-expanded notes synchronously after motion.js's document click handler
  doc.addEventListener("click", () => {
    if (pinnedNotes.size === 0) return;
    for (const d of pinnedNotes) {
      if (!d.open) d.open = true;
    }
  });

  // Escape collapses all notes and resets expand buttons cleanly
  doc.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (pinnedNotes.size > 0) {
      setNotesState(allNotes, false);
    }
  });

  // ---------- 4. Per-Category Filter Counts, Empty States & Keyboard Shortcut ----------
  const searchInput = doc.querySelector("[data-cmp-search]");
  const diffBtn = doc.querySelector("[data-cmp-diff]");
  const globalEmptyEl = doc.querySelector("[data-cmp-global-empty]");
  const resetBtn = doc.querySelector("[data-cmp-reset]");
  const jumpLinks = new Map(
    all('.cmp-jump-list a[href^="#"]').map((a) => [
      a.getAttribute("href").slice(1),
      a,
    ]),
  );

  const syncCategoryFilterState = () => {
    const isFiltering =
      Boolean(searchInput?.value.trim()) ||
      diffBtn?.getAttribute("aria-pressed") === "true";
    let totalVisible = 0;

    for (const section of namedSections) {
      const rows = all(".compare-table tbody tr", section);
      const visible = rows.filter((tr) => !tr.hidden).length;
      totalVisible += visible;

      const countBadge = section.querySelector("[data-cat-count]");
      if (countBadge) {
        countBadge.textContent = isFiltering
          ? tr("cmpjs.catMatching", "{visible} / {total} matching", {
              visible: fmtNum(visible),
              total: fmtNum(rows.length),
            })
          : tr("cmpjs.catFeatures", "{total} features", {
              total: fmtNum(rows.length),
            });
      }

      const emptyMsg = section.querySelector("[data-cat-empty]");
      const tableWrap = section.querySelector(".cmp-table-scroll");
      if (emptyMsg) emptyMsg.hidden = visible > 0;
      if (tableWrap) tableWrap.hidden = visible === 0;

      const jumpLink = jumpLinks.get(section.id);
      if (jumpLink) {
        if (visible === 0) jumpLink.dataset.empty = "true";
        else delete jumpLink.dataset.empty;
      }
    }

    if (globalEmptyEl) {
      globalEmptyEl.hidden = totalVisible > 0;
    }
    win.ManentNav?.measureSticky?.();
  };

  if (searchInput) {
    searchInput.addEventListener("input", syncCategoryFilterState);
    searchInput.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && searchInput.value) {
        event.preventDefault();
        searchInput.value = "";
        searchInput.dispatchEvent(new Event("input", { bubbles: true }));
      }
    });
  }

  if (diffBtn) {
    diffBtn.addEventListener("click", syncCategoryFilterState);
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      if (searchInput) {
        searchInput.value = "";
        searchInput.dispatchEvent(new Event("input", { bubbles: true }));
      }
      if (diffBtn && diffBtn.getAttribute("aria-pressed") === "true") {
        diffBtn.click();
      }
      searchInput?.focus();
    });
  }

  // Pressing "/" outside form controls jumps cleanly to the feature filter
  doc.addEventListener("keydown", (event) => {
    if (
      event.key !== "/" ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      isDialogOpen()
    ) {
      return;
    }
    const active = doc.activeElement;
    if (
      active &&
      (active.tagName === "INPUT" ||
        active.tagName === "TEXTAREA" ||
        active.isContentEditable)
    ) {
      return;
    }
    if (searchInput) {
      event.preventDefault();
      searchInput.focus();
      searchInput.select();
    }
  });

  syncCategoryFilterState();
  win.addEventListener("manent:locale-change", () => {
    syncExpandButtons();
    syncCategoryFilterState();
  });

  // Register compare-specific tools in the shared ⌘K Command Palette
  win.ManentNav?.registerPaletteProvider({
    getTools: ({ close, render }) => {
      const tools = [];
      const group = tr("cmpjs.palGroup", "Page tools");
      if (searchInput) {
        tools.push({
          group,
          scope: "tools",
          label: tr("cmpjs.palFilter", "Filter feature rows"),
          hint: "/",
          run: () => {
            close();
            searchInput.focus();
            searchInput.select();
          },
        });
      }
      if (diffBtn) {
        const active = diffBtn.getAttribute("aria-pressed") === "true";
        tools.push({
          group,
          scope: "tools",
          label: tr("cmpjs.palDiffOnly", "Differences only"),
          toggle: active,
          run: () => {
            diffBtn.click();
            render();
          },
        });
      }
      if (expandAllBtn && allNotes.length > 0) {
        const expanded = expandAllBtn.getAttribute("aria-pressed") === "true";
        tools.push({
          group,
          scope: "tools",
          label: expanded
            ? tr("cmpjs.collapseAllNotes", "Collapse all notes")
            : tr("cmpjs.expandAllNotes", "Expand all notes"),
          hint: tr("cmpjs.palNotesHint", "{count} notes", {
            count: fmtNum(allNotes.length),
          }),
          run: () => {
            expandAllBtn.click();
            render();
          },
        });
      }
      return tools;
    },
  });

  // ---------- 3. Subtle Kinetic Masked Headlines & Magnetic CTAs ----------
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

  if (anime && !isStill() && "IntersectionObserver" in win) {
    const vh = win.innerHeight || 900;
    const armed = [];
    for (const h of kineticHeads) {
      if (
        h.id === "compare-hero-title" ||
        h.getBoundingClientRect().top < vh * 0.94
      ) {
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
  } else {
    for (const h of kineticHeads) finishHead(h);
  }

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
  }

  // ---------- 4. Motion Reactivity Lifecycle ----------
  new MutationObserver(flushHeadsIfStill).observe(root, {
    attributes: true,
    attributeFilter: ["data-motion"],
  });
  reducedMedia.addEventListener?.("change", flushHeadsIfStill);
  forcedColors.addEventListener?.("change", flushHeadsIfStill);
})();
