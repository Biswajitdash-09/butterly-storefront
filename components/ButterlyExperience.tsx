"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import { TinScene } from "../lib/tinScene";

const RIBBON_PHRASE = "share anywhere with Butterly — ";

function ShoppingBag() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5.5 7.5h13l-1.1 12.2a1.4 1.4 0 0 1-1.4 1.3H8a1.4 1.4 0 0 1-1.4-1.3L5.5 7.5Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M9 8V5.8a3 3 0 0 1 6 0V8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function ButterlyExperience() {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const s2Ref = useRef<HTMLElement>(null);
  const s3Ref = useRef<HTMLElement>(null);
  const s4Ref = useRef<HTMLElement>(null);
  const ribbonTextRef = useRef<SVGTextPathElement>(null);
  const priceRef = useRef<HTMLDivElement>(null);
  const stepperRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLButtonElement>(null);
  const sceneRef = useRef<TinScene | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const topsRef = useRef<number[]>([]);
  const introStartedRef = useRef(false);
  const reducedRef = useRef(false);

  const [quantity, setQuantity] = useState(2);
  const [size, setSize] = useState("300g");
  const [activeThumb, setActiveThumb] = useState(0);
  const [thumbnail, setThumbnail] = useState<string | null>(null);

  const scrollToId = useCallback((id: string) => {
    const target = document.querySelector(id);
    if (!target) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target as HTMLElement, { duration: 1.6 });
    } else {
      target.scrollIntoView({
        behavior: reducedRef.current ? "auto" : "smooth",
        block: "start",
      });
    }
  }, []);

  const playIntro = useCallback(() => {
    if (introStartedRef.current) return;
    introStartedRef.current = true;
    const root = rootRef.current;
    if (!root || reducedRef.current) return;

    const hero = heroRef.current;
    if (hero) {
      const animation = hero.animate(
        [
          { opacity: 0, filter: "blur(24px)" },
          { opacity: 1, filter: "blur(0px)" },
        ],
        { duration: 480, easing: "ease-out", fill: "both" },
      );
      animation.onfinish = () => {
        hero.style.opacity = "1";
        hero.style.filter = "none";
        hero.classList.remove("stagefade");
      };
    }

    root.querySelectorAll<HTMLElement>("[data-intro-fade]").forEach((el) => {
      el.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 450,
        delay: 350,
        easing: "ease-out",
        fill: "both",
      });
    });

    root.querySelectorAll<HTMLElement>(".cookie").forEach((el) => {
      el.animate(
        [
          { opacity: 0, scale: "0.6" },
          { opacity: 1, scale: "1" },
        ],
        {
          duration: 550,
          delay: 700,
          easing: "cubic-bezier(.34,1.56,.64,1)",
          fill: "both",
        },
      );
    });

    const small = window.matchMedia("(max-width: 819px), (max-aspect-ratio: 4/5)").matches;
    const u = small
      ? Math.min(window.innerWidth / 390, window.innerHeight / 844)
      : Math.min(window.innerWidth / 1440, window.innerHeight / 900);
    const rise = 40 * u;

    priceRef.current?.animate(
      [
        { opacity: 0, translate: `0 ${rise}px` },
        { opacity: 1, translate: "0 0" },
      ],
      {
        duration: 500,
        delay: 1150,
        easing: "cubic-bezier(.22,1,.36,1)",
        fill: "both",
      },
    );

    stepperRef.current?.animate(
      [
        { opacity: 0, translate: `0 ${rise}px` },
        { opacity: 1, translate: "0 0" },
      ],
      {
        duration: 500,
        delay: 1250,
        easing: "cubic-bezier(.22,1,.36,1)",
        fill: "both",
      },
    );
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const root = rootRef.current;
    if (!canvas || !root) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    reducedRef.current = reduced;

    const scene = new TinScene(canvas, {
      onReady: (thumb) => {
        if (thumb) setThumbnail(thumb);
        scene.startIntro();
        playIntro();
      },
      onError: () => {
        playIntro();
      },
    });
    scene.setReduced(reduced);
    sceneRef.current = scene;
    void scene.init();

    let lenis: Lenis | null = null;
    if (!reduced) {
      lenis = new Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });
      lenisRef.current = lenis;
    }

    const measure = () => {
      const sections = [heroRef.current, s2Ref.current, s3Ref.current, s4Ref.current];
      topsRef.current = sections.map((section) =>
        section ? section.getBoundingClientRect().top + window.scrollY : 0,
      );
      scene.resize();
    };

    measure();
    requestAnimationFrame(measure);
    window.addEventListener("resize", measure);
    document.fonts.ready.then(measure).catch(() => {});

    const failsafe = window.setTimeout(playIntro, 6000);

    const copyBlocks = Array.from(root.querySelectorAll<HTMLElement>(".copy-block"));
    let observer: IntersectionObserver | null = null;
    if (reduced) {
      copyBlocks.forEach((block) => block.classList.add("is-in"));
    } else {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-in");
            observer?.unobserve(entry.target);
          });
        },
        { threshold: 0.45 },
      );
      copyBlocks.forEach((block) => observer?.observe(block));
    }

    let ribbonLength = 0;
    let ribbonOffset = 0;
    const measureRibbon = () => {
      if (!ribbonTextRef.current) return;
      const total = ribbonTextRef.current.getComputedTextLength();
      if (total > 0) ribbonLength = total / 5;
    };
    document.fonts.ready.then(measureRibbon).catch(() => {});
    measureRibbon();

    const onResize = () => {
      measure();
      measureRibbon();
    };
    window.addEventListener("resize", onResize);

    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      lenis?.raf(now);
      scene.update(dt, window.scrollY, topsRef.current);

      if (!reduced && ribbonTextRef.current && ribbonLength > 0) {
        ribbonOffset = (ribbonOffset - 70 * dt) % ribbonLength;
        if (ribbonOffset < 0) ribbonOffset += ribbonLength;
        ribbonTextRef.current.setAttribute("startOffset", String(ribbonOffset));
      }

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(failsafe);
      window.removeEventListener("resize", measure);
      window.removeEventListener("resize", onResize);
      observer?.disconnect();
      lenis?.destroy();
      scene.dispose();
      sceneRef.current = null;
      lenisRef.current = null;
    };
  }, [playIntro]);

  const changeQuantity = (delta: number) => {
    setQuantity((value) => Math.min(9, Math.max(1, value + delta)));
  };

  const drag = useRef({ active: false, lastX: 0, pointerId: -1 });

  const onHandleDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (reducedRef.current) return;
    drag.current.active = true;
    drag.current.lastX = event.clientX;
    drag.current.pointerId = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    handleRef.current?.classList.add("is-dragging");
  };

  const onHandleMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!drag.current.active) return;
    const dx = event.clientX - drag.current.lastX;
    drag.current.lastX = event.clientX;
    if (dx !== 0) sceneRef.current?.dragBy(dx);
  };

  const onHandleUp = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!drag.current.active) return;
    drag.current.active = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    handleRef.current?.classList.remove("is-dragging");
    sceneRef.current?.endDrag();
  };

  return (
    <div className="butterly" ref={rootRef}>
      <canvas id="gl" ref={canvasRef} aria-hidden="true" />

      <section id="hero" ref={heroRef} className="section stagefade">
        <nav className="nav" aria-label="Main navigation" data-intro-fade>
          <a
            className="brand wordmark"
            href="#hero"
            aria-label="Butterly home"
            onClick={(event) => {
              event.preventDefault();
              scrollToId("#hero");
            }}
          >
            <span className="brand-text">Butterly</span>
            <svg className="brand-swash" viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden="true">
              <path d="M2 11 C60 3 120 2 198 6 C140 5 70 7 6 13 Z" fill="#fff" />
            </svg>
          </a>

          <div className="nav-center">
            <a
              className="nav-pill light"
              href="#s2"
              onClick={(event) => {
                event.preventDefault();
                scrollToId("#s2");
              }}
            >
              Products
            </a>
            <a
              className="nav-pill dark"
              href="#s3"
              onClick={(event) => {
                event.preventDefault();
                scrollToId("#s3");
              }}
            >
              Collection
            </a>
          </div>

          <div className="nav-right">
            <a
              className="shop-pill"
              href="#s4"
              onClick={(event) => {
                event.preventDefault();
                scrollToId("#s4");
              }}
            >
              SHOP
            </a>
            <button className="cart" type="button" aria-label="Shopping bag, 3 items">
              <ShoppingBag />
              <span className="cart-badge">3</span>
            </button>
          </div>
        </nav>

        <h1 className="hero-title" data-intro-fade>
          Not just
          <br />
          butter cookies.
        </h1>

        <div className="cookie c1" aria-hidden="true" />
        <div className="cookie c2" aria-hidden="true" />
        <div className="cookie c3" aria-hidden="true" />
        <div className="cookie c4" aria-hidden="true" />

        <svg className="orbit" viewBox="0 0 900 130" data-intro-fade aria-hidden="true">
          <ellipse
            cx="450"
            cy="65"
            rx="447"
            ry="62"
            fill="none"
            stroke="rgba(255,255,255,.55)"
            strokeWidth="1.6"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        <button
          ref={handleRef}
          className="drag-handle"
          type="button"
          aria-label="Drag to spin the Butterly tin"
          data-intro-fade
          onPointerDown={onHandleDown}
          onPointerMove={onHandleMove}
          onPointerUp={onHandleUp}
          onPointerCancel={onHandleUp}
        >
          <svg viewBox="0 0 20 20" fill="#fff" aria-hidden="true">
            <path d="M7.5 5.5 3 10l4.5 4.5zM12.5 5.5 17 10l-4.5 4.5z" />
          </svg>
        </button>

        <div className="thumbs" data-intro-fade>
          <button
            className={`thumb${activeThumb === 0 ? " is-active" : ""}`}
            type="button"
            aria-label="View tin"
            aria-pressed={activeThumb === 0}
            onClick={() => setActiveThumb(0)}
          >
            {thumbnail ? (
              <span
                className="thumb-model"
                style={{ backgroundImage: `url(${thumbnail})` }}
                aria-hidden="true"
              />
            ) : null}
          </button>
          <button
            className={`thumb${activeThumb === 1 ? " is-active" : ""}`}
            type="button"
            aria-label="View swirl cookie"
            aria-pressed={activeThumb === 1}
            onClick={() => setActiveThumb(1)}
          >
            <span className="thumb-cookie" aria-hidden="true" />
          </button>
        </div>

        <p className="review" data-intro-fade>
          “The perfect balance of buttery crisp and melt-in-your-mouth. These are next level!”
        </p>

        <div className="price disp" ref={priceRef}>
          $18.99
        </div>

        <div className="stepper" ref={stepperRef} aria-label="Quantity">
          <button
            className="step-disc"
            type="button"
            aria-label="Decrease quantity"
            onClick={() => changeQuantity(-1)}
          >
            −
          </button>
          <span className="step-disc value" aria-live="polite">
            {quantity}
          </span>
          <button
            className="step-disc"
            type="button"
            aria-label="Increase quantity"
            onClick={() => changeQuantity(1)}
          >
            +
          </button>
        </div>

        <div className="arrows" data-intro-fade>
          <button
            className="arrow prev"
            type="button"
            aria-label="Spin tin left"
            onClick={() => sceneRef.current?.nudge(-Math.PI / 2)}
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M15 5 8 12l7 7"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <button
            className="arrow next"
            type="button"
            aria-label="Spin tin right"
            onClick={() => sceneRef.current?.nudge(Math.PI / 2)}
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="m9 5 7 7-7 7"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        <div className="sizes" data-intro-fade aria-label="Tin size">
          {["150g", "300g", "500g"].map((option) => (
            <button
              key={option}
              type="button"
              className={`size-chip${option === "150g" ? " white" : ""}${
                size === option ? " is-active" : ""
              }`}
              aria-pressed={size === option}
              onClick={() => setSize(option)}
            >
              {option}
            </button>
          ))}
        </div>

        <a
          className="cta"
          href="#s2"
          data-intro-fade
          onClick={(event) => {
            event.preventDefault();
            scrollToId("#s2");
          }}
        >
          Taste It
        </a>
      </section>

      <section id="s2" ref={s2Ref} className="section">
        <div className="ribbon" aria-hidden="true">
          <svg viewBox="0 0 1440 260" preserveAspectRatio="none">
            <path
              id="ribbon-path"
              d="M-260 70 C 120 30, 380 210, 760 190 S 1300 40, 1700 70"
              fill="none"
              stroke="#F4EFE4"
              strokeWidth="150"
            />
            <text dy="29" fill="#1A4FD6" className="ribbon-text">
              <textPath href="#ribbon-path" ref={ribbonTextRef} startOffset="0">
                {RIBBON_PHRASE.repeat(5)}
              </textPath>
            </text>
          </svg>
        </div>

        <div className="copy-block">
          <h2 className="reveal disp">
            Discover the
            <br />
            crunch in
            <br />
            every bite.
          </h2>
          <p className="reveal">
            Golden, buttery and slow baked in small batches. Butterly cookies bring a little more
            joy to your day. Share them, gift them, or keep them all to yourself.
          </p>
          <button className="pill-btn reveal" type="button" onClick={() => scrollToId("#s3")}>
            Discover
          </button>
        </div>
      </section>

      <section id="s3" ref={s3Ref} className="section">
        <div className="copy-block">
          <h2 className="reveal disp">
            A crumb that
            <br />
            feels different
          </h2>
          <p className="reveal">
            Real butter, a pinch of sea salt and nothing artificial. Every ring, swirl and pretzel
            is piped by hand, then baked until the edges turn golden.
          </p>
          <button className="pill-btn reveal" type="button" onClick={() => scrollToId("#s4")}>
            Find a Store
          </button>
        </div>

        <div className="wave" aria-hidden="true">
          <svg viewBox="0 0 1440 300" preserveAspectRatio="none">
            <path
              d="M-80 150 C 140 60, 330 40, 560 110 S 980 250, 1180 170 S 1420 40, 1540 80"
              fill="none"
              stroke="#F4EFE4"
              strokeWidth="130"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </section>

      <section id="s4" ref={s4Ref} className="section">
        <div className="copy-block">
          <h2 className="reveal disp">
            Designed to
            <br />
            be seen. Not
            <br />
            just eaten.
          </h2>
          <p className="reveal">
            An embossed cobalt tin with gold trim that keeps every cookie crisp, then stays on the
            shelf long after the last crumb is gone.
          </p>
          <a
            className="pill-btn reveal"
            href="#hero"
            onClick={(event) => {
              event.preventDefault();
              scrollToId("#hero");
            }}
          >
            Explore tin
          </a>
        </div>
      </section>

      <footer className="site-footer">made by biswajit dash</footer>
    </div>
  );
}
