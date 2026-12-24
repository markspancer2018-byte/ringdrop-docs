(() => {
  // 1. Responsive Navbar measurement (matches Modern Web Guidance navbar architecture)
  const header = document.querySelector(".site-header");
  const inner = header?.querySelector(".header-inner");
  const menu = document.getElementById("site-menu");
  const menuBtn = header?.querySelector(".menu-button");

  function syncNavLayout() {
    if (!header || !inner || !menu) return;
    const wasOpen = menu.matches(":popover-open");
    header.classList.add("is-measuring", "is-wide");
    menu.removeAttribute("popover");
    const fitsInline = inner.scrollWidth <= inner.clientWidth + 1;

    if (fitsInline) {
      header.classList.add("is-wide");
      menu.removeAttribute("popover");
    } else {
      header.classList.remove("is-wide");
      menu.setAttribute("popover", "auto");
      if (wasOpen && typeof menu.showPopover === "function") {
        try {
          menu.showPopover();
        } catch {
          // Ignore if already in transition
        }
      }
    }

    requestAnimationFrame(() => {
      header.classList.remove("is-measuring");
    });
  }

  if (header && inner && menu) {
    if ("ResizeObserver" in window) {
      const ro = new ResizeObserver(() => syncNavLayout());
      ro.observe(header);
      ro.observe(menu);
    } else {
      window.addEventListener("resize", syncNavLayout);
    }
    syncNavLayout();
    menuBtn?.addEventListener("click", () => {
      if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
        const isOpen = menu.classList.toggle(":popover-open");
        menuBtn.setAttribute("aria-expanded", String(isOpen));
      }
    });
  }

  // 2. 13-Language Engine (matches RingDrop iOS app localizations; strictly no Russian)
  const LANG_KEY = "ringdrop.siteLang";
  const SUPPORTED_LANGS = ["en", "uk", "de", "es", "fr", "it", "pl", "pt", "nl", "tr", "ja", "ko", "zh-Hans", "zh-Hant"];
  const langSelect = document.getElementById("lang-select");
  const langCodeBadge = document.getElementById("lang-code");
  const LANG_CODES = {
    en: "EN",
    uk: "UK",
    de: "DE",
    es: "ES",
    fr: "FR",
    it: "IT",
    pl: "PL",
    pt: "PT",
    nl: "NL",
    tr: "TR",
    ja: "JA",
    ko: "KO",
    "zh-Hans": "ZH",
    "zh-Hant": "TW"
  };
  const dict = window.RINGDROP_I18N || {};
  const translatableNodes = Array.from(document.querySelectorAll("[data-i18n]"));

  for (const node of translatableNodes) {
    if (!node.dataset.en) {
      node.dataset.en = node.textContent;
    }
  }

  const pageTitleKey = document.body?.dataset?.pageTitle || "";
  const defaultTitle = document.title;

  function normalizeLang(raw) {
    if (!raw || typeof raw !== "string") return null;
    const lower = raw.trim().toLowerCase();
    if (lower.startsWith("ru")) return null;
    if (SUPPORTED_LANGS.includes(raw)) return raw;
    if (lower.startsWith("zh")) {
      if (lower.includes("hant") || lower.includes("tw") || lower.includes("hk") || lower.includes("mo")) {
        return "zh-Hant";
      }
      return "zh-Hans";
    }
    const base = lower.split("-")[0];
    return SUPPORTED_LANGS.includes(base) ? base : null;
  }

  function resolveInitialLang() {
    try {
      const urlLang = normalizeLang(new URLSearchParams(window.location.search).get("lang"));
      if (urlLang) return urlLang;
    } catch {
      // Ignore invalid URLSearchParams
    }
    try {
      const stored = normalizeLang(localStorage.getItem(LANG_KEY));
      if (stored) return stored;
    } catch {
      // Ignore storage restrictions
    }
    const browserPrefs = Array.isArray(navigator.languages) && navigator.languages.length > 0
      ? navigator.languages
      : [navigator.language];
    for (const pref of browserPrefs) {
      const matched = normalizeLang(pref);
      if (matched) return matched;
    }
    return "en";
  }

  function translateKey(lang, key, fallbackText) {
    if (lang === "en") return fallbackText;
    const table = dict[lang];
    return (table && table[key]) || fallbackText;
  }

  function applyLanguage(lang) {
    const safeLang = normalizeLang(lang) || "en";
    document.documentElement.lang = safeLang;
    for (const node of translatableNodes) {
      const key = node.dataset.i18n;
      node.textContent = translateKey(safeLang, key, node.dataset.en || node.textContent);
    }
    if (pageTitleKey) {
      document.title = translateKey(safeLang, pageTitleKey, defaultTitle);
    }
    if (langSelect && langSelect.value !== safeLang) {
      langSelect.value = safeLang;
    }
    if (langCodeBadge) {
      langCodeBadge.textContent = LANG_CODES[safeLang] || safeLang.slice(0, 2).toUpperCase();
    }
    try {
      localStorage.setItem(LANG_KEY, safeLang);
    } catch {
      // Ignore storage access restrictions
    }
    syncNavLayout();
  }

  applyLanguage(resolveInitialLang());

  langSelect?.addEventListener("change", (e) => {
    applyLanguage(e.target.value);
  });

  // 2b. Persistent Studio Accent Color Switcher (matches RingDrop 6 studio presets)
  const ACCENT_KEY = "ringdrop.siteAccent";
  const VALID_ACCENTS = new Set(["vermilion", "cobalt", "violet", "emerald", "rose", "amber"]);
  const swatchButtons = Array.from(document.querySelectorAll("[data-accent-choice]"));

  function applyAccent(choice) {
    const safe = VALID_ACCENTS.has(choice) ? choice : "vermilion";
    if (safe === "vermilion") {
      delete document.documentElement.dataset.accent;
    } else {
      document.documentElement.dataset.accent = safe;
    }
    for (const btn of swatchButtons) {
      btn.setAttribute("aria-pressed", String(btn.dataset.accentChoice === safe));
    }
    try {
      localStorage.setItem(ACCENT_KEY, safe);
    } catch {
      // Ignore storage access restrictions
    }
  }

  let savedAccent = "vermilion";
  try {
    const storedAccent = localStorage.getItem(ACCENT_KEY);
    if (storedAccent && VALID_ACCENTS.has(storedAccent)) {
      savedAccent = storedAccent;
    }
  } catch {
    savedAccent = "vermilion";
  }
  applyAccent(savedAccent);

  for (const btn of swatchButtons) {
    btn.addEventListener("click", () => {
      applyAccent(btn.dataset.accentChoice || "vermilion");
    });
  }

  // 3. Interactive Hero Waveform Studio Preview (Home page only)
  const waveformBox = document.getElementById("studio-waveform");
  const barsHost = document.getElementById("waveform-bars");
  const playBtn = document.getElementById("studio-play-btn");
  const playLabel = document.getElementById("studio-play-label");
  const playhead = document.getElementById("wf-playhead");
  const startLabel = document.getElementById("wf-start");
  const endLabel = document.getElementById("wf-end");
  const durLabel = document.getElementById("wf-duration");
  const capBadge = document.getElementById("studio-cap-badge");
  const modeButtons = Array.from(document.querySelectorAll("[data-mode-choice]"));
  const effectButtons = Array.from(document.querySelectorAll("[data-effect-choice]"));

  if (waveformBox && barsHost && playBtn) {
    const totalDuration = 24.0;
    const FADE_IN_SEC = 0.5;
    const FADE_OUT_SEC = 1.5;
    let windowDuration = 12.0;
    let startTime = 2.0;
    let endTime = startTime + windowDuration;
    let playbackRate = 1.0;
    let isPlaying = false;
    let audio = null;
    let rafId = 0;

    // Generate deterministic studio waveform bars
    const barCount = 48;
    const bars = [];
    for (let i = 0; i < barCount; i++) {
      const envelope = 0.45 + 0.55 * Math.abs(Math.sin(i * 0.37 + 0.4));
      const transient = (i % 4 === 0) ? 1.15 : 0.9;
      const heightPct = Math.min(92, Math.max(22, Math.round(envelope * transient * 72)));
      const bar = document.createElement("span");
      bar.className = "wf-bar";
      bar.style.setProperty("--h", String(heightPct));
      barsHost.appendChild(bar);
      bars.push(bar);
    }

    function fmt(sec) {
      return `0:${sec.toFixed(1).padStart(4, "0")}`;
    }

    function renderSelection() {
      const startPct = (startTime / totalDuration) * 100;
      const widthPct = ((endTime - startTime) / totalDuration) * 100;
      waveformBox.style.setProperty("--sel-start", startPct.toFixed(2));
      waveformBox.style.setProperty("--sel-width", widthPct.toFixed(2));
      if (startLabel) startLabel.textContent = fmt(startTime);
      if (endLabel) endLabel.textContent = fmt(endTime);
      if (durLabel) durLabel.textContent = `${(endTime - startTime).toFixed(1)}s`;

      bars.forEach((bar, i) => {
        const barSec = (i / barCount) * totalDuration;
        bar.classList.toggle("in-range", barSec >= startTime && barSec <= endTime);
      });
    }

    function updatePlayButtonCopy() {
      if (!playLabel) return;
      const activeLang = document.documentElement.lang || "en";
      if (isPlaying) {
        playLabel.textContent = translateKey(activeLang, "studio.stopBtn", "Stop Preview");
      } else {
        playLabel.textContent = translateKey(activeLang, "studio.previewBtn", "Preview Ringtone");
      }
    }

    function applyVarispeed(player) {
      if (!player) return;
      if ("preservesPitch" in player) player.preservesPitch = false;
      if ("webkitPreservesPitch" in player) player.webkitPreservesPitch = false;
      player.playbackRate = playbackRate;
    }

    function applyLiveFadeVolume(player) {
      if (!player) return;
      const spanWall = Math.max(0.01, (endTime - startTime) / playbackRate);
      const effIn = Math.min(FADE_IN_SEC, spanWall * 0.45);
      const effOut = Math.min(FADE_OUT_SEC, spanWall * 0.45);
      const elapsedWall = Math.max(0, (player.currentTime - startTime) / playbackRate);
      const remainingWall = Math.max(0, (endTime - player.currentTime) / playbackRate);

      let gain = 1.0;
      if (effIn > 0 && elapsedWall < effIn) {
        gain *= 0.5 * (1.0 - Math.cos(Math.PI * (elapsedWall / effIn)));
      }
      if (effOut > 0 && remainingWall < effOut) {
        gain *= 0.5 * (1.0 - Math.cos(Math.PI * (remainingWall / effOut)));
      }
      player.volume = Math.min(1.0, Math.max(0.0, gain));
    }

    function stopAudio() {
      isPlaying = false;
      cancelAnimationFrame(rafId);
      if (audio) {
        audio.pause();
      }
      playhead?.classList.remove("active");
      updatePlayButtonCopy();
    }

    function tickPlayhead() {
      if (!isPlaying || !audio) return;
      if (audio.currentTime >= endTime || audio.currentTime < startTime) {
        audio.currentTime = startTime;
      }
      applyLiveFadeVolume(audio);
      const posPct = (audio.currentTime / totalDuration) * 100;
      waveformBox.style.setProperty("--play-pos", posPct.toFixed(2));
      rafId = requestAnimationFrame(tickPlayhead);
    }

    async function startPlayback(fromSec) {
      if (!audio) {
        audio = new Audio("assets/demo-city-sunshine.m4a");
        audio.preload = "auto";
      }
      applyVarispeed(audio);
      audio.currentTime = fromSec;
      applyLiveFadeVolume(audio);
      try {
        await audio.play();
        isPlaying = true;
        playhead?.classList.add("active");
        updatePlayButtonCopy();
        tickPlayhead();
      } catch {
        stopAudio();
      }
    }

    function timeFromPointer(clientX) {
      const rect = waveformBox.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      return ratio * totalDuration;
    }

    function moveWindowToCenter(centerTime) {
      const centeredStart = centerTime - windowDuration / 2;
      startTime = Math.min(Math.max(0, centeredStart), totalDuration - windowDuration);
      endTime = startTime + windowDuration;
      renderSelection();
      if (isPlaying && audio && (audio.currentTime < startTime || audio.currentTime > endTime)) {
        audio.currentTime = startTime;
      }
    }

    for (const btn of modeButtons) {
      btn.addEventListener("click", () => {
        const mode = btn.dataset.modeChoice;
        for (const b of modeButtons) {
          b.setAttribute("aria-pressed", String(b === btn));
        }
        windowDuration = mode === "alert" ? 4.0 : 12.0;
        if (capBadge) {
          capBadge.textContent = mode === "alert" ? "5.0s max" : "29.95s max";
        }
        startTime = Math.min(startTime, totalDuration - windowDuration);
        endTime = startTime + windowDuration;
        renderSelection();
        if (isPlaying && audio && (audio.currentTime < startTime || audio.currentTime > endTime)) {
          audio.currentTime = startTime;
        }
      });
    }

    for (const btn of effectButtons) {
      btn.addEventListener("click", () => {
        const effect = btn.dataset.effectChoice;
        for (const b of effectButtons) {
          b.setAttribute("aria-pressed", String(b === btn));
        }
        if (effect === "slowed") {
          playbackRate = 0.85;
        } else if (effect === "spedup") {
          playbackRate = 1.22;
        } else {
          playbackRate = 1.0;
        }
        applyVarispeed(audio);
      });
    }

    let pointerDown = false;
    let pointerStartX = 0;
    let pointerStartedInSelection = false;
    let isDraggingWindow = false;
    let dragBaseStart = 0;

    waveformBox.addEventListener("pointerdown", (e) => {
      pointerDown = true;
      pointerStartX = e.clientX;
      isDraggingWindow = false;
      const t = timeFromPointer(e.clientX);
      pointerStartedInSelection = t >= startTime && t <= endTime;
      dragBaseStart = startTime;
      waveformBox.setPointerCapture(e.pointerId);
      if (!pointerStartedInSelection) {
        moveWindowToCenter(t);
        isDraggingWindow = true;
      }
    });

    waveformBox.addEventListener("pointermove", (e) => {
      if (!pointerDown) return;
      const deltaX = e.clientX - pointerStartX;
      if (!isDraggingWindow && Math.abs(deltaX) >= 8) {
        isDraggingWindow = true;
      }
      if (!isDraggingWindow) return;
      if (pointerStartedInSelection) {
        const rect = waveformBox.getBoundingClientRect();
        const deltaSec = (deltaX / Math.max(1, rect.width)) * totalDuration;
        const newStart = Math.min(Math.max(0, dragBaseStart + deltaSec), totalDuration - windowDuration);
        startTime = newStart;
        endTime = newStart + windowDuration;
        renderSelection();
      } else {
        moveWindowToCenter(timeFromPointer(e.clientX));
      }
    });

    waveformBox.addEventListener("pointerup", (e) => {
      if (!pointerDown) return;
      if (pointerStartedInSelection && !isDraggingWindow) {
        const tappedTime = Math.min(Math.max(startTime, timeFromPointer(e.clientX)), Math.max(startTime, endTime - 0.15));
        startPlayback(tappedTime);
      }
      pointerDown = false;
      isDraggingWindow = false;
    });

    waveformBox.addEventListener("pointercancel", () => {
      pointerDown = false;
      isDraggingWindow = false;
    });

    playBtn.addEventListener("click", () => {
      if (isPlaying) {
        stopAudio();
      } else {
        startPlayback(startTime);
      }
    });

    const observer = new MutationObserver(() => updatePlayButtonCopy());
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

    renderSelection();
  }
})();
