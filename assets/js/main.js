/* Sora landing page — interactions */
(function () {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (selector, scope) => (scope || document).querySelector(selector);
  const $$ = (selector, scope) => Array.from((scope || document).querySelectorAll(selector));

  /* ------------------------------------------------------------------
     Header: scrolled state, mobile menu, scroll spy
  ------------------------------------------------------------------ */
  const header = $("#site-header");
  const navToggle = $(".nav-toggle");
  const mobileMenu = $("#mobile-menu");
  const navLinks = $$(".nav-links a");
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
      if (window.innerWidth > 900 && !mobileMenu.hidden) setMenu(false);
    });
  }

  let scrollTicking = false;
  function updateOnScroll() {
    scrollTicking = false;
    const y = window.scrollY || window.pageYOffset;
    if (header) header.classList.toggle("is-scrolled", y > 12);

    // Scroll spy: the section currently crossing the upper third wins.
    const probe = y + Math.min(window.innerHeight * 0.34, 320);
    let currentId = "";
    for (const section of spySections) {
      if (section.offsetTop <= probe) currentId = section.id;
    }
    // If we've reached the bottom of the page, keep the last meaningful section out of it.
    for (const link of navLinks) {
      link.classList.toggle("is-active", link.getAttribute("href") === "#" + currentId);
    }
  }
  window.addEventListener(
    "scroll",
    () => {
      if (!scrollTicking) {
        scrollTicking = true;
        window.requestAnimationFrame(updateOnScroll);
      }
    },
    { passive: true }
  );
  window.addEventListener("resize", updateOnScroll, { passive: true });
  updateOnScroll();

  /* ------------------------------------------------------------------
     Scroll reveal
  ------------------------------------------------------------------ */
  const revealEls = $$(".reveal");
  if ("IntersectionObserver" in window && !reducedMotion) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("in-view"));
  }

  /* ------------------------------------------------------------------
     Hero showcase tabs
  ------------------------------------------------------------------ */
  const demoTabs = $$(".demo-tab");
  const demoShots = $$(".stage-shot");
  const stage = $("#hero-stage");
  const stageCaption = $("#stage-caption");
  const demoDock = $(".demo-dock");
  const demoCaptions = {
    music: "Now Playing — album-art bloom, synced lyrics and full transport controls.",
    controls: "Quick Controls — liquid-glass faders for volume and brightness, plus mic, Wi-Fi and Bluetooth.",
    system: "System — live CPU, GPU and memory dials with per-core load and network rates.",
    gaming: "Gaming HUD — FPS, frametime bars, thermals, VRAM and ping over a borderless overlay.",
    dev: "Developer deck — live listening ports with one-click Open and Kill.",
    cozy: "Floating Island — the calm collapsed look with Sora's pixel cat on a sunset lake wallpaper."
  };

  function revealDemoTab(tab) {
    if (!demoDock || !tab) return;
    const dockRect = demoDock.getBoundingClientRect();
    const tabRect = tab.getBoundingClientRect();
    if (tabRect.left >= dockRect.left + 4 && tabRect.right <= dockRect.right - 4) return;
    const target =
      demoDock.scrollLeft + (tabRect.left - dockRect.left) - (dockRect.width - tabRect.width) / 2;
    demoDock.scrollTo({ left: Math.max(0, target), behavior: reducedMotion ? "auto" : "smooth" });
  }

  function activateDemo(mode, focusTab, revealTab) {
    const tab = demoTabs.find((item) => item.dataset.demoTab === mode);
    if (!tab) return;
    demoTabs.forEach((item) => {
      const active = item === tab;
      item.classList.toggle("is-active", active);
      item.setAttribute("aria-selected", String(active));
      item.tabIndex = active ? 0 : -1;
    });
    demoShots.forEach((shot) => {
      shot.classList.toggle("is-active", shot.dataset.demo === mode);
    });
    if (stage) stage.setAttribute("aria-labelledby", tab.id);
    if (stageCaption) stageCaption.textContent = demoCaptions[mode] || "";
    if (focusTab) tab.focus();
    // Keep the selected tab visible inside the horizontal dock on small screens.
    if (revealTab) revealDemoTab(tab);
  }

  // Auto-advance the showcase while it is on screen. Any user interaction
  // (click, key, touch, tab focus) stops it for the rest of the visit.
  const DEMO_INTERVAL = 6000;
  const stageHint = $(".stage-hint");
  const HINT_AUTO = "Auto-playing · click a tab to pause";
  const HINT_MANUAL = "Real interface · click a tab to explore";
  let demoAutoplay = !reducedMotion && Boolean(demoDock) && demoTabs.length > 1;
  let demoInView = false;
  let demoPaused = true;
  let demoTimer = 0;
  let demoDeadline = 0;
  let demoRemaining = DEMO_INTERVAL;

  function updateDemoHint() {
    if (stageHint) stageHint.textContent = demoAutoplay && !demoPaused ? HINT_AUTO : HINT_MANUAL;
  }

  function armDemo(delay) {
    window.clearTimeout(demoTimer);
    if (!demoAutoplay || demoPaused) return;
    demoRemaining = delay;
    demoDeadline = performance.now() + delay;
    demoTimer = window.setTimeout(() => {
      if (!demoAutoplay || demoPaused) return;
      const current = demoTabs.findIndex((tab) => tab.classList.contains("is-active"));
      const next = demoTabs[(current + 1) % demoTabs.length];
      activateDemo(next.dataset.demoTab, false, true);
      armDemo(DEMO_INTERVAL);
    }, delay);
  }

  function syncDemoPlayback() {
    if (!demoAutoplay || !demoDock) return;
    const shouldPause = !demoInView || document.hidden;
    if (shouldPause === demoPaused) return;
    if (shouldPause) {
      demoRemaining = Math.max(0, demoDeadline - performance.now());
      window.clearTimeout(demoTimer);
      demoPaused = true;
      demoDock.classList.add("is-paused");
    } else {
      demoPaused = false;
      demoDock.classList.remove("is-paused");
      armDemo(demoRemaining);
    }
    updateDemoHint();
  }

  function stopDemoAutoplay() {
    if (!demoAutoplay) return;
    demoAutoplay = false;
    window.clearTimeout(demoTimer);
    if (demoDock) demoDock.classList.remove("is-autoplay", "is-paused");
    updateDemoHint();
  }

  if (demoAutoplay && demoDock) {
    const showcase = $(".hero-showcase");
    demoDock.style.setProperty("--demo-interval", DEMO_INTERVAL + "ms");
    demoDock.classList.add("is-autoplay", "is-paused");
    updateDemoHint();

    if ("IntersectionObserver" in window && showcase) {
      // Wait until most of the showcase is on screen so the tabs never advance
      // while the visitor is still reading the hero or only sees its top edge.
      const demoObserver = new IntersectionObserver(
        (entries) => {
          demoInView = entries.some((entry) => entry.isIntersecting);
          syncDemoPlayback();
        },
        { threshold: 0.55 }
      );
      demoObserver.observe(showcase);
    } else {
      demoInView = true;
      syncDemoPlayback();
    }
    document.addEventListener("visibilitychange", syncDemoPlayback);

    demoDock.addEventListener("focusin", stopDemoAutoplay);
    demoDock.addEventListener("pointerdown", stopDemoAutoplay);
    demoDock.addEventListener("touchstart", stopDemoAutoplay, { passive: true });
    if (stage) stage.addEventListener("pointerdown", stopDemoAutoplay);
  }

  demoTabs.forEach((tab, index) => {
    tab.addEventListener("click", () => {
      stopDemoAutoplay();
      activateDemo(tab.dataset.demoTab, false, false);
    });
    tab.addEventListener("keydown", (event) => {
      let nextIndex = null;
      if (event.key === "ArrowRight") nextIndex = (index + 1) % demoTabs.length;
      if (event.key === "ArrowLeft") nextIndex = (index - 1 + demoTabs.length) % demoTabs.length;
      if (event.key === "Home") nextIndex = 0;
      if (event.key === "End") nextIndex = demoTabs.length - 1;
      if (nextIndex === null) return;
      event.preventDefault();
      stopDemoAutoplay();
      activateDemo(demoTabs[nextIndex].dataset.demoTab, true, true);
    });
  });

  // After load, warm the remaining stage images so tab switches feel instant.
  window.addEventListener("load", () => {
    window.setTimeout(() => {
      demoShots.forEach((shot) => {
        if (shot.loading === "lazy") shot.loading = "eager";
      });
    }, 900);
  });

  /* ------------------------------------------------------------------
     Pixel cat preview (idle / hover)
  ------------------------------------------------------------------ */
  const catButtons = $$("[data-cat-btn]");
  const catShots = $$(".cat-shot");
  const catFrame = $("#cat-frame");

  function setCat(mode) {
    catShots.forEach((shot) => shot.classList.toggle("is-active", shot.dataset.cat === mode));
    catButtons.forEach((button) => {
      const active = button.dataset.catBtn === mode;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }

  catButtons.forEach((button) => {
    button.addEventListener("click", () => setCat(button.dataset.catBtn));
  });
  if (catFrame && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    catFrame.addEventListener("pointerenter", () => setCat("hover"));
    catFrame.addEventListener("pointerleave", () => setCat("idle"));
  }

  /* ------------------------------------------------------------------
     Copy code snippet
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
      const target = document.getElementById(button.dataset.copyTarget);
      if (!target) return;
      const text = target.innerText.replace(/\r\n/g, "\n");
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
     Reels: click-to-play inline video
  ------------------------------------------------------------------ */
  const reelCards = $$("[data-reel]");
  const reelVideos = reelCards.map((card) => $(".reel-video", card)).filter(Boolean);

  function showReelOverlay(card, visible) {
    const overlay = $(".reel-overlay", card);
    const video = $(".reel-video", card);
    if (!overlay || !video) return;
    overlay.classList.toggle("is-hidden", !visible);
    const baseLabel = overlay.dataset.baseLabel || overlay.getAttribute("aria-label") || "Play reel";
    overlay.dataset.baseLabel = baseLabel.replace(/^Replay reel:/, "Play reel:");
    const replayed = video.ended;
    overlay.setAttribute(
      "aria-label",
      replayed ? overlay.dataset.baseLabel.replace(/^Play reel:/, "Replay reel:") : overlay.dataset.baseLabel
    );
  }

  reelCards.forEach((card) => {
    const video = $(".reel-video", card);
    const overlay = $(".reel-overlay", card);
    if (!video || !overlay) return;

    overlay.addEventListener("click", () => {
      // Only one reel plays at a time.
      reelVideos.forEach((other) => {
        if (other !== video && !other.paused) other.pause();
      });
      if (video.preload === "none") {
        video.preload = "auto";
        video.load();
      }
      try {
        video.currentTime = 0;
      } catch (error) {
        /* metadata may not be ready yet; harmless */
      }
      video.controls = true;
      showReelOverlay(card, false);
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {
          video.controls = false;
          showReelOverlay(card, true);
        });
      }
      video.focus({ preventScroll: true });
    });

    video.addEventListener("ended", () => {
      video.controls = false;
      showReelOverlay(card, true);
      // Hand keyboard focus to the Replay button instead of stranding it on
      // a video element that no longer exposes controls.
      if (document.activeElement === video) overlay.focus({ preventScroll: true });
    });
  });

  /* ------------------------------------------------------------------
     FAQ: exclusive accordion fallback for browsers without details[name]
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
     Live clock in the final CTA's island
  ------------------------------------------------------------------ */
  const clockEl = $("#island-clock");
  const dateEl = $("#island-date");

  function updateClock() {
    const now = new Date();
    try {
      if (clockEl) {
        clockEl.textContent = new Intl.DateTimeFormat("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false
        }).format(now);
      }
      if (dateEl) {
        dateEl.textContent = new Intl.DateTimeFormat("en-GB", {
          weekday: "short",
          day: "numeric",
          month: "short"
        }).format(now);
      }
    } catch (error) {
      if (clockEl) {
        clockEl.textContent = String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
      }
    }
  }
  updateClock();
  window.setInterval(updateClock, 15000);
})();
