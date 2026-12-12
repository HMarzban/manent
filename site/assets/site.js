// Without this script the page still reads in full; it points Download at the visitor's system, opens the
// recording in a dialog, lets a phone send the page on, marks the part of a long page in view and switches the
// audience tabs. Each part acts only on the pages that have its elements.
(() => {
  // ---------- Download: the file for the visitor's system ----------
  // Direct downloads point to the unversioned stable aliases published on /releases/latest/download/.
  // Architectures without a direct installer (such as Intel Macs) fall back to /releases/latest.
  const RELEASES = "https://github.com/HMarzban/manent/releases";
  const DIRECT_DOWNLOADS = true;
  const SYSTEMS = [
    {
      key: "mac",
      name: "Mac",
      files: { arm: "Manent-macos-arm64.dmg", x86: null },
      defaultFile: "Manent-macos-arm64.dmg",
      pattern: /mac/i,
    },
    {
      key: "windows",
      name: "Windows",
      files: { x86: "Manent-windows-x64-setup.zip" },
      defaultFile: "Manent-windows-x64-setup.zip",
      pattern: /win/i,
    },
    {
      key: "linux",
      name: "Linux",
      files: { x86: "Manent-linux-x64.tar.gz" },
      defaultFile: "Manent-linux-x64.tar.gz",
      pattern: /linux|x11|cros/i,
    },
  ];
  const fileFor = (system, arch) => {
    if (!DIRECT_DOWNLOADS || !system) return RELEASES;
    const file = arch
      ? Object.hasOwn(system.files, arch) && system.files[arch]
      : system.defaultFile;
    return file ? `${RELEASES}/latest/download/${file}` : `${RELEASES}/latest`;
  };

  const platform =
    navigator.userAgentData?.platform || navigator.platform || "";
  // an iPad asks for the desktop site and calls itself a Mac, but it has a touch screen
  const handheld =
    navigator.userAgentData?.mobile ||
    /iphone|ipad|ipod|android/i.test(navigator.userAgent) ||
    (/mac/i.test(platform) && navigator.maxTouchPoints > 1);
  const found = handheld
    ? undefined
    : SYSTEMS.find(({ pattern }) => pattern.test(platform));
  const all = (selector) => document.querySelectorAll(selector);
  const tr = (key, fallback, vars) =>
    window.ManentI18n?.t(key, fallback, vars) ?? fallback;
  // the landing page's Download section, as the bar's Download names it from this page
  const downloads =
    document.querySelector(".masthead [data-get]")?.getAttribute("href") ||
    "#download";

  let lastArch = undefined;
  const applyDownloads = (arch) => {
    lastArch = arch;
    for (const button of all("[data-get]")) {
      const label = button.querySelector("[data-get-label]");
      const system = button.querySelector("[data-system]");
      if (handheld) {
        if (button.hasAttribute("data-installer")) {
          button.hidden = true;
          continue;
        }
        button.href = downloads;
        if (label && label.dataset.handheld)
          label.textContent = label.dataset.i18nAttr?.includes("data-handheld:")
            ? label.dataset.handheld
            : tr("ui.dl.getHandheld", label.dataset.handheld);
        if (system && system.dataset.handheld)
          system.textContent = system.dataset.i18nAttr?.includes(
            "data-handheld:",
          )
            ? system.dataset.handheld
            : tr("ui.dl.phoneNote", system.dataset.handheld);
      } else if (found) {
        // Only the download section shows the installer and version notices.
        button.href = button.hasAttribute("data-installer")
          ? fileFor(found, arch)
          : downloads;
        if (system)
          system.textContent = tr("ui.dl.forSystem", "for {name}", {
            name: found.name,
          });
      } else {
        button.href = button.hasAttribute("data-installer")
          ? `${RELEASES}/latest`
          : downloads;
      }
    }

    for (const link of all("[data-download]")) {
      const system = SYSTEMS.find(({ key }) => key === link.dataset.download);
      link.href = fileFor(system, system === found ? arch : undefined);
    }
  };

  applyDownloads(undefined);
  if (found && navigator.userAgentData?.getHighEntropyValues) {
    navigator.userAgentData
      .getHighEntropyValues(["architecture"])
      .then(({ architecture }) => {
        if (architecture) applyDownloads(architecture.toLowerCase());
      })
      .catch(() => {});
  }

  for (const line of all("[data-get-phone]")) line.hidden = !handheld;
  for (const list of all("[data-downloads]")) list.hidden = handheld;

  // a phone cannot install Manent: it sends the page on, by the share sheet or by copying its address
  for (const button of all("[data-share]")) {
    const said = button.parentElement.querySelector("[data-share-said]");
    const url = location.href.split("#")[0];
    button.addEventListener("click", async () => {
      if (navigator.share) {
        try {
          await navigator.share({ title: document.title, url });
        } catch {
          // the visitor closed the share sheet
        }
        return;
      }
      try {
        await navigator.clipboard.writeText(url);
        said.dataset.shareState = "copied";
        said.textContent = tr("ui.share.copied", "Link copied");
      } catch {
        // no clipboard access: the address is shown to copy by hand
        delete said.dataset.shareState;
        said.textContent = url;
      }
    });
  }

  // a shortcut is written as the visitor's keyboard shows it
  if (!/mac|iphone|ipad/i.test(platform))
    for (const key of all("[data-shortcut]"))
      key.textContent = key.dataset.shortcut;

  const applyAlso = () => {
    if (!found) return;
    const others = SYSTEMS.filter((system) => system !== found).map(
      ({ name }) => name,
    );
    for (const line of all("[data-also]")) {
      line.textContent = tr("ui.dl.alsoFor", "Also for {others}", {
        others: others.join(tr("ui.dl.and", " and ")),
      });
      line.hidden = false;
    }
  };

  if (found) {
    applyAlso();
    for (const list of all("[data-downloads]")) {
      const mine = list.querySelector(`[data-download="${found.key}"]`);
      mine.classList.remove("button-quiet");
      list.prepend(mine);
      list.dataset.found = "";
    }
    // first-launch help names the visitor's system first
    for (const item of all(`[data-launch="${found.key}"]`))
      item.parentElement.prepend(item);
  }

  // ---------- a strip that scrolls sideways on a phone ----------
  // data-more names the edges with items past them; reach brings an item into the strip's view, only sideways,
  // so the page itself does not move
  const edges = (strip) => {
    const end = strip.scrollWidth - strip.clientWidth;
    const rtl = getComputedStyle(strip).direction === "rtl";
    const pos = rtl ? Math.abs(strip.scrollLeft) : strip.scrollLeft;
    const more = [];
    if (pos > 1) more.push("start");
    if (pos < end - 1) more.push("end");
    if (more.length) strip.dataset.more = more.join(" ");
    else delete strip.dataset.more;
  };
  for (const strip of all("[data-strip]")) {
    strip.addEventListener("scroll", () => edges(strip), { passive: true });
    new ResizeObserver(() => edges(strip)).observe(strip);
  }

  const reach = (item) => {
    const strip = item?.closest?.("[data-strip]");
    if (!strip || strip.scrollWidth <= strip.clientWidth) return;
    const sr = strip.getBoundingClientRect();
    const ir = item.getBoundingClientRect();
    strip.scrollBy({
      left: ir.left + ir.width / 2 - (sr.left + sr.width / 2),
    });
  };

  window.addEventListener("manent:locale-change", () => {
    applyDownloads(lastArch);
    applyAlso();
    for (const said of all('[data-share-said][data-share-state="copied"]'))
      said.textContent = tr("ui.share.copied", "Link copied");
    for (const strip of all("[data-strip]")) edges(strip);
  });

  // ---------- the recording, in a dialog ----------
  // [data-watch] names the dialog; without this script the link opens the recording itself
  const MUTE_KEY = "manent.site.watchMuted";
  const openers = new Map();
  const watchControllers = new WeakMap();
  const setupWatch = (dialog, video) => {
    const liveEl = dialog.querySelector("[data-watch-live]");
    const audioBtn = dialog.querySelector("[data-watch-audio]");
    const audioLabel = dialog.querySelector("[data-watch-audio-label]");
    const controlsEl = dialog.querySelector("[data-watch-controls]");
    const playBtn = dialog.querySelector("[data-watch-play]");
    const timeEl = dialog.querySelector("[data-watch-time]");
    const rangeEl = dialog.querySelector("[data-watch-range]");
    const fsBtn = dialog.querySelector("[data-watch-fs]");
    const chapStrip = dialog.querySelector("[data-watch-chapters]");
    const chapters = [...dialog.querySelectorAll("[data-watch-seek]")].map(
      (btn) => ({
        btn,
        start: Number(btn.dataset.watchSeek) || 0,
      }),
    );

    if (controlsEl) {
      video.controls = false;
      controlsEl.hidden = false;
    }

    let lastCue = liveEl?.textContent?.trim() || "";
    let mutedPref = false;
    try {
      mutedPref = localStorage.getItem(MUTE_KEY) === "1";
    } catch {
      // storage can be blocked
    }
    let syncingTrack = false;
    let expectedMuted = mutedPref;
    let activeChapIdx = 0;
    let pendingSeek = null;

    const fmtTime = (sec) => {
      const s = Math.max(0, Math.floor(sec));
      return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
    };

    const getDur = () =>
      Number.isFinite(video.duration) && video.duration > 0
        ? video.duration
        : 105;

    const saveMuted = (muted) => {
      mutedPref = Boolean(muted);
      try {
        localStorage.setItem(MUTE_KEY, mutedPref ? "1" : "0");
      } catch {
        // storage can be blocked
      }
    };

    const syncAudioUI = () => {
      if (!audioBtn) return;
      const soundOn = !video.muted && video.volume > 0;
      audioBtn.setAttribute("aria-pressed", String(soundOn));
      if (audioLabel)
        audioLabel.textContent = soundOn
          ? tr("ui.watch.soundOn", "Sound on")
          : tr("ui.watch.soundMuted", "Sound muted");
    };

    const syncPlayUI = () => {
      if (!playBtn) return;
      const playing = !video.paused && !video.ended;
      playBtn.dataset.state = playing ? "playing" : "paused";
      playBtn.setAttribute(
        "aria-label",
        playing
          ? tr("ui.watch.pause", "Pause recording")
          : tr("ui.watch.play", "Play recording"),
      );
    };

    const startPlay = () => {
      const p = video.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {
          if (!video.muted) {
            expectedMuted = true;
            video.muted = true;
            syncAudioUI();
            video.play().catch(() => {});
          }
        });
      }
    };

    const togglePlay = () => {
      if (video.paused || video.ended) {
        if (video.ended) video.currentTime = 0;
        startPlay();
      } else {
        video.pause();
      }
    };

    const toggleMute = () => {
      const nextMuted = !video.muted && video.volume > 0;
      expectedMuted = nextMuted;
      video.muted = nextMuted;
      if (!nextMuted && video.volume === 0) video.volume = 0.55;
      saveMuted(nextMuted);
      syncAudioUI();
    };

    const toggleFullscreen = () => {
      if (
        document.fullscreenElement === video ||
        document.webkitFullscreenElement === video
      ) {
        (document.exitFullscreen || document.webkitExitFullscreen)
          ?.call(document)
          ?.catch?.(() => {});
      } else if (video.requestFullscreen) {
        video.requestFullscreen().catch(() => {});
      } else if (video.webkitEnterFullscreen) {
        video.webkitEnterFullscreen();
      }
    };

    const seekTo = (time, playAfter = false) => {
      const target = Math.max(0, Math.min(getDur(), time));
      syncTransport(target);
      if (video.readyState === 0) {
        pendingSeek = target;
        video.load();
        if (playAfter) startPlay();
        return;
      }
      video.currentTime = target;
      if (playAfter) startPlay();
    };

    const getTrack = () => {
      const tracks = video.textTracks ? [...video.textTracks] : [];
      return (
        tracks.find((t) => t.kind === "captions" || t.kind === "subtitles") ||
        tracks[0] ||
        null
      );
    };

    const hideTrack = () => {
      const track = getTrack();
      if (!track || track.mode === "hidden") return;
      syncingTrack = true;
      track.mode = "hidden";
      syncingTrack = false;
    };

    const syncLiveCue = () => {
      if (!liveEl) return;
      const track = getTrack();
      const cues = track?.activeCues ? [...track.activeCues] : [];
      const text = cues
        .map((c) => (c.text || "").replace(/\s*\n\s*/g, " ").trim())
        .filter(Boolean)
        .join(" ");
      if (text && text !== lastCue) {
        lastCue = text;
        liveEl.textContent = text;
      }
    };

    const syncChapters = (time, forceEnd = false) => {
      if (!chapters.length) return;
      const dur = getDur();
      let idx = 0;
      for (let i = 0; i < chapters.length; i++) {
        if (time >= chapters[i].start - 0.05) idx = i;
      }
      if (forceEnd) idx = chapters.length - 1;
      const cur = chapters[idx];
      const nextStart = chapters[idx + 1]?.start ?? dur;
      const progress = forceEnd
        ? 1
        : Math.max(
            0,
            Math.min(
              1,
              (time - cur.start) / Math.max(0.1, nextStart - cur.start),
            ),
          );
      chapters.forEach((ch, i) => {
        if (i === idx) {
          ch.btn.setAttribute("aria-current", "step");
          ch.btn.style.setProperty("--chap-p", progress.toFixed(3));
        } else {
          ch.btn.removeAttribute("aria-current");
          ch.btn.style.setProperty("--chap-p", "0");
        }
      });
      if (idx !== activeChapIdx) {
        activeChapIdx = idx;
        reach(cur.btn);
      }
    };

    const syncTransport = (time, forceEnd = false) => {
      const dur = getDur();
      const cur = forceEnd ? dur : Math.max(0, Math.min(dur, time));
      const pct = dur > 0 ? Math.max(0, Math.min(100, (cur / dur) * 100)) : 0;
      if (timeEl) timeEl.textContent = `${fmtTime(cur)} / ${fmtTime(dur)}`;
      if (rangeEl) {
        rangeEl.max = String(dur);
        rangeEl.value = cur.toFixed(1);
        rangeEl.style.setProperty("--range-p", `${pct.toFixed(2)}%`);
        rangeEl.setAttribute(
          "aria-valuetext",
          tr("ui.watch.timeOf", "{cur} of {dur}", {
            cur: fmtTime(cur),
            dur: fmtTime(dur),
          }),
        );
      }
      syncChapters(cur, forceEnd);
    };

    const boundTracks = new WeakSet();
    const bindTrack = () => {
      const track = getTrack();
      if (!track || boundTracks.has(track)) return;
      boundTracks.add(track);
      track.addEventListener("cuechange", syncLiveCue);
    };

    if (video.textTracks) {
      video.textTracks.addEventListener("addtrack", () => {
        bindTrack();
        hideTrack();
      });
      video.textTracks.addEventListener("change", () => {
        if (syncingTrack) return;
        const track = getTrack();
        if (!track) return;
        bindTrack();
        if (track.mode === "showing") hideTrack();
      });
    }

    const onFsChange = () => {
      const fs = Boolean(
        document.fullscreenElement === video ||
        document.webkitFullscreenElement === video ||
        video.webkitDisplayingFullscreen,
      );
      if (controlsEl) video.controls = fs;
      if (fsBtn)
        fsBtn.setAttribute(
          "aria-label",
          fs
            ? tr("ui.watch.exitFs", "Exit full screen")
            : tr("ui.watch.enterFs", "Enter full screen"),
        );
      hideTrack();
    };
    document.addEventListener("fullscreenchange", onFsChange);
    document.addEventListener("webkitfullscreenchange", onFsChange);
    video.addEventListener("webkitbeginfullscreen", onFsChange);
    video.addEventListener("webkitendfullscreen", onFsChange);

    video.addEventListener("click", togglePlay);
    if (playBtn) playBtn.addEventListener("click", togglePlay);
    if (audioBtn) audioBtn.addEventListener("click", toggleMute);
    if (fsBtn) fsBtn.addEventListener("click", toggleFullscreen);
    if (rangeEl) {
      rangeEl.addEventListener("input", () => {
        seekTo(Number(rangeEl.value) || 0, false);
      });
    }

    dialog.addEventListener("keydown", (event) => {
      if (!dialog.open || event.metaKey || event.ctrlKey || event.altKey)
        return;
      if (event.target?.closest?.("input, textarea, select")) return;
      const onControl = Boolean(event.target?.closest?.("button, a, summary"));
      const key = event.key.toLowerCase();
      if (key === "k" || (event.key === " " && !onControl)) {
        event.preventDefault();
        togglePlay();
      } else if (key === "m") {
        event.preventDefault();
        toggleMute();
      } else if (key === "f") {
        event.preventDefault();
        toggleFullscreen();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        seekTo((video.currentTime || 0) - 5, false);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        seekTo((video.currentTime || 0) + 5, false);
      }
    });

    video.addEventListener("volumechange", () => {
      const actualMuted = video.muted || video.volume === 0;
      if (actualMuted !== expectedMuted) {
        expectedMuted = actualMuted;
        saveMuted(actualMuted);
      }
      syncAudioUI();
    });
    video.addEventListener("play", syncPlayUI);
    video.addEventListener("pause", syncPlayUI);

    for (const ch of chapters) {
      ch.btn.addEventListener("click", () => seekTo(ch.start, true));
    }

    video.addEventListener("loadedmetadata", () => {
      bindTrack();
      hideTrack();
      if (pendingSeek !== null) {
        video.currentTime = pendingSeek;
        pendingSeek = null;
      }
      syncTransport(video.currentTime || 0);
      syncLiveCue();
    });
    video.addEventListener("timeupdate", () =>
      syncTransport(video.currentTime || 0),
    );
    video.addEventListener("seeked", () => {
      syncTransport(video.currentTime || 0);
      syncLiveCue();
    });
    video.addEventListener("ended", () => {
      syncPlayUI();
      syncTransport(getDur(), true);
    });
    window.addEventListener("manent:locale-change", () => {
      syncAudioUI();
      syncPlayUI();
      onFsChange();
      syncTransport(video.currentTime || 0);
    });

    return {
      onOpen() {
        expectedMuted = mutedPref;
        video.volume = 0.55;
        video.muted = mutedPref;
        syncAudioUI();
        bindTrack();
        hideTrack();
        syncLiveCue();
        syncTransport(video.currentTime || 0);
        syncPlayUI();
        if (chapStrip) edges(chapStrip);
        if (playBtn && !controlsEl?.hidden) playBtn.focus();
        startPlay();
      },
    };
  };

  for (const opener of all("[data-watch]")) {
    const dialog = document.getElementById(opener.dataset.watch);
    if (!dialog) continue;
    const video = dialog.querySelector("video");
    if (!video) continue;
    let ctrl = watchControllers.get(dialog);
    const openDialog = (returnTo) => {
      window.ManentNav?.closeOverlays?.("watch");
      openers.set(dialog, returnTo);
      if (!dialog.open) dialog.showModal();
      ctrl.onOpen();
    };
    if (!ctrl) {
      ctrl = setupWatch(dialog, video);
      watchControllers.set(dialog, ctrl);
      // a click on the dialog itself, outside its body, is a click on the backdrop
      dialog.addEventListener("click", ({ target }) => {
        if (target === dialog || target.closest("[data-watch-close]"))
          dialog.close();
      });
      dialog.addEventListener("close", () => {
        video.pause();
        if (dialog.dataset.watchNoFocus === "1") {
          delete dialog.dataset.watchNoFocus;
          return;
        }
        openers.get(dialog)?.focus?.();
      });
      if (dialog.id === "watch") {
        window.ManentWatch = {
          open: (returnTo) => openDialog(returnTo || document.activeElement),
        };
      }
    }
    opener.addEventListener("click", (event) => {
      event.preventDefault();
      openDialog(opener);
    });
  }

  // ---------- who it's for: one panel at a time ----------
  const tabs = document.querySelector("[data-tabs]");
  if (!tabs) return;
  const strip = tabs.querySelector('[role="tablist"]');
  const list = [...strip.querySelectorAll('[role="tab"]')];
  const panels = list.map((tab) =>
    document.getElementById(tab.getAttribute("aria-controls")),
  );
  const KEY = "manent.site.write";

  panels.forEach((panel, i) => {
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", list[i].id);
    panel.tabIndex = 0;
  });

  const select = (index, focus) => {
    list.forEach((tab, i) => {
      const on = i === index;
      tab.setAttribute("aria-selected", String(on));
      tab.tabIndex = on ? 0 : -1;
      panels[i].hidden = !on;
    });
    if (focus) list[index].focus({ preventScroll: true });
    reach(list[index]);
  };

  const keep = (index) => {
    try {
      localStorage.setItem(KEY, panels[index].id);
    } catch {
      // remembering the choice is a convenience only
    }
  };

  const fromHash = () =>
    panels.findIndex((panel) => "#" + panel.id === location.hash);
  let remembered = -1;
  try {
    remembered = panels.findIndex(
      (panel) => panel.id === localStorage.getItem(KEY),
    );
  } catch {
    // storage can be blocked; the first tab is then the choice
  }
  const linked = fromHash();
  select(linked >= 0 ? linked : Math.max(remembered, 0), false);
  tabs.classList.add("is-ready");
  // after the browser's own jump to the linked panel, which comes after load, so the tabs end up under the bar
  if (linked >= 0 && !window.ManentNav)
    addEventListener("load", () =>
      setTimeout(() => tabs.scrollIntoView({ behavior: "instant" })),
    );
  addEventListener("hashchange", () => {
    const index = fromHash();
    if (index < 0) return;
    select(index, false);
    if (!window.ManentNav) tabs.scrollIntoView();
  });

  list.forEach((tab, i) => {
    tab.addEventListener("click", () => {
      select(i, false);
      keep(i);
    });
    tab.addEventListener("keydown", (event) => {
      const last = list.length - 1;
      const rtl = document.documentElement.dir === "rtl";
      const fwd = i === last ? 0 : i + 1;
      const bwd = i === 0 ? last : i - 1;
      const next = {
        ArrowRight: rtl ? bwd : fwd,
        ArrowLeft: rtl ? fwd : bwd,
        Home: 0,
        End: last,
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(next, true);
      keep(next);
    });
  });
})();
