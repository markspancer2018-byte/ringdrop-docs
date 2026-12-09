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

  // 2. Bilingual EN / UK switch
  const LANG_KEY = "ringdrop.siteLang";
  const langToggle = document.getElementById("lang-toggle");
  const translatableNodes = Array.from(document.querySelectorAll("[data-uk]"));

  for (const node of translatableNodes) {
    if (!node.dataset.en) {
      node.dataset.en = node.textContent;
    }
  }

  function applyLanguage(lang) {
    const useUK = lang === "uk";
    document.documentElement.lang = useUK ? "uk" : "en";
    for (const node of translatableNodes) {
      node.textContent = useUK ? node.dataset.uk : node.dataset.en;
    }
    if (langToggle) {
      langToggle.textContent = useUK ? "EN" : "UA";
      langToggle.setAttribute("aria-pressed", String(useUK));
      langToggle.setAttribute(
        "aria-label",
        useUK ? "Switch language to English" : "Перемкнути мову на українську"
      );
    }
    try {
      localStorage.setItem(LANG_KEY, useUK ? "uk" : "en");
    } catch {
      // Ignore storage access restrictions
    }
    syncNavLayout();
  }

  let savedLang = "en";
  try {
    const stored = localStorage.getItem(LANG_KEY);
    if (stored === "uk" || stored === "en") {
      savedLang = stored;
    }
  } catch {
    savedLang = "en";
  }
  applyLanguage(savedLang);

  langToggle?.addEventListener("click", () => {
    const next = document.documentElement.lang === "uk" ? "en" : "uk";
    applyLanguage(next);
  });

  // 3. Interactive Hero Waveform Studio Preview (Home page only)
  const waveformBox = document.getElementById("studio-waveform");
  const barsHost = document.getElementById("waveform-bars");
  const playBtn = document.getElementById("studio-play-btn");
  const playLabel = document.getElementById("studio-play-label");
  const playhead = document.getElementById("wf-playhead");
  const startLabel = document.getElementById("wf-start");
  const endLabel = document.getElementById("wf-end");
  const durLabel = document.getElementById("wf-duration");

  if (waveformBox && barsHost && playBtn) {
    const totalDuration = 24.0;
    const windowDuration = 12.0;
    let startTime = 2.0;
    let endTime = startTime + windowDuration;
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
      const isUK = document.documentElement.lang === "uk";
      if (isPlaying) {
        playLabel.textContent = isUK ? "Зупинити прев’ю" : "Stop Preview";
      } else {
        playLabel.textContent = isUK ? "Прослухати фрагмент" : "Preview Ringtone";
      }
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
      const posPct = (audio.currentTime / totalDuration) * 100;
      waveformBox.style.setProperty("--play-pos", posPct.toFixed(2));
      rafId = requestAnimationFrame(tickPlayhead);
    }

    function seekToPointer(clientX) {
      const rect = waveformBox.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      const centeredStart = ratio * totalDuration - windowDuration / 2;
      startTime = Math.min(Math.max(0, centeredStart), totalDuration - windowDuration);
      endTime = startTime + windowDuration;
      renderSelection();
      if (isPlaying && audio) {
        audio.currentTime = startTime;
      }
    }

    let dragging = false;
    waveformBox.addEventListener("pointerdown", (e) => {
      dragging = true;
      waveformBox.setPointerCapture(e.pointerId);
      seekToPointer(e.clientX);
    });
    waveformBox.addEventListener("pointermove", (e) => {
      if (dragging) seekToPointer(e.clientX);
    });
    waveformBox.addEventListener("pointerup", () => {
      dragging = false;
    });

    playBtn.addEventListener("click", async () => {
      if (isPlaying) {
        stopAudio();
        return;
      }
      if (!audio) {
        audio = new Audio("assets/demo-city-sunshine.m4a");
        audio.preload = "auto";
      }
      audio.currentTime = startTime;
      try {
        await audio.play();
        isPlaying = true;
        playhead?.classList.add("active");
        updatePlayButtonCopy();
        tickPlayhead();
      } catch {
        stopAudio();
      }
    });

    const observer = new MutationObserver(() => updatePlayButtonCopy());
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

    renderSelection();
  }
})();
