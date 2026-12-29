"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  allEntries,
  bulletsFor,
  groupBullets,
  skillHits,
  type Cv,
  type CvEntry,
  type CvSkill,
} from "@rashodkorala/site-content/cv";
import { shortUrl, type SiteLink } from "@rashodkorala/site-content/links";

// Two views of one CV. The overview is a single column a visitor can skim in half a minute:
// featured entries with their bullets folded away, and a short line of skills. The full CV shows
// every entry opened, with the skills, education and certifications in a sidebar.

export type CvView = "overview" | "full";

type Section = {
  title: string;
  entries: CvEntry[];
  /** Which line of an entry is its heading: the company for a job, the name for a project. */
  heading: "org" | "title";
  /** What the folded bullets are called on the overview. */
  bulletsName: string;
  more?: { label: string; href: string };
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

const smallText = "font-sans text-[length:clamp(var(--text-label),0.85vw,0.8125rem)]";
const metaLinkClass =
  "inline-flex items-center gap-1 font-sans text-[length:clamp(var(--text-label),0.88vw,0.8125rem)] text-body-secondary underline decoration-line-hover underline-offset-3 transition-colors hover:text-body";

/** Skills as wrapping pills: on the overview always, on the full CV once its sidebar drops below the entries. */
const pillRules = (scope: string) => `
  ${scope} .cv-skill-list { display: flex; flex-wrap: wrap; gap: var(--fib-8); }
  ${scope} .cv-skill {
    width: auto;
    margin: 0;
    padding: 5px 12px;
    border: 1px solid var(--color-border-subtle);
    border-radius: 999px;
    text-decoration: none;
    line-height: 1.4;
  }
  ${scope} .cv-skill-dot { display: none; }
  ${scope} button.cv-skill { border-color: var(--color-border-strong); color: var(--color-body); }
  ${scope} button.cv-skill[aria-pressed="true"] {
    background: var(--color-heading);
    border-color: var(--color-heading);
    color: var(--color-page);
  }
`;

const ArrowIcon = () => (
  <svg viewBox="0 0 12 12" fill="none" aria-hidden="true" className="h-fib-13 w-fib-13 shrink-0">
    <path d="M2 10L10 2M10 2H4M10 2V8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const ChevronIcon = () => (
  <svg viewBox="0 0 12 12" fill="none" aria-hidden="true" className="cv-fold-chevron h-fib-13 w-fib-13 shrink-0">
    <path d="M2.5 4.5L6 8L9.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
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

function SmallLabel({ as: Tag = "p", children }: { as?: "p" | "h4"; children: React.ReactNode }) {
  return (
    <Tag className="mb-[clamp(var(--fib-8),1vw,var(--fib-13))] font-sans text-[length:var(--text-label)] font-normal uppercase tracking-caps text-[color:var(--color-label)]">
      {children}
    </Tag>
  );
}

function ExternalLink({ href, children, className = "" }: { href: string; children: React.ReactNode; className?: string }) {
  const external = href.startsWith("http");
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className={`${metaLinkClass} ${className}`}
    >
      {children} <ArrowIcon />
    </a>
  );
}

/** Content a visitor opens when they want it. Native, so it works from the keyboard and before the page's script loads. */
function Fold({ label, note, children }: { label: string; note?: string; children: React.ReactNode }) {
  return (
    <details className="cv-fold">
      <summary
        className={`inline-flex cursor-pointer list-none flex-wrap items-center gap-x-fib-8 gap-y-1 py-1 text-body-secondary transition-colors hover:text-heading ${smallText}`}
      >
        <span className="underline decoration-line-hover underline-offset-4">{label}</span>
        <ChevronIcon />
        {note && <span className="text-heading">· {note}</span>}
      </summary>
      {children}
    </details>
  );
}

/** Skill names in a line; each one selects its skill, and a name that is not a skill is plain text. */
function SkillLine({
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
    <p className={`cv-skill-line mb-0 flex flex-wrap items-baseline gap-x-fib-8 gap-y-1 text-[color:var(--color-label)] ${smallText}`}>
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

function SkillGroups({
  cv,
  selected,
  onPick,
}: {
  cv: Cv;
  selected: CvSkill | null;
  onPick: (skill: CvSkill) => void;
}) {
  const entries = allEntries(cv);
  const text = `${smallText} font-normal leading-body`;
  return (
    <>
      {cv.skillGroups.map((group) => (
        <div key={group.label}>
          <SmallLabel>{group.label}</SmallLabel>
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
              return used ? (
                <button
                  key={skill.name}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onPick(skill)}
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
    </>
  );
}

function Education({ items }: { items: Cv["education"] }) {
  return (
    <>
      {items.map((item) => (
        <div key={`${item.degree} ${item.school}`} className="mb-fib-13 last:mb-0">
          <p className="font-sans text-[length:clamp(var(--text-caption),0.9vw,0.875rem)] font-normal leading-sub text-heading">
            {item.degree}
          </p>
          {item.detail && (
            <p className={`${smallText} font-normal leading-sub text-body-secondary`}>{item.detail}</p>
          )}
          <p className="mt-0.5 font-sans text-[length:var(--text-label)] font-normal text-[color:var(--color-label)]">
            {item.school}
          </p>
        </div>
      ))}
    </>
  );
}

/** What a folded entry says about the picked skill, so a match inside it is not missed. */
function foldNote(skill: CvSkill, shownHits: number, shownBullets: number): string {
  // Every bullet matching means the entry as a whole was matched, not each line.
  if (shownHits === 0 || shownHits === shownBullets) return `uses ${skill.name}`;
  return `${skill.name} in ${shownHits} of ${shownBullets}`;
}

function Entry({
  entry,
  section,
  view,
  skills,
  selected,
  onPick,
}: {
  entry: CvEntry;
  section: Section;
  view: CvView;
  skills: CvSkill[];
  selected: CvSkill | null;
  onPick: (skill: CvSkill) => void;
}) {
  const result = selected ? skillHits(entry, selected) : null;
  const hits = result?.bullets ?? null;
  const dimmed = !!result && !result.linked;
  // Linked as a whole entry (no specific bullet): keep every bullet at full strength.
  const emphasise = !!hits && hits.size > 0;
  const bullets = bulletsFor(entry, view);
  const heading = section.heading === "org" && entry.org ? entry.org : entry.title;
  const subheading = heading === entry.title ? entry.org : entry.title;
  const dates = entry.end ? `${entry.start} to ${entry.end}` : entry.start;
  const about = entry.summary || entry.context;

  const details = (
    <div className="pt-[clamp(var(--fib-8),1vw,var(--fib-13))]">
      {entry.languages.length > 0 && (
        <SkillLine names={entry.languages} skills={skills} selected={selected} onPick={onPick} />
      )}
      {groupBullets(bullets).map((group, groupIndex) => (
        <div key={groupIndex} className="mt-fib-21 first:mt-0">
          {group.heading && <SmallLabel as="h4">{group.heading}</SmallLabel>}
          <ul className="max-w-reading list-none space-y-fib-8 p-0">
            {group.bullets.map((bullet, i) => {
              const hit = !!hits && hits.has(bullet);
              return (
                <li
                  key={i}
                  className={`relative pl-fib-21 font-sans text-[length:clamp(var(--text-caption),0.92vw,1.0625rem)] font-normal leading-body transition-colors before:absolute before:left-0 before:content-['–'] ${
                    hit
                      ? "text-heading before:text-heading"
                      : `text-body-secondary before:text-[color:var(--color-label)] ${emphasise ? "opacity-50" : ""}`
                  }`}
                >
                  {bullet.label && <span className="font-medium text-heading">{bullet.label}:</span>} {bullet.text}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
  const hasDetails = bullets.length > 0 || entry.languages.length > 0;

  return (
    <article
      data-cv-hit={result?.linked ? "true" : undefined}
      className={`cv-entry mb-[clamp(var(--fib-21),2.5vw,var(--fib-34))] grid gap-x-[clamp(var(--fib-13),2vw,var(--fib-34))] gap-y-fib-8 border-b sm:[grid-template-columns:clamp(7.5rem,12vw,10rem)_1fr] border-line-subtle pb-[clamp(var(--fib-21),2.5vw,var(--fib-34))] transition-opacity duration-200 last:mb-0 last:border-b-0 last:pb-0 motion-reduce:transition-none ${
        dimmed ? "opacity-30" : ""
      }`}
    >
      {/* Beside the entry where there is room, above its heading on a phone. */}
      <p className="mb-0 font-sans text-[length:var(--text-label)] font-normal leading-relaxed text-[color:var(--color-label)] sm:pt-1">
        <span className="sm:block">{dates}</span>
        {entry.place && (
          <>
            <span className="sm:hidden"> · </span>
            <span className="sm:block">{entry.place}</span>
          </>
        )}
      </p>
      <div className="min-w-0">
        <h3 className="font-poppins text-[length:clamp(1.0625rem,1.5vw,1.625rem)] font-normal leading-tight tracking-h2 text-heading">
          {heading}
        </h3>
        {subheading && (
          <p className="mb-0 mt-0.5 font-sans text-[length:clamp(var(--text-caption),0.95vw,0.9375rem)] font-normal text-body">
            {subheading}
          </p>
        )}
        {about && (
          <p className="mb-0 mt-fib-8 max-w-reading font-sans text-[length:clamp(var(--text-caption),0.95vw,1.0625rem)] font-normal leading-body text-body-secondary">
            {about}
          </p>
        )}
        {(entry.link || (hasDetails && view === "overview")) && (
          <div className="mt-fib-8 flex flex-col items-start gap-0.5">
            {entry.link && <ExternalLink href={entry.link.href}>{entry.link.label}</ExternalLink>}
            {hasDetails && view === "overview" && (
              <Fold
                label={bullets.length > 0 ? `${section.bulletsName} (${bullets.length})` : section.bulletsName}
                note={
                  selected && result?.linked
                    ? foldNote(selected, bullets.filter((bullet) => hits?.has(bullet)).length, bullets.length)
                    : undefined
                }
              >
                {details}
              </Fold>
            )}
          </div>
        )}
        {hasDetails && view === "full" && details}
      </div>
    </article>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function CVContent({ cv, links, view }: { cv: Cv; links: SiteLink[]; view: CvView }) {
  const [selected, setSelected] = useState<CvSkill | null>(null);
  const skills = cv.skillGroups.flatMap((group) => group.skills);
  const overview = view === "overview";

  const sections = (
    [
      { title: "Professional Experience", entries: cv.experience, heading: "org", bulletsName: "Contributions" },
      {
        title: "Selected Projects",
        entries: cv.projects,
        heading: "title",
        bulletsName: "Details",
        more: overview ? { label: "View all projects", href: "/projects" } : undefined,
      },
      { title: "Additional Experience", entries: cv.additionalExperience, heading: "org", bulletsName: "Contributions" },
    ] satisfies Section[]
  )
    .map((section) => ({
      ...section,
      entries: overview ? section.entries.filter((entry) => entry.featured) : section.entries,
    }))
    .filter((section) => section.entries.length > 0);

  /** `scrollToMatch`: where the skills sit below the entries, bring the first match into view. */
  const toggleSkill = (skill: CvSkill, scrollToMatch: boolean) => {
    const next = selected?.name === skill.name ? null : skill;
    setSelected(next);
    if (next && scrollToMatch && window.matchMedia("(max-width: 1200px)").matches) {
      const smooth = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
      requestAnimationFrame(() =>
        document
          .querySelector("[data-cv-hit]")
          ?.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "center" })
      );
    }
  };
  const pick = (skill: CvSkill) => toggleSkill(skill, false);

  const contacts = [
    { text: "hello@rashodkorala.com", href: "mailto:hello@rashodkorala.com" },
    // On the site itself this link goes nowhere new; it matters on the copy people print and pass on.
    ...(overview ? [] : [{ text: "rashodkorala.com", href: "https://rashodkorala.com" }]),
    ...links.map((link) => ({ text: shortUrl(link.url), href: link.url })),
  ];

  const status = selected && (
    <div
      role="status"
      className={`cv-no-print flex flex-wrap items-center justify-between gap-fib-13 border border-line-strong px-fib-21 py-fib-13 text-body-secondary ${smallText}`}
    >
      <span>
        Showing where I&apos;ve used <span className="text-heading">{selected.name}</span>
      </span>
      <span className="flex items-center gap-fib-21">
        {!overview && (
          // Skills sit below the entries on narrow screens — offer a way back.
          <button
            type="button"
            onClick={() => document.getElementById("cv-skills")?.scrollIntoView({ block: "start" })}
            className="underline underline-offset-4 hover:text-heading min-[1201px]:hidden"
          >
            Back to skills
          </button>
        )}
        <button type="button" onClick={() => setSelected(null)} className="underline underline-offset-4 hover:text-heading">
          Clear
        </button>
      </span>
    </div>
  );

  const entrySections = sections.map((section) => (
    <section key={section.title}>
      <SectionHeader title={section.title} />
      {section.entries.map((entry) => (
        <Entry key={entry.id} entry={entry} section={section} view={view} skills={skills} selected={selected} onPick={pick} />
      ))}
      {section.more && (
        <Link href={section.more.href} className={`${metaLinkClass} mt-[clamp(var(--fib-21),2.5vw,var(--fib-34))]`}>
          {section.more.label} <span aria-hidden="true">→</span>
        </Link>
      )}
    </section>
  ));

  const sectionGap = "gap-[clamp(var(--fib-34),4.5vw,3.75rem)]";
  const introClass = "max-w-reading font-sans text-[length:clamp(1rem,1.15vw,1.1875rem)] font-normal leading-body text-body";

  return (
    <>
      <style>{`
        .cv-fold > summary::-webkit-details-marker { display: none; }
        .cv-fold[open] .cv-fold-chevron { transform: rotate(180deg); }
        @media (prefers-reduced-motion: no-preference) {
          .cv-fold { interpolate-size: allow-keywords; }
          .cv-fold-chevron { transition: transform 200ms ease; }
          .cv-fold::details-content {
            block-size: 0;
            overflow: clip;
            opacity: 0;
            transition: block-size 240ms ease, opacity 240ms ease, content-visibility 240ms allow-discrete;
          }
          .cv-fold[open]::details-content { block-size: auto; opacity: 1; }
        }
        ${pillRules(".cv-overview-skills")}
        .cv-overview-skills {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr));
          gap: var(--fib-34) clamp(var(--fib-21), 4vw, var(--fib-55));
          align-items: start;
        }
        /* Full CV: the sidebar drops below the entries under 1200px (sidenav + CV rail). */
        @media (max-width: 1200px) {
          .cv-body-grid  { grid-template-columns: 1fr !important; }
          .cv-main       { order: 1; }
          .cv-sidebar    {
            order: 2;
            border-left: none !important;
            border-top: 1px solid var(--color-border) !important;
            padding-left: 0 !important;
            padding-top: clamp(var(--fib-21), 3vw, 2.5rem) !important;
            margin-left: 0 !important;
            margin-top: clamp(var(--fib-34), 3.5vw, 2.75rem) !important;
            /* Groups side by side where there's room, one per row on phones. */
            display: grid !important;
            grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr));
            gap: var(--fib-34) clamp(var(--fib-21), 4vw, var(--fib-55)) !important;
            align-items: start;
          }
          .cv-sidebar-title, .cv-skill-hint { grid-column: 1 / -1; }
          .cv-sidebar-title > div { margin-bottom: 0 !important; }
          .cv-skill-hint { margin-bottom: 0 !important; }
          ${pillRules(".cv-sidebar")}
        }
        @media print {
          .cv-no-print   { display: none !important; }
          .cv-skill-line button { text-decoration: none !important; }
          .cv-body-grid  { grid-template-columns: 1fr clamp(10rem, 17vw, 13.75rem) !important; }
          .cv-sidebar    {
            order: 2 !important;
            position: static !important;
            flex-direction: column !important;
            border-left: 1px solid var(--color-border) !important;
            border-top: none !important;
            padding-top: 0 !important;
            margin-top: 0 !important;
          }
        }
      `}</style>

      <div className="pb-fib-89 font-sans text-heading">
        <header className="flex flex-wrap items-end justify-between gap-x-fib-34 gap-y-fib-21 pb-[clamp(var(--fib-21),3vw,var(--fib-34))]">
          <div>
            <h1 className="font-poppins text-[length:clamp(2rem,4.2vw,3.75rem)] font-normal leading-none tracking-[-0.025em] text-heading">
              Rashod Korala
            </h1>
            <p className="mb-0 mt-fib-13 font-sans text-[length:clamp(var(--text-caption),1vw,1rem)] text-body-secondary">
              Software Developer <span aria-hidden="true">·</span> St. John&apos;s, NL
            </p>
          </div>

          <div className="flex flex-col items-start gap-1 sm:items-end">
            {contacts.map(({ text, href }) => (
              <ExternalLink key={text} href={href}>
                {text}
              </ExternalLink>
            ))}
            <Link href={overview ? "/cv/full" : "/cv"} className={`cv-no-print ${metaLinkClass} mt-1 text-heading`}>
              {overview ? "Full CV" : "Back to the overview"} <span aria-hidden="true">→</span>
            </Link>
          </div>
        </header>

        <HRule />

        {overview ? (
          <main className={`flex min-w-0 flex-col ${sectionGap}`}>
            <div className="flex flex-col gap-[clamp(var(--fib-21),2.5vw,var(--fib-34))]">
              <p className={`${introClass} mb-0`}>{cv.intro}</p>

              <section aria-label="Technical skills">
                <SmallLabel as="h4">Core Technologies</SmallLabel>
                <SkillLine names={cv.coreSkills} skills={skills} selected={selected} onPick={pick} />
                <div className="mt-fib-8">
                  <Fold label="Explore all technical skills">
                    <p className={`mb-0 mt-fib-13 leading-body text-[color:var(--color-label)] ${smallText}`}>
                      Pick a skill to see where I&apos;ve used it.
                    </p>
                    <div className="cv-overview-skills mt-fib-21">
                      <SkillGroups cv={cv} selected={selected} onPick={pick} />
                    </div>
                  </Fold>
                </div>
              </section>
            </div>

            {status}
            {entrySections}

            {cv.education.length > 0 && (
              <section>
                <SectionHeader title="Education" />
                <Education items={cv.education} />
              </section>
            )}
          </main>
        ) : (
          <div className="cv-body-grid grid [grid-template-columns:1fr_clamp(12rem,19vw,15.5rem)]">
            <aside
              id="cv-skills"
              className="cv-sidebar order-2 ml-[clamp(var(--fib-21),3vw,3rem)] flex flex-col gap-[clamp(var(--fib-34),3vw,2.75rem)] self-start border-l border-line pl-[clamp(var(--fib-21),2vw,var(--fib-34))] min-[1201px]:sticky min-[1201px]:top-fib-21"
            >
              <div className="cv-sidebar-title min-[1201px]:hidden">
                <SectionHeader title="Technical Skills" />
              </div>
              <p className="cv-skill-hint cv-no-print -mb-fib-13 font-sans text-[length:var(--text-label)] leading-body text-[color:var(--color-label)]">
                Pick a highlighted skill, or a language under any entry, to see where I&apos;ve used it.
              </p>
              <SkillGroups cv={cv} selected={selected} onPick={(skill) => toggleSkill(skill, true)} />

              {cv.education.length > 0 && (
                <div>
                  <SmallLabel>Education</SmallLabel>
                  <Education items={cv.education} />
                </div>
              )}
              {cv.certifications.length > 0 && (
                <div>
                  <SmallLabel>Certifications</SmallLabel>
                  {cv.certifications.map((c) => (
                    <div key={c.name} className="mb-fib-13">
                      <p className={`${smallText} font-normal leading-relaxed text-body-secondary`}>{c.name}</p>
                      <p className="font-sans text-[length:var(--text-label)] font-normal text-[color:var(--color-label)]">
                        {c.issuer}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </aside>

            <main className={`cv-main order-1 flex min-w-0 flex-col ${sectionGap}`}>
              {status}
              <p className={introClass}>{cv.profile || cv.intro}</p>
              {entrySections}
            </main>
          </div>
        )}
      </div>
    </>
  );
}
