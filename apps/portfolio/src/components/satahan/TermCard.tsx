"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { satoshi } from "@/lib/font";

const GAP = 8;
const EDGE = 16;
const HOVER_CLOSE_DELAY = 200;

/**
 * A word with a dotted underline that opens a short definition card: on click or tap, and on hover
 * with a mouse. The card uses the browser's popover, so tapping elsewhere or pressing Escape closes it.
 */
export default function TermCard({
  term,
  title,
  definition,
  href,
  linkLabel,
}: {
  term: string;
  title: ReactNode;
  definition: string;
  href: string;
  linkLabel: string;
}) {
  const id = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const cardRef = useRef<HTMLSpanElement>(null);
  const openedByHover = useRef(false);
  const closeTimer = useRef<number | undefined>(undefined);

  // The card sits in the top layer, so place it under the word (or above, near the bottom edge).
  const place = () => {
    const trigger = triggerRef.current;
    const card = cardRef.current;
    if (!trigger || !card) return;
    const t = trigger.getBoundingClientRect();
    const c = card.getBoundingClientRect();
    const left = Math.max(EDGE, Math.min(t.left, window.innerWidth - c.width - EDGE));
    const below = t.bottom + GAP;
    const top = below + c.height > window.innerHeight - EDGE ? t.top - GAP - c.height : below;
    card.style.left = `${left}px`;
    card.style.top = `${Math.max(EDGE, top)}px`;
  };

  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    const onToggle = (e: Event) => {
      if ((e as ToggleEvent).newState === "open") {
        place();
        window.addEventListener("scroll", place, { passive: true });
        window.addEventListener("resize", place);
      } else {
        openedByHover.current = false;
        window.removeEventListener("scroll", place);
        window.removeEventListener("resize", place);
      }
    };
    card.addEventListener("toggle", onToggle);
    return () => {
      card.removeEventListener("toggle", onToggle);
      window.removeEventListener("scroll", place);
      window.removeEventListener("resize", place);
      window.clearTimeout(closeTimer.current);
    };
  }, []);

  const isOpen = () => !!cardRef.current?.matches(":popover-open");

  const hoverOpen = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    window.clearTimeout(closeTimer.current);
    if (!isOpen()) {
      openedByHover.current = true;
      cardRef.current?.showPopover();
    }
  };

  // Only a card the hover opened closes when the mouse leaves; a clicked one stays until dismissed.
  const hoverClose = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !openedByHover.current) return;
    closeTimer.current = window.setTimeout(() => cardRef.current?.hidePopover(), HOVER_CLOSE_DELAY);
  };

  return (
    <>
      <style>{`
        .term-trigger { font:inherit; color:inherit; background:none; border:0; padding:0; cursor:pointer;
          text-decoration:underline dotted; text-decoration-thickness:1px; text-underline-offset:3px;
          text-decoration-color:var(--color-label); transition:color .15s, text-decoration-color .15s; }
        .term-trigger:hover, .term-trigger:has(+ :popover-open) { color:var(--color-heading); text-decoration-color:var(--color-heading); }
        .term-trigger:focus-visible { outline:1px solid var(--color-heading); outline-offset:2px; }
        /* The raised surface is a translucent tint in the light theme, so lay it over the page colour. */
        .term-card { position:fixed; inset:auto; margin:0; width:min(18rem, calc(100vw - ${EDGE * 2}px));
          padding:14px 16px; border:1px solid var(--color-border-strong); background:linear-gradient(var(--color-surface-raised), var(--color-surface-raised)), var(--color-page);
          color:var(--color-body); font-family:${satoshi}; font-size:14px; line-height:1.55;
          box-shadow:0 12px 32px -16px rgba(0,0,0,0.45); }
        .term-card-title { display:block; margin:0 0 6px; font-size:12px; letter-spacing:0.1em; text-transform:uppercase; color:var(--color-label); }
        .term-card-text { display:block; }
        .term-card a { display:inline-flex; align-items:center; gap:4px; margin-top:10px; color:var(--color-heading);
          text-decoration:underline; text-underline-offset:4px; text-decoration-color:var(--color-link-underline); }
        .term-card a:hover { text-decoration-color:var(--color-heading); }
      `}</style>
      <button
        ref={triggerRef}
        type="button"
        className="term-trigger"
        popoverTarget={id}
        popoverTargetAction="show"
        // A click keeps the card open, even one that hovering has already opened.
        onClick={() => {
          openedByHover.current = false;
          window.clearTimeout(closeTimer.current);
        }}
        onPointerEnter={hoverOpen}
        onPointerLeave={hoverClose}
      >
        {term}
      </button>
      {/* Spans, not divs: the card sits inside the sentence's paragraph. */}
      <span
        ref={cardRef}
        id={id}
        popover="auto"
        role="dialog"
        aria-label={term}
        className="term-card"
        onPointerEnter={(e) => e.pointerType === "mouse" && window.clearTimeout(closeTimer.current)}
        onPointerLeave={hoverClose}
      >
        <span className="term-card-title">{title}</span>
        <span className="term-card-text">{definition}</span>
        <a href={href} target="_blank" rel="noopener noreferrer">
          {linkLabel}
          <svg viewBox="0 0 12 12" fill="none" width="12" height="12" aria-hidden="true">
            <path d="M2 10L10 2M10 2H4M10 2V8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </a>
      </span>
    </>
  );
}
