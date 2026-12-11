"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { MediaImage } from "@rashodkorala/image";

/** Narrower than this (width / height) counts as a phone screenshot and gets rounded corners. */
const PHONE_RATIO = 0.75;

/**
 * Project photos in one sideways-scrolling row.
 * Wide screens: every photo at one shared height and its own shape, the row running off the right edge of the page.
 * Phones (900px and below): one photo per swipe at the full screen width, with a "1 / 3" counter.
 */
export default function ProjectFilmstrip({
  images,
  title,
  label,
  onOpen,
}: {
  images: string[];
  title: string;
  label: React.CSSProperties;
  onOpen: (index: number) => void;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const [bleed, setBleed] = useState({ start: 0, end: 0 });
  const [ratios, setRatios] = useState<(number | null)[]>(() => images.map(() => null));
  const [edge, setEdge] = useState({ start: true, end: images.length < 2 });
  const [current, setCurrent] = useState(0);

  // How far the content column sits from the page pane's edges, so the row can run to them.
  useLayoutEffect(() => {
    const el = wrap.current;
    const pane = el?.closest("[data-page-scroll]");
    if (!el || !pane) return;
    const measure = () => {
      const box = el.getBoundingClientRect();
      const p = pane.getBoundingClientRect();
      setBleed({ start: Math.max(0, box.left - p.left), end: Math.max(0, p.left + pane.clientWidth - box.right) });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(pane);
    return () => observer.disconnect();
  }, []);

  const update = useCallback(() => {
    const el = strip.current;
    if (!el) return;
    const start = el.scrollLeft < 4;
    const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    setEdge((e) => (e.start === start && e.end === end ? e : { start, end }));
    setCurrent(Math.round(el.scrollLeft / el.clientWidth));
  }, []);

  const measured = useCallback(
    (index: number, img: HTMLImageElement) => {
      if (!img.naturalWidth || !img.naturalHeight) return;
      const ratio = img.naturalWidth / img.naturalHeight;
      setRatios((r) => (r[index] === ratio ? r : r.map((v, i) => (i === index ? ratio : v))));
      update();
    },
    [update],
  );

  // Images that finished loading before hydration never fire onLoad.
  useEffect(() => {
    strip.current?.querySelectorAll("img").forEach((img, i) => {
      if (img.complete) measured(i, img);
    });
  }, [measured]);

  const step = (dir: 1 | -1) => {
    const el = strip.current;
    if (!el) return;
    // A phone slide is the whole strip width; on wide screens move most of a screen and let snapping settle.
    const phone = el.firstElementChild?.clientWidth === el.clientWidth;
    el.scrollBy({ left: dir * el.clientWidth * (phone ? 1 : 0.7), behavior: "smooth" });
  };

  const arrow = (dir: 1 | -1, disabled: boolean) => (
    <button
      type="button"
      className="pf-arrow"
      onClick={() => step(dir)}
      disabled={disabled}
      aria-label={dir === 1 ? "Next photos" : "Previous photos"}
    >
      <svg viewBox="0 0 16 16" width="14" height="14" fill="none" style={{ transform: dir === 1 ? "none" : "scaleX(-1)" }} aria-hidden>
        <path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );

  return (
    <div ref={wrap} style={{ ["--pf-bleed-start" as string]: `${bleed.start}px`, ["--pf-bleed-end" as string]: `${bleed.end}px` }}>
      <style>{`
        .pf-strip {
          --pf-h: clamp(340px, 62vh, 600px);
          display: flex; gap: 10px; overflow-x: auto; scroll-snap-type: x mandatory;
          height: var(--pf-h);
          margin-right: calc(-1 * var(--pf-bleed-end));
          padding-right: var(--pf-bleed-end);
          scrollbar-width: none;
        }
        .pf-strip::-webkit-scrollbar { display: none; }
        .pf-cell { flex: none; height: 100%; scroll-snap-align: start; }
        .pf-slide {
          display: block; height: 100%; padding: 0; border: 0; margin: 0; cursor: zoom-in;
          position: relative; overflow: hidden; border-radius: 2px;
          background: var(--color-surface); transition: opacity 0.2s;
        }
        .pf-slide[data-phone] { border-radius: 22px; }
        .pf-slide:hover { opacity: 0.92; }
        .pf-slide:focus-visible { outline: 2px solid var(--color-heading); outline-offset: -2px; }
        .pf-slide img { display: block; height: 100%; width: auto; }
        .pf-arrow {
          width: 40px; height: 40px; display: grid; place-items: center; cursor: pointer;
          border: 1px solid var(--color-border-strong); background: transparent; color: var(--color-heading);
          transition: background 0.2s, color 0.2s;
        }
        .pf-arrow:hover:not(:disabled) { background: var(--color-heading); color: var(--color-page); }
        .pf-arrow:disabled { opacity: 0.3; cursor: default; }
        .pf-count-one { display: none; }
        @media (max-width: 900px) {
          .pf-strip {
            height: auto; align-items: flex-start; gap: 0; padding-right: 0;
            margin-left: calc(-1 * var(--pf-bleed-start));
          }
          .pf-cell { width: 100%; height: auto; display: flex; justify-content: center; scroll-snap-align: center; scroll-snap-stop: always; }
          .pf-slide { height: auto; max-width: 100%; }
          .pf-slide img { width: auto; height: auto; max-width: 100%; max-height: var(--pf-h); }
          .pf-count-all { display: none; }
          .pf-count-one { display: inline; }
        }
      `}</style>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, marginBottom: "clamp(16px, 1.8vw, 24px)" }}>
        <p style={{ ...label, marginBottom: 0 }}>
          Project photos
          <span className="pf-count-all" style={{ marginLeft: 8, color: "var(--color-body-tertiary)" }}>
            {images.length}
          </span>
          <span className="pf-count-one" style={{ marginLeft: 8, color: "var(--color-body-tertiary)" }} aria-live="polite">
            {Math.min(current, images.length - 1) + 1} / {images.length}
          </span>
        </p>
        {images.length > 1 && (
          <div style={{ display: "flex", gap: 6 }}>
            {arrow(-1, edge.start)}
            {arrow(1, edge.end)}
          </div>
        )}
      </div>

      <div ref={strip} className="pf-strip" onScroll={update} role="region" aria-label={`${title} photos`}>
        {images.map((src, i) => {
          const ratio = ratios[i];
          return (
            <div key={`${src}-${i}`} className="pf-cell">
              <button
                type="button"
                className="pf-slide"
                data-phone={ratio !== null && ratio < PHONE_RATIO ? "" : undefined}
                onClick={() => onOpen(i)}
                aria-label={`Open photo ${i + 1} of ${images.length} in full screen`}
              >
                <MediaImage
                  src={src}
                  alt={`${title} photo ${i + 1}`}
                  sizes="(max-width: 900px) 100vw, 75vw"
                  onLoad={(e) => measured(i, e.currentTarget)}
                />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
