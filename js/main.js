/* =========================================================
   Hearthline Homes — interactions & motion
   GSAP + ScrollTrigger + SplitText, Lenis for smooth scroll
   ========================================================= */

(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  const hasGSAP = typeof window.gsap !== "undefined";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------------- Footer wordmark: fill the container width ----------------
     Measures the word at a reference size and scales the font-size so the
     text spans exactly 100% of the footer's content width. */
  function fitWordmark() {
    const box = $(".footer__word");
    const inner = $(".footer__word-inner");
    if (!box || !inner) return;
    const ref = 100;
    box.style.fontSize = ref + "px";
    const textW = inner.getBoundingClientRect().width;
    const style = getComputedStyle(box);
    const boxW = box.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    if (textW > 0) box.style.fontSize = (ref * boxW / textW).toFixed(2) + "px";
  }
  let fitTimer;
  window.addEventListener("resize", () => {
    clearTimeout(fitTimer);
    fitTimer = setTimeout(() => {
      fitWordmark();
      window.ScrollTrigger && ScrollTrigger.refresh();
    }, 120);
  });
  document.fonts.ready.then(fitWordmark);
  fitWordmark();

  // If the CDN failed (offline), show the page without motion.
  if (!hasGSAP) {
    document.body.classList.remove("is-loading");
    $(".loader")?.remove();
    initBeforeAfter();
    initStoriesBasic();
    return;
  }

  gsap.registerPlugin(ScrollTrigger, SplitText);
  gsap.defaults({ ease: "expo.out", duration: 1.2 });

  /* ---------------- Smooth scroll ---------------- */
  let lenis = null;
  if (!reduceMotion && typeof window.Lenis !== "undefined") {
    lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 1 });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }

  const scrollToTarget = (target) => {
    if (lenis) lenis.scrollTo(target, { offset: -60, duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) });
    else target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
  };

  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      const target = id === "#top" ? document.body : $(id);
      if (!target) return;
      e.preventDefault();
      closeMenu();
      scrollToTarget(target);
    });
  });

  /* ---------------- Mobile menu ---------------- */
  const burger = $(".burger");
  const menu = $(".mobile-menu");
  let menuOpen = false;
  const menuTl = gsap.timeline({ paused: true })
    .set(menu, { visibility: "visible" })
    .to(menu, { clipPath: "inset(0 0 0% 0)", duration: 0.8, ease: "expo.inOut" })
    .from($$("a", menu), { yPercent: 60, autoAlpha: 0, stagger: 0.06, duration: 0.8 }, "-=0.35");

  function closeMenu() {
    if (!menuOpen) return;
    menuOpen = false;
    burger.setAttribute("aria-expanded", "false");
    menu.setAttribute("aria-hidden", "true");
    menuTl.timeScale(1.6).reverse();
    lenis?.start();
  }
  burger.addEventListener("click", () => {
    if (menuOpen) return closeMenu();
    menuOpen = true;
    burger.setAttribute("aria-expanded", "true");
    menu.setAttribute("aria-hidden", "false");
    menuTl.timeScale(1).play();
    lenis?.stop();
  });

  /* ---------------- Header behaviour ---------------- */
  const header = $(".header");
  ScrollTrigger.create({
    start: "top -40",
    end: "max",
    onUpdate(self) {
      header.classList.toggle("is-scrolled", self.scroll() > 40);
      const hide = self.direction === 1 && self.scroll() > 400 && !menuOpen;
      gsap.to(header, { yPercent: hide ? -110 : 0, duration: 0.6, ease: "power3.out", overwrite: "auto" });
    },
  });

  /* ---------------- Boot after fonts ---------------- */
  document.fonts.ready.then(() => {
    if (reduceMotion) {
      $(".loader").remove();
      document.body.classList.remove("is-loading");
      initBeforeAfter();
      initStories();
      initCounters(true);
      initForm();
      return;
    }
    const heroTl = buildHero();
    runLoader(heroTl);
    initScrollAnimations();
    initProcess();
    initBeforeAfter();
    initCounters(false);
    initStories();
    initMagnetic();
    initForm();
  });

  window.addEventListener("load", () => ScrollTrigger.refresh());

  /* ---------------- Scroll lock during the intro ----------------
     Blocks wheel, touch and keyboard scrolling instead of hiding overflow,
     so the scrollbar never disappears and the layout width never changes. */
  const scrollKeys = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "]);
  const blockScroll = (e) => {
    if (e.type === "keydown" && !scrollKeys.has(e.key)) return;
    e.preventDefault();
  };
  function lockScroll() {
    window.addEventListener("wheel", blockScroll, { passive: false });
    window.addEventListener("touchmove", blockScroll, { passive: false });
    window.addEventListener("keydown", blockScroll);
  }
  function unlockScroll() {
    window.removeEventListener("wheel", blockScroll);
    window.removeEventListener("touchmove", blockScroll);
    window.removeEventListener("keydown", blockScroll);
  }

  /* ---------------- Loader ---------------- */
  function runLoader(heroTl) {
    window.scrollTo(0, 0);
    lockScroll();
    const countEl = $(".js-count");
    const counter = { v: 0 };
    gsap.timeline({
      onComplete() {
        $(".loader").remove();
        document.body.classList.remove("is-loading");
        unlockScroll();
        lenis?.start();
        ScrollTrigger.refresh();
      },
    })
      .to(counter, {
        v: 100, duration: 1.9, ease: "power3.inOut",
        onUpdate: () => (countEl.textContent = Math.round(counter.v)),
      }, 0)
      .to(".loader__bar span", { scaleX: 1, duration: 1.9, ease: "power3.inOut" }, 0)
      .to([".loader__inner", ".loader__bar"], { autoAlpha: 0, y: -24, duration: 0.6, ease: "power2.in" }, "+=0.1")
      .to(".loader__panel", { yPercent: -100, duration: 1.2, ease: "expo.inOut" }, "-=0.15")
      .add(heroTl.play(), "-=0.7");
  }

  /* ---------------- Hero ---------------- */
  function buildHero() {
    // mask each title line
    const inners = $$(".hero__title .line").map((line) => {
      line.classList.add("line-mask");
      line.innerHTML = `<span class="line-inner" style="display:block">${line.innerHTML}</span>`;
      return $(".line-inner", line);
    });

    const tl = gsap.timeline({ paused: true });
    tl.from(".hero__frame", { clipPath: "inset(100% 0% 0% 0% round 22px)", duration: 1.6, ease: "expo.inOut" }, 0)
      .from(".hero__img", { scale: 1.4, duration: 2.2, ease: "expo.out" }, 0.3)
      .from(inners, { yPercent: 115, rotate: 2, stagger: 0.09, duration: 1.3 }, 0.35)
      .from(".hero__eyebrow", { autoAlpha: 0, y: 16 }, 0.5)
      .from(header, { yPercent: -100, autoAlpha: 0, duration: 1 }, 0.6)
      .from([".hero__lede", ".hero__ctas"], { autoAlpha: 0, y: 30, stagger: 0.1 }, 0.8)
      .from(".hero__card", { autoAlpha: 0, x: -40, y: 20, duration: 1.2 }, 1.1)
      .from(".hero__badge", { scale: 0, rotate: -90, duration: 1.4, ease: "back.out(1.6)" }, 1.2);

    // never-ending badge spin
    gsap.to(".hero__badge-ring", { rotation: 360, repeat: -1, duration: 16, ease: "none", transformOrigin: "50% 50%" });

    // Scroll parallax. These must not touch the properties the intro animates
    // (the image's scale, the card's x/y), or the first scroll snaps them back
    // to the intro's start pose. So: the photo drifts via its wrapper, and the
    // card via yPercent, each with explicit start values.
    const heroScroll = { trigger: ".hero", start: "top top", end: "bottom top", scrub: true };
    gsap.fromTo(".hero__parallax", { yPercent: 0 }, { yPercent: 8, ease: "none", scrollTrigger: heroScroll });
    gsap.fromTo(".hero__card", { yPercent: 0 }, { yPercent: -50, ease: "none", scrollTrigger: { ...heroScroll } });
    return tl;
  }

  /* ---------------- Scroll animations ---------------- */
  function initScrollAnimations() {
    // Marquee: endless loop that speeds up with scroll velocity
    const marquee = gsap.to(".marquee__track", { xPercent: -50, repeat: -1, duration: 32, ease: "none" });
    ScrollTrigger.create({
      onUpdate(self) {
        const boost = 1 + Math.min(Math.abs(self.getVelocity()) / 300, 5);
        gsap.timeline({ overwrite: true })
          .to(marquee, { timeScale: boost, duration: 0.2, ease: "power1.out" })
          .to(marquee, { timeScale: 1, duration: 1.2, ease: "power2.out" });
      },
    });

    // Headings: line-by-line masked reveal
    $$(".js-split").forEach((el) => {
      const split = SplitText.create(el, { type: "lines", mask: "lines", linesClass: "split-line" });
      gsap.from(split.lines, {
        yPercent: 110, stagger: 0.1, duration: 1.3,
        scrollTrigger: { trigger: el, start: "top 85%", once: true },
        onComplete: () => split.revert(),
      });
    });

    // Eyebrows
    $$(".eyebrow").forEach((el) => {
      if (el.closest(".hero")) return;
      gsap.from(el, { autoAlpha: 0, x: -20, duration: 1, scrollTrigger: { trigger: el, start: "top 90%", once: true } });
    });

    // Statement: words light up as you scroll
    const statement = $(".js-scrub-words");
    const words = SplitText.create(statement, { type: "words", wordsClass: "word" }).words;
    gsap.to(words, {
      opacity: 1, stagger: 0.1, ease: "none",
      scrollTrigger: { trigger: statement, start: "top 78%", end: "bottom 42%", scrub: 0.6 },
    });

    // Service cards + image reveal
    $$(".service-card").forEach((card, i) => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: card, start: "top 82%", once: true } });
      tl.from(card, { y: 90, autoAlpha: 0, duration: 1.3, delay: i * 0.12 })
        .from($(".service-card__media", card), { clipPath: "inset(0 0 100% 0)", duration: 1.4, ease: "expo.inOut" }, "<")
        .to($("img", card), { scale: 1, duration: 1.8, clearProps: "transform" }, "<0.2")
        .from($$(".tags li", card), { autoAlpha: 0, y: 12, stagger: 0.05, duration: 0.8 }, "-=1");
    });

    // Before/after reveal
    gsap.from(".ba", {
      clipPath: "inset(8% 6% 8% 6% round 40px)", duration: 1.6, ease: "expo.inOut",
      scrollTrigger: { trigger: ".ba", start: "top 80%", once: true },
    });

    // Stats
    gsap.from(".stat", {
      y: 40, autoAlpha: 0, stagger: 0.1, duration: 1.1,
      scrollTrigger: { trigger: ".stats", start: "top 85%", once: true },
    });

    // Home cards: curtain reveal + slow zoom-out
    $$(".home-card").forEach((card) => {
      const media = $(".home-card__media", card);
      gsap.timeline({ scrollTrigger: { trigger: card, start: "top 85%", once: true } })
        .from(media, { clipPath: "inset(100% 0 0 0 round 22px)", duration: 1.5, ease: "expo.inOut" })
        .from($("img", media), { scale: 1.35, duration: 2, clearProps: "transform" }, "<0.1")
        .from($(".home-card__info", card), { autoAlpha: 0, y: 20, duration: 1 }, "-=1.4");
    });

    // CTA parallax
    gsap.fromTo(".cta__bg", { yPercent: -8 }, {
      yPercent: 8, ease: "none",
      scrollTrigger: { trigger: ".cta", start: "top bottom", end: "bottom top", scrub: true },
    });
    gsap.from([".cta__form", ".cta__fine"], {
      y: 40, autoAlpha: 0, stagger: 0.12, duration: 1.2,
      scrollTrigger: { trigger: ".cta__form", start: "top 90%", once: true },
    });

    // Footer wordmark: letters rise
    const word = $(".footer__word");
    word.style.overflow = "hidden";
    word.style.paddingTop = "0.06em";
    const chars = SplitText.create($(".footer__word-inner"), { type: "chars", charsClass: "char" }).chars;
    fitWordmark();
    gsap.from(chars, {
      yPercent: 110, stagger: 0.045, duration: 1.4,
      scrollTrigger: { trigger: word, start: "top 95%", once: true },
    });
  }

  /* ---------------- Process: pinned horizontal scroll ---------------- */
  function initProcess() {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 1025px)", () => {
      const track = $(".process__track");
      const distance = () => track.scrollWidth - (window.innerWidth - track.getBoundingClientRect().left);

      const hScroll = gsap.to(track, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: {
          trigger: ".process",
          start: "top top",
          end: () => "+=" + distance(),
          pin: true,
          scrub: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => gsap.set(".process__progress span", { scaleX: self.progress }),
        },
      });

      // intro text recedes as the first cards slide over it
      gsap.to(".process__intro > :not(.process__progress)", {
        autoAlpha: 0.08, x: -60, stagger: 0.04, ease: "none",
        scrollTrigger: { trigger: ".process", start: "top top", end: () => "+=" + distance() * 0.45, scrub: 1, invalidateOnRefresh: true },
      });

      // inner image parallax tied to the horizontal movement
      $$(".step").forEach((step) => {
        gsap.fromTo($("img", step), { xPercent: -6 }, {
          xPercent: 6, ease: "none",
          scrollTrigger: { trigger: step, containerAnimation: hScroll, start: "left right", end: "right left", scrub: true },
        });
        gsap.from($(".step__text", step).children, {
          y: 30, autoAlpha: 0, stagger: 0.08, duration: 1,
          scrollTrigger: { trigger: step, containerAnimation: hScroll, start: "left 85%", once: true },
        });
      });
    });

    mm.add("(max-width: 1024px)", () => {
      $$(".step").forEach((step) => {
        gsap.from(step, { y: 60, autoAlpha: 0, duration: 1.2, scrollTrigger: { trigger: step, start: "top 85%", once: true } });
      });
    });
  }

  /* ---------------- Before / after slider ---------------- */
  function initBeforeAfter() {
    const ba = $("[data-ba]");
    if (!ba) return;
    const handle = $(".ba__handle", ba);
    const state = { pos: 50 };
    const render = () => {
      ba.style.setProperty("--pos", state.pos + "%");
      handle.setAttribute("aria-valuenow", Math.round(state.pos));
    };
    const setFromX = (clientX) => {
      const r = ba.getBoundingClientRect();
      state.pos = Math.min(98, Math.max(2, ((clientX - r.left) / r.width) * 100));
      render();
    };

    let dragging = false;
    ba.addEventListener("pointerdown", (e) => {
      dragging = true;
      ba.setPointerCapture(e.pointerId);
      if (window.gsap) gsap.killTweensOf(state);
      setFromX(e.clientX);
    });
    ba.addEventListener("pointermove", (e) => dragging && setFromX(e.clientX));
    ba.addEventListener("pointerup", () => (dragging = false));
    ba.addEventListener("pointercancel", () => (dragging = false));
    handle.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      state.pos = Math.min(98, Math.max(2, state.pos + (e.key === "ArrowRight" ? 5 : -5)));
      render();
    });

    // a little "hint" sweep the first time it comes into view
    if (window.gsap && !reduceMotion) {
      state.pos = 88;
      render();
      gsap.timeline({ scrollTrigger: { trigger: ba, start: "top 60%", once: true } })
        .to(state, { pos: 18, duration: 1.4, ease: "power3.inOut", onUpdate: render })
        .to(state, { pos: 50, duration: 1.2, ease: "power3.inOut", onUpdate: render });
    } else render();
  }

  /* ---------------- Counters ---------------- */
  function initCounters(instant) {
    $$(".js-counter").forEach((el) => {
      const to = +el.dataset.to;
      if (instant) return (el.textContent = to);
      const obj = { v: 0 };
      gsap.to(obj, {
        v: to, duration: 2.2, ease: "power3.out",
        onUpdate: () => (el.textContent = Math.round(obj.v).toLocaleString()),
        scrollTrigger: { trigger: el, start: "top 90%", once: true },
      });
    });
  }

  /* ---------------- Testimonials ---------------- */
  function initStories() {
    const stories = $$(".story");
    const idx = $(".js-story-i");
    let current = 0;
    let busy = false;
    let timer;

    const go = (dir) => {
      if (busy) return;
      busy = true;
      const prev = stories[current];
      current = (current + dir + stories.length) % stories.length;
      const next = stories[current];
      idx.textContent = String(current + 1).padStart(2, "0");

      gsap.timeline({ onComplete: () => (busy = false) })
        .to(prev, { autoAlpha: 0, y: -30 * dir, duration: 0.6, ease: "power3.in" })
        .set(prev, { className: "story" })
        .set(next, { className: "story is-active" })
        .fromTo(next, { autoAlpha: 0, y: 40 * dir }, { autoAlpha: 1, y: 0, duration: 1.1 })
        .from($("blockquote", next), { filter: "blur(8px)", duration: 1 }, "<");
    };

    const restart = () => {
      clearInterval(timer);
      timer = setInterval(() => go(1), 7000);
    };
    $$(".stories__btn").forEach((b) => b.addEventListener("click", () => { go(+b.dataset.dir); restart(); }));
    if (!reduceMotion) restart();
  }

  function initStoriesBasic() {
    const stories = $$(".story");
    let current = 0;
    $$(".stories__btn").forEach((b) => b.addEventListener("click", () => {
      stories[current].classList.remove("is-active");
      current = (current + +b.dataset.dir + stories.length) % stories.length;
      stories[current].classList.add("is-active");
      $(".js-story-i").textContent = String(current + 1).padStart(2, "0");
    }));
  }

  /* ---------------- Magnetic buttons ---------------- */
  function initMagnetic() {
    if (!finePointer) return;
    $$(".magnetic").forEach((btn) => {
      const xTo = gsap.quickTo(btn, "x", { duration: 0.6, ease: "power3.out" });
      const yTo = gsap.quickTo(btn, "y", { duration: 0.6, ease: "power3.out" });
      btn.addEventListener("pointermove", (e) => {
        const r = btn.getBoundingClientRect();
        xTo((e.clientX - (r.left + r.width / 2)) * 0.25);
        yTo((e.clientY - (r.top + r.height / 2)) * 0.35);
      });
      btn.addEventListener("pointerleave", () => {
        gsap.to(btn, { x: 0, y: 0, duration: 1, ease: "elastic.out(1, 0.4)" });
      });
    });
  }

  /* ---------------- Form (demo) ---------------- */
  function initForm() {
    const form = $(".cta__form");
    const btnLabel = $(".js-submit span");
    form.addEventListener("submit", () => {
      const input = $("input", form);
      if (!input.value.trim()) {
        input.focus();
        if (!reduceMotion) gsap.fromTo(form, { x: -8 }, { x: 0, duration: 0.6, ease: "elastic.out(1, 0.3)" });
        return;
      }
      btnLabel.textContent = "Thanks, we'll be in touch";
      if (!reduceMotion) gsap.from(btnLabel, { yPercent: 100, autoAlpha: 0, duration: 0.8 });
    });
  }
})();
