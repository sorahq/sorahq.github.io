/* Sora landing page — interactions */
(function () {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (selector, scope) => (scope || document).querySelector(selector);
  const $$ = (selector, scope) => Array.from((scope || document).querySelectorAll(selector));
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const pad = (value) => String(value).padStart(2, "0");

  /* ------------------------------------------------------------------
     Header: scrolled state, mobile menu, scroll spy, progress
  ------------------------------------------------------------------ */
  const header = $("#site-header");
  const navToggle = $(".nav-toggle");
  const mobileMenu = $("#mobile-menu");
  const navLinks = $$(".nav-links a");
  const scrollProgress = $("#scroll-progress");
  const spySections = navLinks
    .map((link) => {
      const id = link.getAttribute("href");
      return id && id.startsWith("#") ? document.getElementById(id.slice(1)) : null;
    })
    .filter(Boolean);

  function setMenu(open) {
    if (!navToggle || !mobileMenu) return;
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    mobileMenu.hidden = !open;
    document.body.classList.toggle("menu-open", open);
  }

  if (navToggle && mobileMenu) {
    navToggle.addEventListener("click", () => {
      setMenu(navToggle.getAttribute("aria-expanded") !== "true");
    });
    mobileMenu.addEventListener("click", (event) => {
      if (event.target.closest("a")) setMenu(false);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !mobileMenu.hidden) {
        setMenu(false);
        navToggle.focus();
      }
    });
    document.addEventListener("click", (event) => {
      if (
        !mobileMenu.hidden &&
        !event.target.closest("#mobile-menu") &&
        !event.target.closest(".nav-toggle")
      ) {
        setMenu(false);
      }
    });
    window.addEventListener("resize", () => {
      if (window.innerWidth > 1040 && !mobileMenu.hidden) setMenu(false);
    });
  }

  let scrollTicking = false;

  function updateOnScroll() {
    scrollTicking = false;
    const y = window.scrollY || window.pageYOffset || 0;
    if (header) header.classList.toggle("is-scrolled", y > 12);

    if (scrollProgress) {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollProgress.style.transform = "scaleX(" + clamp(y / max, 0, 1).toFixed(4) + ")";
    }

    const probe = y + Math.min(window.innerHeight * 0.34, 320);
    let currentId = "";
    for (const section of spySections) {
      if (section.offsetTop <= probe) currentId = section.id;
    }
    for (const link of navLinks) {
      const active = link.getAttribute("href") === "#" + currentId;
      link.classList.toggle("is-active", active);
      if (active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
  }

  function requestScrollUpdate() {
    if (!scrollTicking) {
      scrollTicking = true;
      window.requestAnimationFrame(updateOnScroll);
    }
  }

  window.addEventListener("scroll", requestScrollUpdate, { passive: true });
  window.addEventListener("resize", requestScrollUpdate, { passive: true });
  updateOnScroll();

  /* ------------------------------------------------------------------
     Scroll reveal
  ------------------------------------------------------------------ */
  const revealEls = $$("[data-reveal]");
  if (!reducedMotion && "IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -7% 0px", threshold: 0.08 }
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-in"));
  }

  /* ------------------------------------------------------------------
     Magnetic primary buttons (fine pointers only)
  ------------------------------------------------------------------ */
  if (!reducedMotion && finePointer) {
    $$("[data-magnetic]").forEach((button) => {
      button.addEventListener("pointermove", (event) => {
        if (event.pointerType !== "mouse") return;
        const rect = button.getBoundingClientRect();
        const dx = clamp(((event.clientX - rect.left) / rect.width - 0.5) * 14, -5, 5);
        const dy = clamp(((event.clientY - rect.top) / rect.height - 0.5) * 10, -4, 4);
        button.style.transform = "translate(" + dx.toFixed(2) + "px, " + dy.toFixed(2) + "px)";
      });
      button.addEventListener("pointerleave", () => {
        button.style.transform = "";
      });
    });
  }

  /* ------------------------------------------------------------------
     Hero stage — subtle pointer tilt
  ------------------------------------------------------------------ */
  const stage3d = $("#stage-3d");
  const stageScaler = $("#stage-scaler");
  if (stage3d && stageScaler && finePointer && !reducedMotion) {
    stage3d.addEventListener("pointermove", (event) => {
      if (event.pointerType !== "mouse") return;
      const rect = stage3d.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width - 0.5;
      const py = (event.clientY - rect.top) / rect.height - 0.5;
      const rx = clamp(-py * 7, -3.6, 3.6);
      const ry = clamp(px * 8, -4.2, 4.2);
      stageScaler.style.transform =
        "rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg)";
    });
    stage3d.addEventListener("pointerleave", () => {
      stageScaler.style.transform = "";
    });
  }

  /* ------------------------------------------------------------------
     Hero live demo — tabs, dock, autoplay, keyboard
  ------------------------------------------------------------------ */
  const desktop = $("#demo-desktop");
  const island = $("#hero-island");
  const demoTabs = $$(".demo-tab");
  const modePanels = $$(".mode-panel", desktop || document);
  const dockItems = $$(".dock-item[data-dock]", desktop || document);
  const demoPause = $("#demo-pause");
  const modeLabel = $("#demo-mode-label");
  const modeCaption = $("#demo-caption");
  const stageHint = $(".demo-hint");

  const DEMO = {
    music: {
      label: "Now playing",
      caption: "Synced lyrics, album-art palette and full transport controls.",
      hint: "Live preview · not a screen recording"
    },
    controls: {
      label: "Quick controls",
      caption: "Liquid-glass faders for volume and brightness, plus mic, Wi-Fi and Bluetooth.",
      hint: "Live preview · not a screen recording"
    },
    system: {
      label: "System",
      caption: "CPU, GPU and memory dials with network rates — real readings or none at all.",
      hint: "Live preview · not a screen recording"
    },
    gaming: {
      label: "Gaming HUD",
      caption: "FPS, frametime graph, thermals, VRAM and ping over a borderless overlay.",
      hint: "Live preview · not a screen recording"
    },
    dev: {
      label: "Developer deck",
      caption: "Listening ports, one-click Open and Kill, and live build progress.",
      hint: "Live preview · not a screen recording"
    },
    island: {
      label: "Floating Island",
      caption: "The calm collapsed look: clock, pixel cat and date in one glance.",
      hint: "Live preview · not a screen recording"
    }
  };
  const DEMO_ORDER = ["music", "controls", "system", "gaming", "dev", "island"];
  const DEMO_INTERVAL = 6000;
  let demoMode = "music";
  let demoInView = true;
  let autoEnabled = !reducedMotion;
  let autoPaused = reducedMotion;
  let demoTimer = 0;

  function updateDemoButton() {
    if (!demoPause) return;
    if (reducedMotion) {
      demoPause.hidden = true;
      if (stageHint) stageHint.textContent = DEMO[demoMode].hint;
      return;
    }
    const playing = autoEnabled && !autoPaused;
    demoPause.setAttribute("aria-pressed", String(!playing));
    demoPause.setAttribute(
      "aria-label",
      playing ? "Pause automatic preview" : "Resume automatic preview"
    );
    const use = $("use", demoPause);
    if (use) use.setAttribute("href", playing ? "#i-pause" : "#i-play");
    if (stageHint) {
      stageHint.textContent = playing
        ? "Auto-playing · pause or pick a tab anytime"
        : DEMO[demoMode].hint;
    }
  }

  function setDemoMode(mode, options) {
    const opts = options || {};
    if (!DEMO[mode]) return;
    demoMode = mode;
    if (desktop) desktop.dataset.mode = mode;
    if (island) island.classList.toggle("is-compact", mode === "island");

    modePanels.forEach((panel) => {
      panel.classList.toggle("is-active", panel.dataset.panel === mode);
    });

    demoTabs.forEach((tab) => {
      const active = tab.dataset.demoTab === mode;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      if (active && opts.revealTab) {
        const bar = tab.parentElement;
        if (bar && bar.scrollWidth > bar.clientWidth + 4) {
          const target = tab.offsetLeft - (bar.clientWidth - tab.offsetWidth) / 2;
          bar.scrollTo({ left: Math.max(0, target), behavior: reducedMotion ? "auto" : "smooth" });
        }
      }
    });

    dockItems.forEach((item) => {
      item.classList.toggle("is-active", item.dataset.dock === mode);
    });

    if (modeLabel) modeLabel.textContent = DEMO[mode].label;
    if (modeCaption) modeCaption.textContent = DEMO[mode].caption;
    updateDemoButton();
    if (opts.focusTab) {
      const activeTab = demoTabs.find((tab) => tab.dataset.demoTab === mode);
      if (activeTab) activeTab.focus({ preventScroll: true });
    }
  }

  function stopAutoplayForInteraction() {
    autoEnabled = false;
    autoPaused = true;
    window.clearInterval(demoTimer);
    demoTimer = 0;
    updateDemoButton();
  }

  function startAutoplay() {
    window.clearInterval(demoTimer);
    if (!autoEnabled || autoPaused || reducedMotion) return;
    demoTimer = window.setInterval(() => {
      if (!autoEnabled || autoPaused || !demoInView || document.hidden) return;
      const index = DEMO_ORDER.indexOf(demoMode);
      const next = DEMO_ORDER[(index + 1) % DEMO_ORDER.length];
      setDemoMode(next, { revealTab: true });
    }, DEMO_INTERVAL);
  }

  if (desktop) {
    demoTabs.forEach((tab, index) => {
      tab.addEventListener("click", () => {
        stopAutoplayForInteraction();
        setDemoMode(tab.dataset.demoTab);
      });
      tab.addEventListener("keydown", (event) => {
        let nextIndex = null;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") nextIndex = (index + 1) % demoTabs.length;
        if (event.key === "ArrowLeft" || event.key === "ArrowUp") nextIndex = (index - 1 + demoTabs.length) % demoTabs.length;
        if (event.key === "Home") nextIndex = 0;
        if (event.key === "End") nextIndex = demoTabs.length - 1;
        if (nextIndex === null) return;
        event.preventDefault();
        stopAutoplayForInteraction();
        setDemoMode(demoTabs[nextIndex].dataset.demoTab, { focusTab: true, revealTab: true });
      });
    });

    dockItems.forEach((item) => {
      item.addEventListener("click", () => {
        stopAutoplayForInteraction();
        setDemoMode(item.dataset.dock);
      });
    });

    if (demoPause) {
      demoPause.addEventListener("click", () => {
        if (reducedMotion) return;
        if (!autoEnabled) {
          autoEnabled = true;
          autoPaused = false;
        } else {
          autoPaused = !autoPaused;
        }
        updateDemoButton();
        startAutoplay();
      });
    }

    if ("IntersectionObserver" in window) {
      const demoObserver = new IntersectionObserver(
        (entries) => {
          demoInView = entries.some((entry) => entry.isIntersecting);
        },
        { threshold: 0.25 }
      );
      demoObserver.observe(stage3d || desktop);
    }

    setDemoMode("music");
    startAutoplay();
  }


  /* ------------------------------------------------------------------
     Quick controls preview — faders + toggles
  ------------------------------------------------------------------ */
  const faderInputs = $$(".fader-input");
  const soundTile = $('.toggle-tile[data-toggle="sound"]');
  const soundState = soundTile ? $("[data-sound-state]", soundTile) : null;

  function getVolume() {
    const input = $('.fader-input[data-fader-input="volume"]');
    return input ? input.value : "72";
  }

  function syncSoundLabel() {
    if (!soundTile || !soundState) return;
    soundState.textContent = soundTile.classList.contains("is-on") ? getVolume() + "%" : "Muted";
  }

  faderInputs.forEach((input) => {
    const fader = input.closest(".fader");
    const num = fader ? $("[data-fader-num]", fader) : null;
    const update = () => {
      const value = clamp(Number(input.value) || 0, 0, 100);
      if (fader) fader.style.setProperty("--val", String(value));
      if (num) num.textContent = String(value);
      if (input.dataset.faderInput === "volume") syncSoundLabel();
    };
    input.addEventListener("input", update);
    update();
  });

  $$(".toggle-tile").forEach((tile) => {
    tile.addEventListener("click", () => {
      const on = !tile.classList.contains("is-on");
      tile.classList.toggle("is-on", on);
      tile.setAttribute("aria-pressed", String(on));
      const key = tile.dataset.toggle;
      const state = $("[data-sound-state], [data-toggle-state]", tile);
      if (!state) return;
      if (key === "sound") {
        state.textContent = on ? getVolume() + "%" : "Muted";
      } else if (key === "mic") {
        state.textContent = on ? "Active" : "Muted";
      } else {
        state.textContent = on ? "On" : "Off";
      }
    });
  });

  /* ------------------------------------------------------------------
     System gauges — animated sample telemetry while visible
  ------------------------------------------------------------------ */
  const systemCard = $(".system-card");
  const sysGaiges = $$("[data-gauge]");
  const ARC_LENGTH = 276.46;
  let sysTimer = 0;
  let sysVisible = false;

  function setGauge(name, value, sub, pill) {
    const gauge = sysGaiges.find((item) => item.dataset.gauge === name);
    if (!gauge) return;
    const strong = $("[data-gauge-value]", gauge);
    const subEl = $(".sys-val span", gauge);
    const pillEl = $(".sys-pill", gauge);
    const arc = $(".sys-arc", gauge);
    if (strong) strong.innerHTML = value + "<small>%</small>";
    if (subEl) subEl.textContent = sub;
    if (pillEl) pillEl.textContent = pill;
    if (arc) arc.style.strokeDashoffset = (ARC_LENGTH * (1 - value / 100)).toFixed(2);
  }

  function vary(base, range) {
    return Math.round(base + (Math.random() * 2 - 1) * range);
  }

  function updateSystemDemo() {
    if (reducedMotion) return;
    const cpu = vary(28, 7);
    const cpuTemp = vary(54, 3);
    const cpuWatt = vary(48, 6);
    const freq = (4.85 + (Math.random() - 0.5) * 0.24).toFixed(2);
    setGauge("cpu", cpu, freq + " GHz", cpuTemp + "°C · " + cpuWatt + "W");

    const gpu = clamp(vary(74, 7), 55, 96);
    const gpuTemp = vary(62, 4);
    const gpuWatt = vary(242, 16);
    setGauge("gpu", gpu, gpuTemp + "°C · " + gpuWatt + "W", "9.2/16G VRAM");

    const mem = clamp(vary(29, 2), 22, 38);
    const used = (mem * 0.64).toFixed(0);
    setGauge("memory", mem, used + "/64G", used + "/64G");

    const down = clamp(vary(84, 26), 18, 148);
    const up = clamp(vary(14, 6), 3, 34);
    const netDown = $("[data-net-down]");
    const netUp = $("[data-net-up]");
    if (netDown) netDown.textContent = down + " MB/s";
    if (netUp) netUp.textContent = up + " MB/s";
  }

  function startSystemDemo() {
    if (reducedMotion || sysTimer || !sysVisible || document.hidden) return;
    updateSystemDemo();
    sysTimer = window.setInterval(() => {
      if (sysVisible && !document.hidden) updateSystemDemo();
    }, 2600);
  }

  function stopSystemDemo() {
    if (sysTimer) {
      window.clearInterval(sysTimer);
      sysTimer = 0;
    }
  }

  if (systemCard && sysGaiges.length && !reducedMotion && "IntersectionObserver" in window) {
    const sysObserver = new IntersectionObserver(
      (entries) => {
        sysVisible = entries.some((entry) => entry.isIntersecting);
        if (sysVisible) startSystemDemo();
        else stopSystemDemo();
      },
      { threshold: 0.22 }
    );
    sysObserver.observe(systemCard);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopSystemDemo();
      else startSystemDemo();
    });
  }

  /* ------------------------------------------------------------------
     Pixel cat preview — hover, focus, click/tap to wake
  ------------------------------------------------------------------ */
  const catScene = $("#cat-scene");
  const catStatus = $("[data-cat-status]");
  let catPinned = false;
  let catHover = false;

  function renderCat() {
    if (!catScene) return;
    const awake = catPinned || catHover;
    catScene.classList.toggle("is-awake", awake);
    catScene.setAttribute("aria-pressed", String(catPinned));
    catScene.setAttribute(
      "aria-label",
      awake
        ? "Pixel cat preview: awake. Activate to let the cat nap."
        : "Pixel cat preview: sleeping. Activate to wake the cat."
    );
    if (catStatus) catStatus.textContent = awake ? "Watching" : "Idle";
  }

  function toggleCatPin() {
    catPinned = !catPinned;
    renderCat();
  }

  if (catScene) {
    catScene.addEventListener("click", toggleCatPin);
    catScene.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        toggleCatPin();
      }
    });
    catScene.addEventListener("focus", () => {
      catHover = true;
      renderCat();
    });
    catScene.addEventListener("blur", () => {
      catHover = false;
      renderCat();
    });
    if (finePointer) {
      catScene.addEventListener("pointerenter", () => {
        catHover = true;
        renderCat();
      });
      catScene.addEventListener("pointerleave", () => {
        catHover = false;
        renderCat();
      });
    }
    renderCat();
  }

  /* ------------------------------------------------------------------
     Checklist preview
  ------------------------------------------------------------------ */
  $$(".todo-check").forEach((button) => {
    button.addEventListener("click", () => {
      const done = button.getAttribute("aria-pressed") !== "true";
      button.setAttribute("aria-pressed", String(done));
      button.classList.toggle("is-done", done);
    });
  });

  /* ------------------------------------------------------------------
     Copy buttons
  ------------------------------------------------------------------ */
  function legacyCopy(text) {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-1000px";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (error) {
      ok = false;
    }
    document.body.removeChild(area);
    return ok;
  }

  $$(".copy-btn").forEach((button) => {
    const label = $("span", button);
    const use = $("use", button);
    let resetTimer = 0;
    button.addEventListener("click", async () => {
      let text = "";
      if (button.dataset.copyTarget) {
        const target = document.getElementById(button.dataset.copyTarget);
        if (!target) return;
        text = target.innerText.replace(/\r\n/g, "\n");
      } else if (button.dataset.copyText) {
        text = button.dataset.copyText;
      } else {
        return;
      }

      let copied = false;
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text);
          copied = true;
        } else {
          copied = legacyCopy(text);
        }
      } catch (error) {
        copied = legacyCopy(text);
      }

      window.clearTimeout(resetTimer);
      button.classList.toggle("is-copied", copied);
      if (label) label.textContent = copied ? "Copied" : "Copy failed";
      if (use) use.setAttribute("href", copied ? "#i-check" : "#i-copy");
      resetTimer = window.setTimeout(() => {
        button.classList.remove("is-copied");
        if (label) label.textContent = "Copy";
        if (use) use.setAttribute("href", "#i-copy");
      }, 2200);
    });
  });

  /* ------------------------------------------------------------------
     Reels — click-to-play inline video, one at a time
  ------------------------------------------------------------------ */
  const reelCards = $$("[data-reel]");
  const reelEntries = reelCards
    .map((card) => ({ card, video: $(".reel-video", card), overlay: $(".reel-overlay", card) }))
    .filter((entry) => entry.video && entry.overlay);

  function showReelOverlay(entry, visible) {
    const { overlay, video } = entry;
    overlay.classList.toggle("is-hidden", !visible);
    const baseLabel = overlay.dataset.baseLabel || overlay.getAttribute("aria-label") || "Play reel";
    overlay.dataset.baseLabel = baseLabel.replace(/^Replay reel:/, "Play reel:");
    const replayed = video.ended;
    overlay.setAttribute(
      "aria-label",
      replayed
        ? overlay.dataset.baseLabel.replace(/^Play reel:/, "Replay reel:")
        : overlay.dataset.baseLabel
    );
    const cta = $(".reel-cta", overlay);
    if (cta) cta.textContent = replayed ? "Replay film" : "Play film";
  }

  reelEntries.forEach((entry) => {
    const { card, video, overlay } = entry;

    overlay.addEventListener("click", () => {
      reelEntries.forEach((other) => {
        if (other.video !== video && !other.video.paused) {
          other.video.pause();
          other.video.controls = false;
          showReelOverlay(other, true);
        }
      });
      if (video.preload === "none") video.preload = "auto";
      try {
        video.currentTime = 0;
      } catch (error) {
        /* metadata may not be ready yet; harmless */
      }
      video.controls = true;
      showReelOverlay(entry, false);
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {
          video.controls = false;
          showReelOverlay(entry, true);
        });
      }
      video.focus({ preventScroll: true });
    });

    video.addEventListener("ended", () => {
      video.controls = false;
      showReelOverlay(entry, true);
      window.requestAnimationFrame(() => overlay.focus({ preventScroll: true }));
    });
  });


  /* ------------------------------------------------------------------
     Developer deck — simulate Open / Kill / Reset
  ------------------------------------------------------------------ */
  const portRows = $$(".port-row");
  const portCount = $("[data-port-count]");
  const portsReset = $("#ports-reset");
  const deckEmpty = $("#deck-empty");
  const deckToast = $("#deck-toast");
  let deckToastTimer = 0;

  function alivePorts() {
    return portRows.filter((row) => !row.classList.contains("is-killed"));
  }

  function updateDeck() {
    const alive = alivePorts().length;
    if (portCount) portCount.textContent = String(alive);
    if (portsReset) portsReset.hidden = alive === portRows.length;
    if (deckEmpty) deckEmpty.hidden = alive > 0;
  }

  function deckMessage(message) {
    if (!deckToast) return;
    deckToast.textContent = message;
    deckToast.classList.remove("is-active");
    void deckToast.offsetWidth;
    deckToast.classList.add("is-active");
    window.clearTimeout(deckToastTimer);
    deckToastTimer = window.setTimeout(() => {
      deckToast.classList.remove("is-active");
    }, 5200);
  }

  function resetDeck(announce) {
    portRows.forEach((row) => {
      row.hidden = false;
      row.classList.remove("is-killed");
    });
    updateDeck();
    if (announce) deckMessage("Demo deck reset — " + portRows.length + " ports listening.");
  }

  portRows.forEach((row) => {
    const port = row.dataset.portRow || "";

    const openBtn = $('[data-port-action="open"]', row);
    if (openBtn) {
      openBtn.addEventListener("click", () => {
        deckMessage("Opened http://127.0.0.1:" + port + " in your browser (simulated).");
      });
    }

    const killBtn = $('[data-port-action="kill"]', row);
    if (killBtn) {
      killBtn.addEventListener("click", () => {
        if (row.classList.contains("is-killed")) return;
        const procEl = $(".port-proc", row);
        const proc = procEl ? procEl.textContent.trim() : "process";
        row.classList.add("is-killed");
        deckMessage("Killed " + proc + " on :" + port + " (simulated).");
        updateDeck();
        window.setTimeout(() => {
          row.hidden = true;
          updateDeck();
          if (alivePorts().length === 0) {
            const inlineReset = $("[data-ports-reset]");
            if (inlineReset && !deckEmpty.hidden) inlineReset.focus({ preventScroll: true });
          }
        }, 380);
      });
    }
  });

  if (portsReset) {
    portsReset.addEventListener("click", () => resetDeck(true));
  }
  const inlineDeckReset = $("[data-ports-reset]");
  if (inlineDeckReset) {
    inlineDeckReset.addEventListener("click", () => {
      resetDeck(true);
      if (portsReset) portsReset.focus({ preventScroll: true });
    });
  }
  if (portRows.length) updateDeck();

  /* ------------------------------------------------------------------
     Under the hood — silhouette & theme switches
  ------------------------------------------------------------------ */
  const shapeButtons = $$("[data-shape-btn]");
  const shapeCanvas = $("[data-shape-canvas]");
  if (shapeButtons.length && shapeCanvas) {
    shapeButtons.forEach((button) => {
      button.addEventListener("click", () => {
        shapeCanvas.dataset.shape = button.dataset.shapeBtn;
        shapeButtons.forEach((other) => {
          const active = other === button;
          other.classList.toggle("is-active", active);
          other.setAttribute("aria-pressed", String(active));
        });
      });
    });
  }

  const themeButtons = $$("[data-theme-btn]");
  const themeDemo = $("[data-theme-demo]");
  if (themeButtons.length && themeDemo) {
    themeButtons.forEach((button) => {
      button.addEventListener("click", () => {
        themeDemo.dataset.theme = button.dataset.themeBtn;
        themeButtons.forEach((other) => {
          const active = other === button;
          other.classList.toggle("is-active", active);
          other.setAttribute("aria-pressed", String(active));
        });
      });
    });
  }

  /* ------------------------------------------------------------------
     FAQ — exclusive accordion fallback
  ------------------------------------------------------------------ */
  const faqItems = $$(".faq-item");
  faqItems.forEach((item) => {
    item.addEventListener("toggle", () => {
      if (!item.open) return;
      faqItems.forEach((other) => {
        if (other !== item && other.open) other.open = false;
      });
    });
  });

  /* ------------------------------------------------------------------
     Live clocks and dates
  ------------------------------------------------------------------ */
  const shortWeekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const longWeekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const shortMonths = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const longMonths = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  function updateClock() {
    const now = new Date();
    const hh = pad(now.getHours());
    const mm = pad(now.getMinutes());
    const ss = pad(now.getSeconds());
    const time = hh + ":" + mm;
    const shortDate =
      shortWeekdays[now.getDay()] + " " + now.getDate() + " " + shortMonths[now.getMonth()];
    const longDate =
      longWeekdays[now.getDay()] + ", " + now.getDate() + " " + longMonths[now.getMonth()] + " " + now.getFullYear();
    const numericDate =
      (now.getMonth() + 1) + "/" + now.getDate() + "/" + now.getFullYear();

    $$(".js-clock").forEach((el) => { el.textContent = time; });
    $$(".js-short-date").forEach((el) => { el.textContent = shortDate; });
    $$(".js-clock-seconds").forEach((el) => { el.textContent = time + ":" + ss; });
    $$(".js-long-date").forEach((el) => { el.textContent = longDate; });
    $$(".js-numeric-date").forEach((el) => { el.textContent = numericDate; });
  }
  updateClock();
  window.setInterval(updateClock, 1000);

  /* ------------------------------------------------------------------
     Music section — live-feeling lyric lines + progress
  ------------------------------------------------------------------ */
  const heroLyrics = $("[data-hero-lyrics]");
  const nowLyrics = $("[data-now-lyrics]");
  const lyricGroups = [heroLyrics, nowLyrics]
    .filter(Boolean)
    .map((group) => $$("p", group))
    .filter((group) => group.length > 1);
  let lyricIndex = 0;

  if (lyricGroups.length && !reducedMotion) {
    window.setInterval(() => {
      if (document.hidden) return;
      lyricIndex += 1;
      lyricGroups.forEach((group) => {
        group.forEach((line, index) => {
          line.classList.toggle("is-active", index === lyricIndex % group.length);
        });
      });
    }, 4200);
  }

  const nowStage = $("#now-stage");
  const nowFill = $("[data-now-progress]");
  const nowCurrent = $("[data-now-current]");
  const nowRemaining = $("[data-now-remaining]");
  const TRACK_TOTAL = 213; // 3:33
  let nowSeconds = 45;
  let nowVisible = true;

  function formatTime(totalSeconds) {
    const safe = Math.max(0, Math.round(totalSeconds));
    return Math.floor(safe / 60) + ":" + pad(safe % 60);
  }

  function renderNow() {
    if (nowFill) nowFill.style.width = ((nowSeconds / TRACK_TOTAL) * 100).toFixed(2) + "%";
    if (nowCurrent) nowCurrent.textContent = formatTime(nowSeconds);
    if (nowRemaining) nowRemaining.textContent = "-" + formatTime(TRACK_TOTAL - nowSeconds);
  }

  if (nowStage && !reducedMotion) {
    renderNow();
    if ("IntersectionObserver" in window) {
      const nowObserver = new IntersectionObserver(
        (entries) => { nowVisible = entries.some((entry) => entry.isIntersecting); },
        { threshold: 0.2 }
      );
      nowObserver.observe(nowStage);
    }
    window.setInterval(() => {
      if (document.hidden || !nowVisible) return;
      nowSeconds = (nowSeconds + 1) % TRACK_TOTAL;
      renderNow();
    }, 1000);
  }


  /* ------------------------------------------------------------------
     Proof band — numbers count up once when they come into view
  ------------------------------------------------------------------ */
  const countEls = $$("[data-count]").filter((el) => !reducedMotion);
  if (countEls.length && "IntersectionObserver" in window) {
    const formatCount = (value, decimals) => value.toFixed(decimals);

    function animateCount(el) {
      const target = parseFloat(el.dataset.count);
      const decimals = parseInt(el.dataset.decimals || "0", 10);
      if (!Number.isFinite(target) || !Number.isFinite(decimals)) return;
      if (target === 0) {
        el.textContent = formatCount(0, decimals);
        return;
      }
      const duration = 1500;
      const start = performance.now();
      const from = 0;

      function tick(now) {
        const progress = clamp((now - start) / duration, 0, 1);
        const eased = 1 - Math.pow(1 - progress, 4);
        el.textContent = formatCount(from + (target - from) * eased, decimals);
        if (progress < 1) window.requestAnimationFrame(tick);
        else el.textContent = formatCount(target, decimals);
      }

      el.textContent = formatCount(from, decimals);
      window.requestAnimationFrame(tick);
    }

    const countObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          animateCount(entry.target);
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.4 }
    );

    countEls.forEach((el) => {
      const target = parseFloat(el.dataset.count);
      const decimals = parseInt(el.dataset.decimals || "0", 10);
      if (Number.isFinite(target) && Number.isFinite(decimals) && target !== 0) {
        el.textContent = formatCount(0, decimals);
      }
      countObserver.observe(el);
    });
  }

  /* ------------------------------------------------------------------
     Gaming HUD — live-feeling telemetry over the demo scene
  ------------------------------------------------------------------ */
  const hudFrame = $(".game-frame");
  const hudFps = $("[data-hud-fps]");
  const hudMs = $("[data-hud-ms]");
  const hudMeta = $("[data-hud-frame-meta]");
  const hudGpu = $("[data-hud-gpu]");
  const hudGpuBar = $("[data-hud-gpu-bar]");
  const hudCpu = $("[data-hud-cpu]");
  const hudCpuBar = $("[data-hud-cpu-bar]");
  const hudPing = $("[data-hud-ping]");
  const hudBars = $$("[data-hud-bars] i");
  let hudTimer = 0;
  let hudVisible = false;
  let hudFpsValue = 238;
  let hudPingValue = 13;

  function updateHud() {
    if (reducedMotion) return;
    hudFpsValue = Math.round(clamp(hudFpsValue + (Math.random() * 2 - 1) * 7, 226, 248));
    const ms = 1000 / hudFpsValue;
    const msText = ms.toFixed(1);
    const minMs = (ms - 0.05 - Math.random() * 0.15).toFixed(1);

    if (hudFps) hudFps.textContent = String(hudFpsValue);
    if (hudMs) hudMs.textContent = msText + " ms";
    if (hudMeta) hudMeta.textContent = "min " + minMs + " · avg " + msText + " ms";
    if (hudBars.length) {
      hudBars.forEach((bar, index) => {
        const centerWeight = 1 - Math.abs(index - (hudBars.length - 1) / 2) / hudBars.length;
        const base = 34 + centerWeight * 34;
        const height = clamp(base + (Math.random() * 2 - 1) * 26, 16, 100);
        bar.style.setProperty("--h", height.toFixed(0) + "%");
      });
    }

    const gpuTemp = Math.round(clamp(61 + (Math.random() * 2 - 1) * 2, 57, 66));
    const gpuLoad = Math.round(clamp(74 + (Math.random() * 2 - 1) * 6, 62, 88));
    if (hudGpu) hudGpu.textContent = gpuTemp + "°C · " + gpuLoad + "%";
    if (hudGpuBar) hudGpuBar.style.width = gpuLoad + "%";

    const cpuLoad = Math.round(clamp(34 + (Math.random() * 2 - 1) * 7, 22, 48));
    if (hudCpu) hudCpu.textContent = cpuLoad + "%";
    if (hudCpuBar) hudCpuBar.style.width = cpuLoad + "%";

    hudPingValue = Math.round(clamp(hudPingValue + (Math.random() * 2 - 1) * 2, 9, 19));
    if (hudPing) hudPing.textContent = hudPingValue + " ms";
  }

  function startHud() {
    if (reducedMotion || hudTimer || !hudVisible || document.hidden) return;
    updateHud();
    hudTimer = window.setInterval(() => {
      if (hudVisible && !document.hidden) updateHud();
    }, 950);
  }

  function stopHud() {
    if (hudTimer) {
      window.clearInterval(hudTimer);
      hudTimer = 0;
    }
  }

  if (hudFrame && hudFps && !reducedMotion && "IntersectionObserver" in window) {
    const hudObserver = new IntersectionObserver(
      (entries) => {
        hudVisible = entries.some((entry) => entry.isIntersecting);
        if (hudVisible) startHud();
        else stopHud();
      },
      { threshold: 0.22 }
    );
    hudObserver.observe(hudFrame);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopHud();
      else startHud();
    });
  }
})();

