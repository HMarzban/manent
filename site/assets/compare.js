// Manent compare page: Lenis inertia scroll, dynamic sticky-header offset,
// smooth hash jumps, global/per-table Expand all notes coordinator, per-category
// filter feedback, masthead chapter readout, kinetic reveals, and magnetic CTAs.
// Strict CSP: zero setAttribute("style"), zero external hosts, full reduced-motion parity.
(() => {
  "use strict";

  const win = window;
  const doc = document;
  const root = doc.documentElement;
  const all = (sel, ctx = doc) => [...ctx.querySelectorAll(sel)];

  const reducedMedia = matchMedia("(prefers-reduced-motion: reduce)");
  const forcedColors = matchMedia("(forced-colors: active)");
  const hoverFine = matchMedia("(hover: hover) and (pointer: fine)");
  const stickyRailMedia = matchMedia("(min-width: 48rem)");

  const isStill = () =>
    reducedMedia.matches ||
    forcedColors.matches ||
    root.dataset.motion === "reduce" ||
    root.dataset.motion === "paused";

  const vendor = win.ManentVendor || {};
  const anime = vendor.anime || win.ManentAnime || null;
  const LenisCtor = vendor.Lenis || null;

  // ---------- 1. Dynamic Sticky Masthead + Command Rail Offset ----------
  const mastheadEl = doc.querySelector(".masthead");
  const railShellEl = doc.querySelector(".cmp-rail-shell");
  let stickyOffsetPx = 148;

  const measureStickyOffset = () => {
    const mastH = mastheadEl ? mastheadEl.getBoundingClientRect().height : 60;
    const railH =
      railShellEl && stickyRailMedia.matches
        ? railShellEl.getBoundingClientRect().height
        : 0;
    stickyOffsetPx = Math.max(0, Math.floor(mastH + railH) - 1);
    root.style.setProperty("--cmp-sticky-top", `${stickyOffsetPx}px`);
  };

  measureStickyOffset();
  if ("ResizeObserver" in win) {
    const ro = new ResizeObserver(measureStickyOffset);
    if (mastheadEl) ro.observe(mastheadEl);
    if (railShellEl) ro.observe(railShellEl);
  }
  win.addEventListener("resize", measureStickyOffset, { passive: true });
  stickyRailMedia.addEventListener?.("change", measureStickyOffset);

  // ---------- 2. Lenis Smooth Inertia Scroll + Dialog & Motion Lifecycle ----------
  let lenis = null;
  let rafId = 0;

  const isDialogOpen = () => Boolean(doc.querySelector("dialog[open]"));

  const startLoop = () => {
    if (rafId || !lenis || doc.hidden || isStill()) return;
    const tick = (now) => {
      if (!lenis || doc.hidden || isStill()) {
        rafId = 0;
        return;
      }
      lenis.raf(now);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  };

  const stopLoop = () => {
    if (!rafId) return;
    cancelAnimationFrame(rafId);
    rafId = 0;
  };

  const syncLenis = () => {
    if (!LenisCtor) return;
    if (isStill()) {
      stopLoop();
      if (lenis) {
        lenis.destroy();
        lenis = null;
      }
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
    }
    if (isDialogOpen()) lenis.stop();
    else lenis.start();
    startLoop();
  };

  for (const dlg of all("dialog")) {
    dlg.addEventListener("close", () => {
      if (lenis && !isStill()) lenis.start();
    });
    new MutationObserver(() => {
      if (!lenis) return;
      if (dlg.open) lenis.stop();
      else if (!isDialogOpen() && !isStill()) lenis.start();
    }).observe(dlg, { attributes: true, attributeFilter: ["open"] });
  }

  // Smooth in-page hash jumps with masthead + command rail clearance
  const scrollToTarget = (target, instant) => {
    if (!target) return;
    const clearance = -(stickyOffsetPx + 18);
    if (lenis && !isStill() && !instant) {
      lenis.scrollTo(target, { offset: clearance });
      return;
    }
    const y = Math.max(
      0,
      target.getBoundingClientRect().top + win.scrollY + clearance,
    );
    win.scrollTo({
      top: y,
      behavior: instant || isStill() ? "auto" : "smooth",
    });
  };

  doc.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || link.hasAttribute("data-watch")) return;
    const hash = link.getAttribute("href");
    if (!hash || hash === "#") return;
    const target = doc.getElementById(hash.slice(1));
    if (!target) return;
    event.preventDefault();
    if (hash === "#top") {
      if (lenis && !isStill()) lenis.scrollTo(0);
      else win.scrollTo({ top: 0, behavior: isStill() ? "auto" : "smooth" });
    } else {
      scrollToTarget(target, false);
    }
    try {
      history.replaceState(null, "", hash);
    } catch {
      // ignore restricted history environments
    }
  });

  if (location.hash && location.hash.length > 1) {
    const initialTarget = doc.getElementById(location.hash.slice(1));
    if (initialTarget) {
      win.addEventListener(
        "load",
        () => {
          measureStickyOffset();
          setTimeout(() => scrollToTarget(initialTarget, true), 40);
        },
        { once: true },
      );
    }
  }

  // ---------- 3. Global & Per-Table Expand/Collapse Notes Coordinator ----------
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
        ? "Collapse notes in this table"
        : "Expand all notes in this table";
    }
    if (expandAllBtn) {
      const allOpen =
        allNotes.length > 0 && allNotes.every((d) => pinnedNotes.has(d));
      expandAllBtn.setAttribute("aria-pressed", String(allOpen));
      expandAllBtn.textContent = allOpen
        ? "Collapse notes"
        : "Expand all notes";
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
          ? `${visible} / ${rows.length} matching`
          : `${rows.length} features`;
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
    measureStickyOffset();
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

  // ---------- 5. Masthead Dynamic Chapter Readout ----------
  const sceneReadout = doc.querySelector("[data-cmp-scene-readout]");
  const sceneSections = all("[data-cmp-scene]");
  const footerEl = doc.querySelector("footer[data-footer-sketch]");

  if (sceneReadout && sceneSections.length && "IntersectionObserver" in win) {
    const visible = new Set();
    let inFooter = false;
    let lastActive = sceneSections[0];

    const paintScene = (el) => {
      if (!el) return;
      lastActive = el;
      sceneReadout.textContent = el.dataset.cmpScene;
    };

    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target);
          else visible.delete(entry.target);
        }
        if (inFooter) return;
        const active = sceneSections.find((s) => visible.has(s));
        if (active) paintScene(active);
        else if (win.scrollY < 160) paintScene(sceneSections[0]);
        else paintScene(lastActive);
      },
      { rootMargin: "-25% 0px -55% 0px" },
    );

    for (const s of sceneSections) obs.observe(s);

    if (footerEl) {
      new IntersectionObserver(
        (entries) => {
          inFooter = entries.some((e) => e.isIntersecting);
          if (inFooter) {
            sceneReadout.textContent =
              footerEl.dataset.lpFooterScene || "ORBITAL TRENCH";
          } else {
            const active = sceneSections.find((s) => visible.has(s));
            paintScene(active || lastActive);
          }
        },
        { threshold: 0.15 },
      ).observe(footerEl);
    }
  }

  // ---------- 6. Subtle Kinetic Masked Headlines & Magnetic CTAs ----------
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

  // ---------- 7. Motion & Theme Reactivity Lifecycle ----------
  new MutationObserver(() => {
    flushHeadsIfStill();
    syncLenis();
  }).observe(root, {
    attributes: true,
    attributeFilter: ["data-motion"],
  });
  new MutationObserver(measureStickyOffset).observe(root, {
    attributes: true,
    attributeFilter: ["data-site-theme", "data-ds-theme"],
  });
  reducedMedia.addEventListener?.("change", () => {
    flushHeadsIfStill();
    syncLenis();
  });
  forcedColors.addEventListener?.("change", () => {
    flushHeadsIfStill();
    syncLenis();
  });
  doc.addEventListener("visibilitychange", () => {
    if (doc.hidden) stopLoop();
    else syncLenis();
  });

  syncLenis();
})();
