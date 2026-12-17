"use client";

import React, { useState } from "react";
import { allEntries, skillHits, type Cv, type CvEntry, type CvSkill } from "@rashodkorala/site-content/cv";
import { shortUrl, type SiteLink } from "@rashodkorala/site-content/links";

// Design: editorial sidebar layout
// Sidebar: narrow fluid column with skills/certs/education
// Main: chronological entries with date column + content column

// ─── Helpers ─────────────────────────────────────────────────────────────────

const metaLinkClass =
  "inline-flex items-center gap-1 font-sans text-[length:clamp(var(--text-label),0.88vw,0.8125rem)] text-body-secondary underline decoration-line-hover underline-offset-3 transition-colors hover:text-body";

const ArrowIcon = () => (
  <svg viewBox="0 0 12 12" fill="none" className="h-fib-13 w-fib-13 shrink-0">
    <path d="M2 10L10 2M10 2H4M10 2V8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

function HRule() {
  return <div className="mb-[clamp(var(--fib-21),2.5vw,var(--fib-34))] h-px bg-line" />;
}

function SectionHeader({ title }: { title: string }) {
  return (
    <div className="mb-[clamp(var(--fib-21),2vw,var(--fib-34))] flex items-center gap-fib-21">
      <h2 className="whitespace-nowrap font-poppins text-h3 font-normal leading-none tracking-h1 text-heading">
        {title}
      </h2>
      <div className="h-px min-w-0 flex-1 bg-line" />
    </div>
  );
}

function SidebarLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-[clamp(var(--fib-8),1vw,var(--fib-13))] font-sans text-[length:var(--text-label)] font-normal uppercase tracking-caps text-[color:var(--color-label)]">
      {children}
    </p>
  );
}

/** The languages written in an entry; each one selects its skill, as picking it in the sidebar does. */
function EntryLanguages({
  names,
  skills,
  selected,
  onPick,
}: {
  names: string[];
  skills: CvSkill[];
  selected: CvSkill | null;
  onPick: (skill: CvSkill) => void;
}) {
  return (
    <p className="cv-entry-langs mt-fib-8 flex flex-wrap items-baseline gap-x-fib-8 gap-y-1 font-sans text-[length:clamp(var(--text-label),0.85vw,0.8125rem)] text-[color:var(--color-label)]">
      {names.map((name, i) => {
        const skill = skills.find((candidate) => candidate.name === name);
        const separator = i > 0 && <span aria-hidden="true">·</span>;
        if (!skill) {
          return (
            <React.Fragment key={name}>
              {separator}
              <span>{name}</span>
            </React.Fragment>
          );
        }
        const active = selected?.name === name;
        return (
          <React.Fragment key={name}>
            {separator}
            <button
              type="button"
              aria-pressed={active}
              onClick={() => onPick(skill)}
              title={`Highlight where I've used ${name}`}
              className={`py-0.5 underline decoration-dotted underline-offset-4 transition-colors ${
                active ? "text-heading decoration-heading" : "text-body-secondary decoration-line-hover hover:text-heading"
              }`}
            >
              {name}
            </button>
          </React.Fragment>
        );
      })}
    </p>
  );
}

function EntryGrid({
  entries,
  skills,
  skill,
  onPick,
}: {
  entries: CvEntry[];
  skills: CvSkill[];
  skill: CvSkill | null;
  onPick: (skill: CvSkill) => void;
}) {
  return (
    <>
      {entries.map((e) => {
        const result = skill ? skillHits(e, skill) : null;
        const hits = result ? result.bullets : null;
        const dimmed = !!result && !result.linked;
        // Linked as a whole entry (no specific bullet): keep every bullet at full strength.
        const emphasise = !!hits && hits.size > 0;
        return (
        <div
          key={e.id}
          data-cv-hit={result?.linked ? "true" : undefined}
          style={{ opacity: dimmed ? 0.3 : 1, transition: "opacity 200ms ease" }}
          className="cv-entry-grid mb-[clamp(var(--fib-21),2.5vw,var(--fib-34))] grid [grid-template-columns:clamp(4.5rem,9vw,6.75rem)_1fr] gap-[clamp(var(--fib-13),2vw,var(--fib-21))] border-b border-line-subtle pb-[clamp(var(--fib-21),2.5vw,var(--fib-34))] last:mb-0 last:border-b-0 last:pb-0"
        >
          <p className="cv-entry-date-col pt-1 font-sans text-[length:var(--text-label)] font-normal leading-relaxed text-[color:var(--color-label)]">
            {e.end ? (
              <>
                {e.start} —<br />
                {e.end}
              </>
            ) : (
              e.start
            )}
          </p>

          <div>
            <p className="mb-0.5 font-poppins text-[length:clamp(0.9375rem,1.4vw,1.625rem)] font-normal leading-tight tracking-h2 text-heading">
              {e.title}
            </p>
            <p className="mb-0 font-sans text-[length:clamp(var(--text-caption),0.85vw,0.8125rem)] font-normal text-body-secondary">
              {e.org}
            </p>
            {e.context && (
              <p className="mb-0 mt-0.5 font-sans text-[length:clamp(var(--text-caption),0.85vw,0.8125rem)] font-normal italic text-[color:var(--color-label)]">
                {e.context}
              </p>
            )}
            {e.link && (
              <a
                href={e.link.href}
                target={e.link.href.startsWith("http") ? "_blank" : undefined}
                rel={e.link.href.startsWith("http") ? "noopener noreferrer" : undefined}
                className={`${metaLinkClass} mt-1`}
              >
                {e.link.label} <ArrowIcon />
              </a>
            )}
            {e.languages.length > 0 && <EntryLanguages names={e.languages} skills={skills} selected={skill} onPick={onPick} />}
            <ul className="mt-[clamp(var(--fib-8),1vw,var(--fib-13))] max-w-reading list-none space-y-fib-8 p-0">
              {e.bullets.map((b, i) => {
                const hit = !!hits && hits.has(b);
                return (
                  <li
                    key={i}
                    className={`relative pl-fib-21 font-sans text-[length:clamp(var(--text-caption),0.92vw,1.0625rem)] font-normal leading-body transition-colors before:absolute before:left-0 before:content-['–'] ${
                      hit
                        ? "text-heading before:text-heading"
                        : `text-body-secondary before:text-[color:var(--color-label)] ${emphasise ? "opacity-50" : ""}`
                    }`}
                  >
                    {b.label && <span className="font-medium text-heading">{b.label}:</span>} {b.text}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
        );
      })}
    </>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function CVContent({ cv, links }: { cv: Cv; links: SiteLink[] }) {
  const [selected, setSelected] = useState<CvSkill | null>(null);
  const skills = cv.skillGroups.flatMap((group) => group.skills);
  const entries = allEntries(cv);
  const sections = [
    { title: "Professional Experience", entries: cv.experience },
    { title: "Selected Projects", entries: cv.projects },
    { title: "Additional Experience", entries: cv.additionalExperience },
  ].filter((section) => section.entries.length > 0);

  /** `fromSidebar`: on narrow screens the skills sit below the entries, so bring the first match into view. */
  const toggleSkill = (skill: CvSkill, fromSidebar: boolean) => {
    const next = selected?.name === skill.name ? null : skill;
    setSelected(next);
    if (next && fromSidebar && window.matchMedia("(max-width: 1200px)").matches) {
      requestAnimationFrame(() =>
        document.querySelector("[data-cv-hit]")?.scrollIntoView({ behavior: "smooth", block: "center" })
      );
    }
  };

  return (
    <>
      <style>{`
        /* CV body grid: sidebar collapses below 1200px (sidenav + CV rail). */
        @media (max-width: 1200px) {
          .cv-body-grid  { grid-template-columns: 1fr !important; }
          .cv-main       { order: 1; }
          .cv-sidebar    {
            order: 2;
            border-left: none !important;
            border-top: 1px solid var(--color-border) !important;
            border-bottom: none !important;
            padding-left: 0 !important;
            padding-top: clamp(var(--fib-21), 3vw, 2.5rem) !important;
            padding-bottom: 0 !important;
            margin-left: 0 !important;
            margin-top: clamp(var(--fib-34), 3.5vw, 2.75rem) !important;
            margin-bottom: 0 !important;
            /* Groups side by side where there's room, one per row on phones. */
            display: grid !important;
            grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr));
            gap: var(--fib-34) clamp(var(--fib-21), 4vw, var(--fib-55)) !important;
            align-items: start;
          }
          .cv-sidebar-title, .cv-skill-hint { grid-column: 1 / -1; }
          .cv-sidebar-title > div { margin-bottom: 0 !important; }
          .cv-skill-hint { margin-bottom: 0 !important; }

          /* Skills become wrapping pills instead of a long one-per-line list. */
          .cv-skill-list { display: flex; flex-wrap: wrap; gap: var(--fib-8); }
          .cv-skill {
            width: auto !important;
            margin: 0 !important;
            padding: 5px 12px;
            border: 1px solid var(--color-border-subtle);
            border-radius: 999px;
            text-decoration: none !important;
            line-height: 1.4 !important;
          }
          .cv-skill-dot { display: none; }
          button.cv-skill { border-color: var(--color-border-strong); color: var(--color-body); }
          button.cv-skill[aria-pressed="true"] {
            background: var(--color-heading);
            border-color: var(--color-heading);
            color: var(--color-page);
          }
        }
        @media (max-width: 640px) {
          .cv-hero-inner      { flex-direction: column !important; align-items: flex-start !important; gap: var(--fib-21) !important; }
          .cv-hero-meta       { text-align: left !important; align-items: flex-start !important; }
        }
        @media (max-width: 480px) {
          .cv-entry-date-col  { display: none !important; }
          .cv-entry-grid      { grid-template-columns: 1fr !important; }
        }
        .cv-hero-name {
          font-size: clamp(2.75rem, 7vw, 8rem);
        }
        @media print {
          .cv-no-print   { display: none !important; }
          .cv-entry-langs button { text-decoration: none !important; }
          .cv-body-grid  { grid-template-columns: 1fr clamp(10rem, 17vw, 13.75rem) !important; }
          .cv-sidebar    {
            order: 2 !important;
            position: static !important;
            flex-direction: column !important;
            border-left: 1px solid var(--color-border) !important;
            border-top: none !important;
            border-bottom: none !important;
            padding-top: 0 !important;
            margin-top: 0 !important;
          }
        }
      `}</style>

      <div className="pb-fib-89 font-sans text-heading">

        <div
          className="cv-hero-inner flex flex-wrap items-end justify-between gap-fib-21 pb-[clamp(var(--fib-21),3vw,var(--fib-55))]"
        >
          <h1 className="cv-hero-name font-poppins font-normal leading-[0.88] tracking-[-0.025em] text-heading">
            Rashod{" "}
            <span className="block pl-[clamp(var(--fib-21),4vw,var(--fib-55))]">
              Korala
            </span>
          </h1>

          <div className="cv-hero-meta flex flex-col items-end gap-1 pb-[clamp(var(--fib-8),0.5vw,var(--fib-13))]">
            {[
              { text: "St. John's, NL", href: null },
              { text: "hello@rashodkorala.com", href: "mailto:hello@rashodkorala.com" },
              { text: "rashodkorala.com", href: "https://rashodkorala.com" },
              ...links.map((link) => ({ text: shortUrl(link.url), href: link.url })),
            ].map(({ text, href }) =>
              href ? (
                <a
                  key={text}
                  href={href}
                  target={href.startsWith("http") ? "_blank" : undefined}
                  rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
                  className={metaLinkClass}
                >
                  {text} <ArrowIcon />
                </a>
              ) : (
                <p
                  key={text}
                  className="font-sans text-[length:clamp(var(--text-label),0.88vw,0.8125rem)] text-body-secondary"
                >
                  {text}
                </p>
              ),
            )}
          </div>
        </div>

        <HRule />

        <div
          className="cv-body-grid grid [grid-template-columns:1fr_clamp(12rem,19vw,15.5rem)]"
        >

          <aside
            id="cv-skills"
            className="cv-sidebar order-2 flex flex-col gap-[clamp(var(--fib-34),3vw,2.75rem)] self-start border-l border-line pl-[clamp(var(--fib-21),2vw,var(--fib-34))] ml-[clamp(var(--fib-21),3vw,3rem)] min-[1201px]:sticky min-[1201px]:top-fib-21"
          >
            <div className="cv-sidebar-title min-[1201px]:hidden">
              <SectionHeader title="Technical Skills" />
            </div>
            <p className="cv-skill-hint cv-no-print -mb-fib-13 font-sans text-[length:var(--text-label)] leading-body text-[color:var(--color-label)]">
              Pick a highlighted skill, or a language under any entry, to see where I&apos;ve used it.
            </p>
            {cv.skillGroups.map((group) => (
              <div key={group.label}>
                <SidebarLabel>{group.label}</SidebarLabel>
                <div className="cv-skill-list">
                {group.skills.map((skill) => {
                  const used = entries.some((entry) => skillHits(entry, skill).linked);
                  const active = selected?.name === skill.name;
                  const label = (
                    <>
                      <span
                        className={`cv-skill-dot mt-[0.6em] size-1 shrink-0 rounded-full ${
                          active ? "bg-heading" : used ? "bg-body-secondary" : "bg-line-strong"
                        }`}
                      />
                      <span className="min-w-0">{skill.name}</span>
                    </>
                  );
                  const text =
                    "font-sans text-[length:clamp(var(--text-label),0.85vw,0.8125rem)] font-normal leading-body";
                  return used ? (
                    <button
                      key={skill.name}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleSkill(skill, true)}
                      title={`Highlight where I've used ${skill.name}`}
                      className={`cv-skill mb-1 flex w-full items-start gap-fib-13 text-left underline decoration-line-hover underline-offset-4 transition-colors ${text} ${
                        active ? "text-heading decoration-heading" : "text-body hover:text-heading"
                      }`}
                    >
                      {label}
                    </button>
                  ) : (
                    <div key={skill.name} className={`cv-skill mb-1 flex items-start gap-fib-13 text-body-secondary ${text}`}>
                      {label}
                    </div>
                  );
                })}
                </div>
              </div>
            ))}

            {cv.education.length > 0 && (
              <div>
                <SidebarLabel>Education</SidebarLabel>
                {cv.education.map((item) => (
                  <div key={`${item.degree} ${item.school}`} className="mb-fib-13 last:mb-0">
                    <p className="font-sans text-[length:clamp(var(--text-caption),0.9vw,0.875rem)] font-normal leading-sub text-heading">
                      {item.degree}
                    </p>
                    {item.detail && (
                      <p className="font-sans text-[length:clamp(var(--text-label),0.85vw,0.8125rem)] font-normal leading-sub text-body-secondary">
                        {item.detail}
                      </p>
                    )}
                    <p className="mt-0.5 font-sans text-[length:var(--text-label)] font-normal text-[color:var(--color-label)]">
                      {item.school}
                    </p>
                  </div>
                ))}
              </div>
            )}
            {cv.certifications.length > 0 && (
              <div>
                <SidebarLabel>Certifications</SidebarLabel>
                {cv.certifications.map((c) => (
                  <div key={c.name} className="mb-fib-13">
                    <p className="font-sans text-[length:clamp(var(--text-label),0.85vw,0.8125rem)] font-normal leading-relaxed text-body-secondary">
                      {c.name}
                    </p>
                    <p className="font-sans text-[length:var(--text-label)] font-normal text-[color:var(--color-label)]">
                      {c.issuer}
                    </p>
                  </div>
                ))}
              </div>
            )}

          </aside>

          <main className="cv-main order-1 flex min-w-0 flex-col gap-[clamp(var(--fib-34),4.5vw,3.75rem)]">
            {selected && (
              <div
                role="status"
                className="cv-no-print flex flex-wrap items-center justify-between gap-fib-13 border border-line-strong px-fib-21 py-fib-13 font-sans text-[length:clamp(var(--text-label),0.85vw,0.8125rem)] text-body-secondary"
              >
                <span>
                  Showing where I&apos;ve used <span className="text-heading">{selected.name}</span>
                </span>
                <span className="flex items-center gap-fib-21">
                  {/* Skills sit below the entries on narrow screens — offer a way back. */}
                  <button
                    type="button"
                    onClick={() => document.getElementById("cv-skills")?.scrollIntoView({ behavior: "smooth", block: "start" })}
                    className="underline underline-offset-4 hover:text-heading min-[1201px]:hidden"
                  >
                    Back to skills
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="underline underline-offset-4 hover:text-heading"
                  >
                    Clear
                  </button>
                </span>
              </div>
            )}

            <p className="max-w-reading font-sans text-[length:clamp(1rem,1.15vw,1.1875rem)] font-normal leading-body text-body">
              {cv.intro}
            </p>

            {sections.map((section) => (
              <section key={section.title}>
                <SectionHeader title={section.title} />
                <EntryGrid
                  entries={section.entries}
                  skills={skills}
                  skill={selected}
                  onPick={(skill) => toggleSkill(skill, false)}
                />
              </section>
            ))}

          </main>
        </div>
      </div>
    </>
  );
}
