"use client";

import React, { useState } from "react";

// Design: editorial sidebar layout
// Sidebar: narrow fluid column with skills/certs/education
// Main: chronological entries with date column + content column

// ─── Types ────────────────────────────────────────────────────────────────────

/**
 * How a skill links to the entries that show it:
 *   - `match` highlights the specific bullets that mention it (tested against context + bullets);
 *   - `entries` links whole entries by id, for skills used there but not named in a bullet.
 * Skills with neither (or that link to nothing) render as plain labels.
 */
interface Skill      { name: string; match?: RegExp; entries?: string[]; }
interface SkillGroup { label: string; items: Skill[]; }
interface Cert       { name: string; issuer: string; }
/** A plain line, or a [label, text] pair whose label leads in bold, as on the printed resume. */
type Bullet = string | readonly [label: string, text: string];
interface Entry {
  id: string;
  date: string;
  title: string;
  /** Company / client, plus any qualifier ("Paid client project", location…). */
  org: string;
  /** One-line context in italics under the org (what the product is). */
  context?: string;
  bullets: Bullet[];
}

// ─── Data ─────────────────────────────────────────────────────────────────────

const plain = (...names: string[]): Skill[] => names.map((name) => ({ name }));
const bulletText = (b: Bullet) => (typeof b === "string" ? b : `${b[0]}: ${b[1]}`);

const skills: SkillGroup[] = [
  {
    label: "Languages",
    items: [
      ...plain("TypeScript", "JavaScript"),
      { name: "Python", entries: ["transcriber"] },
      { name: "Swift", entries: ["moov", "aetherlabs"] },
      { name: "Kotlin", entries: ["moov", "aetherlabs"] },
      ...plain("Java", "SQL", "C"),
    ],
  },
  {
    label: "Frameworks",
    items: [
      { name: "NestJS", match: /NestJS/ },
      { name: "Node.js" },
      { name: "FastAPI", entries: ["transcriber"] },
      ...plain("REST APIs", "OpenAPI", "React", "Next.js"),
      { name: "SwiftUI", match: /SwiftUI/, entries: ["moov"] },
      { name: "Jetpack Compose", entries: ["moov"] },
      { name: "AlarmKit", match: /AlarmKit/ },
      { name: "RevenueCat", match: /RevenueCat/ },
    ],
  },
  {
    label: "Cloud & AI",
    items: [
      { name: "AWS (Lambda, Fargate, RDS, Cognito, CDK)", match: /\bAWS\b/ },
      { name: "PostgreSQL", match: /PostgreSQL/ },
      { name: "MySQL", match: /MySQL/ },
      { name: "Amazon Bedrock", match: /Bedrock/ },
      { name: "Claude API", entries: ["transcriber", "transcript"] },
      { name: "LangGraph", entries: ["transcriber"] },
      { name: "Speech (Azure, ElevenLabs)", entries: ["transcriber"] },
      { name: "AI coding agents", match: /AI coding agents/ },
    ],
  },
  {
    label: "Embedded",
    items: [
      { name: "nRF52840", entries: ["moov"] },
      { name: "Zephyr RTOS", entries: ["moov"] },
      { name: "Bluetooth Low Energy", entries: ["moov"] },
      { name: "Wireless firmware updates", match: /firmware update/i },
      { name: "NFC (NTAG 424 DNA)", match: /\bNFC\b|NTAG/ },
      { name: "ESP32" },
    ],
  },
  {
    label: "Testing & Tools",
    items: [
      { name: "Jest" },
      { name: "Contract testing", match: /contract tests/ },
      { name: "Automated testing", match: /\btests\b/ },
      { name: "GitHub Actions & CI", match: /\bCI\b/ },
      { name: "Spec-driven development", match: /specification driven/i },
      { name: "Security", match: /secur|cryptograph|cloned/i },
      ...plain("Docker", "Git", "Linux"),
    ],
  },
];

const certs: Cert[] = [
  { name: "Mitacs Innovation Leader",                   issuer: "Mitacs" },
  { name: "Google IT Support Professional Certificate", issuer: "Google" },
  { name: "Meta Front-End Developer Certificate",       issuer: "Meta" },
  { name: "Comprehensive Master Java Developer",        issuer: "IJSE" },
  { name: "AWS Cloud Practitioner",                     issuer: "Amazon · In progress" },
];

const experience: Entry[] = [
  {
    id: "moov",
    date: "Aug 2026 — Nov 2026",
    title: "Software Engineering Intern (Mitacs)",
    org: "MOOV Technologies Inc. · St. John's, NL",
    context: "Connected smart alarm: device firmware, iPhone and Android apps, and cloud backend",
    bullets: [
      ["Backend modernization", "Rebuilt a legacy Express/MySQL backend using NestJS, PostgreSQL and AWS CDK, resolving security audit findings, with 194 unit and contract tests in CI."],
      ["Native mobile development", "Developed and shipped native iOS and Android applications using Swift and Kotlin, delivering three App Store releases and a Google Play launch."],
      ["Applied AI", "Took an AI routine builder from business concept to production, integrating Amazon Bedrock with structured outputs, model guardrails and automated evaluation."],
      ["Product monetization", "Implemented the MOOV+ subscription platform across iOS, Android and backend services, integrating RevenueCat, billing and entitlement management."],
      ["Agentic engineering", "Designed a specification driven workflow for AI coding agents across five repositories, incorporating shared system contracts, architectural decisions and automated validation."],
      ["Firmware reliability", "Delivered the company's first wireless firmware update system with automatic rollback, downgrade protection and battery safety checks."],
      ["Alarm reliability", "Worked around iOS limits with AlarmKit and layered fallback alarms, so only the physical device can stop the alarm."],
      ["Platform access", "Won Apple's approval for restricted Screen Time access, used to block distracting apps during morning and sleep focus."],
    ],
  },
  {
    id: "aetherlabs",
    date: "Aug 2024 — Present",
    title: "Founder",
    org: "AetherLabs · aetherlabs.art · Propel ICT & Genesis Evolve accelerators",
    context: "Proof of authenticity for physical artwork",
    bullets: [
      ["Mobile apps", "Built iOS (SwiftUI) and Android (Kotlin) apps that verify a physical artwork with a single tap on its NFC tag."],
      ["Anti-counterfeiting", "Implemented cryptographic chip authentication (NTAG 424 DNA, AES-CMAC) that rejects cloned or fake chips, creating a secure provenance record."],
      ["Serverless backend", "Built a serverless TypeScript backend on AWS Lambda with a PostgreSQL database."],
    ],
  },
];

const projects: Entry[] = [
  {
    id: "transcriber",
    date: "Oct — Nov 2026",
    title: "Patient-Physician Transcriber",
    org: "AI medical interpreter prototype · Open source",
    context: "Live interpretation for patients and physicians who don't share a language",
    bullets: [
      "Built a live medical interpreter prototype in English with Canadian French, Punjabi or Tamil: each person speaks in turn, a shared screen shows what they said beside the translation, and the translation is read aloud.",
      "Made the software check medication doses and frequencies in both languages before anything is spoken, pausing playback until the physician confirms a mismatch.",
      "Produced a clinical note linked to the conversation, a summary in the patient's language, and a record that shows whether anything was changed, validated with 458 server tests.",
    ],
  },
  {
    id: "transcript",
    date: "Feb 2026",
    title: "Transcript Processing Pipeline",
    org: "AI tool for financial advisers · Open source",
    bullets: [
      "Built a pipeline that turns meeting transcripts into schema-validated CRM updates, action items, and follow-up emails, and sends anything uncertain to a person to check instead of guessing.",
    ],
  },
  {
    id: "moov-shopify",
    date: "Mar — Apr 2026",
    title: "MOOV Shopify Storefront",
    org: "Paid client project",
    bullets: [
      "Built a custom Shopify 2.0 theme that merged two legacy websites into one storefront, with a custom product page and live pricing.",
      "Made all site copy editable from Shopify admin, so the client can update content without a developer.",
    ],
  },
  {
    id: "fyyndfit",
    date: "Jan 2026",
    title: "Fyyndfit",
    org: "Dashboard & UI Design",
    bullets: [
      "Redesigned the progress dashboard of an AI fitness app so non-technical users could read their results at a glance.",
    ],
  },
];

const additionalExperience: Entry[] = [
  {
    id: "ls-travel-retail",
    date: "Jun 2022 — Jun 2026",
    title: "Sales Associate & Technical Support",
    org: "LS Travel Retail · St. John's, NL",
    bullets: [
      ["Team collaboration", "Coordinated with colleagues and management across three stores to maintain efficient operations and meet customer needs during peak hours."],
      ["Communication and training", "Trained 10 employees on retail systems, explaining technical processes clearly and adapting to different learning needs."],
      ["Technical troubleshooting", "Collaborated with corporate IT and store teams to diagnose system issues, implement solutions and learn new operational procedures."],
    ],
  },
];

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

/**
 * How `e` relates to the selected skill: `linked` if it shows the skill at all, and which
 * bullets to emphasise (only those that name it — a whole-entry link emphasises none).
 */
function skillHits(e: Entry, skill: Skill): { linked: boolean; bullets: Set<Bullet> } {
  const bullets = new Set(skill.match ? e.bullets.filter((b) => skill.match!.test(bulletText(b))) : []);
  const inContext = !!skill.match && skill.match.test(`${e.context ?? ""} ${e.org}`);
  // A match only in the context line (e.g. "device firmware") counts for the whole entry.
  if (!bullets.size && inContext) e.bullets.forEach((b) => bullets.add(b));
  const linked = bullets.size > 0 || !!skill.entries?.includes(e.id);
  return { linked, bullets };
}

function EntryGrid({ entries, skill }: { entries: Entry[]; skill: Skill | null }) {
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
            {e.date.includes("—") ? (
              <>
                {e.date.split("—")[0].trim()} —<br />
                {e.date.split("—")[1].trim()}
              </>
            ) : (
              e.date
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
            <ul className="mt-[clamp(var(--fib-8),1vw,var(--fib-13))] max-w-reading list-none space-y-fib-8 p-0">
              {e.bullets.map((b) => {
                const hit = !!hits && hits.has(b);
                return (
                  <li
                    key={bulletText(b)}
                    className={`relative pl-fib-21 font-sans text-[length:clamp(var(--text-caption),0.92vw,1.0625rem)] font-normal leading-body transition-colors before:absolute before:left-0 before:content-['–'] ${
                      hit
                        ? "text-heading before:text-heading"
                        : `text-body-secondary before:text-[color:var(--color-label)] ${emphasise ? "opacity-50" : ""}`
                    }`}
                  >
                    {typeof b === "string" ? (
                      b
                    ) : (
                      <>
                        <span className="font-medium text-heading">{b[0]}:</span> {b[1]}
                      </>
                    )}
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

const allEntries = () => [...experience, ...projects, ...additionalExperience];

function hitCount(skill: Skill): number {
  if (!skill.match && !skill.entries?.length) return 0;
  return allEntries().filter((e) => skillHits(e, skill).linked).length;
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function CVContent() {
  const [selected, setSelected] = useState<Skill | null>(null);

  const toggleSkill = (skill: Skill) => {
    const next = selected?.name === skill.name ? null : skill;
    setSelected(next);
    // On narrow screens the skills sit below the entries — bring the first match into view.
    if (next && window.matchMedia("(max-width: 1200px)").matches) {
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
              { text: "github.com/rashodkorala", href: "https://github.com/rashodkorala" },
              { text: "linkedin.com/in/rashodk", href: "https://linkedin.com/in/rashodk" },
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
              <SectionHeader title="Skills" />
            </div>
            <p className="cv-skill-hint cv-no-print -mb-fib-13 font-sans text-[length:var(--text-label)] leading-body text-[color:var(--color-label)]">
              Pick a highlighted skill to see where I&apos;ve used it.
            </p>
            {skills.map((group) => (
              <div key={group.label}>
                <SidebarLabel>{group.label}</SidebarLabel>
                <div className="cv-skill-list">
                {group.items.map((skill) => {
                  const count = hitCount(skill);
                  const active = selected?.name === skill.name;
                  const label = (
                    <>
                      <span
                        className={`cv-skill-dot mt-[0.6em] size-1 shrink-0 rounded-full ${
                          active ? "bg-heading" : count ? "bg-body-secondary" : "bg-line-strong"
                        }`}
                      />
                      <span className="min-w-0">{skill.name}</span>
                    </>
                  );
                  const text =
                    "font-sans text-[length:clamp(var(--text-label),0.85vw,0.8125rem)] font-normal leading-body";
                  return count ? (
                    <button
                      key={skill.name}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleSkill(skill)}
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

            <div>
              <SidebarLabel>Certifications</SidebarLabel>
              {certs.map((c) => (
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

            <div>
              <SidebarLabel>Education</SidebarLabel>
              <p className="font-sans text-[length:clamp(var(--text-caption),0.9vw,0.875rem)] font-normal leading-sub text-heading">
                Bachelor of Science in Computer Science
              </p>
              <p className="font-sans text-[length:clamp(var(--text-label),0.85vw,0.8125rem)] font-normal leading-sub text-body-secondary">
                Minor in Business Administration
              </p>
              <p className="mt-0.5 font-sans text-[length:var(--text-label)] font-normal text-[color:var(--color-label)]">
                Memorial University of Newfoundland · Graduated Winter 2025
              </p>
            </div>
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

            <section>
              <SectionHeader title="Experience" />
              <EntryGrid entries={experience} skill={selected} />
            </section>

            <section>
              <SectionHeader title="Projects" />
              <EntryGrid entries={projects} skill={selected} />
            </section>

            <section>
              <SectionHeader title="Additional Experience" />
              <EntryGrid entries={additionalExperience} skill={selected} />
            </section>

          </main>
        </div>
      </div>
    </>
  );
}
