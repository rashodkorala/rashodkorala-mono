"use client";

import React, { useState } from "react";

// Design: editorial sidebar layout
// Sidebar: narrow fluid column with skills/certs/education
// Main: chronological entries with date column + content column

// ─── Types ────────────────────────────────────────────────────────────────────

/**
 * How a skill links to the entries that show it:
 *   - `match` highlights the specific bullets that mention it (tested against context + bullets);
 *   - `entries` links whole entries by id, for skills used there but not named in a bullet;
 *   - an entry's `languages` link it to the skill of the same name, so languages need neither.
 * Skills that link to nothing render as plain labels.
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
  /** Where to read more: a project page, live site or repository. */
  link?: { href: string; label: string };
  /** Languages written there, each the name of a skill; shown under the entry and clickable. */
  languages?: string[];
  bullets: Bullet[];
}

// ─── Data ─────────────────────────────────────────────────────────────────────

const plain = (...names: string[]): Skill[] => names.map((name) => ({ name }));
const bulletText = (b: Bullet) => (typeof b === "string" ? b : `${b[0]}: ${b[1]}`);

const intro =
  "Software developer with a background in computer science, business administration and product design. Experience building commercial software across web applications, native mobile platforms, cloud infrastructure and connected devices, with a particular interest in applied AI, software architecture and agentic engineering.";

const skills: SkillGroup[] = [
  {
    label: "Languages",
    items: [
      ...plain("TypeScript", "JavaScript", "Python", "Swift", "Kotlin", "Java", "SQL", "C", "Liquid"),
    ],
  },
  {
    label: "Frontend",
    items: [
      { name: "React", entries: ["transcriber", "iceberg", "stockwise"] },
      { name: "Next.js", match: /Next\.js/, entries: ["transcriber", "stockwise"] },
      ...plain("HTML", "CSS", "Tailwind CSS"),
      { name: "SwiftUI", match: /SwiftUI/, entries: ["moov"] },
      { name: "Jetpack Compose", match: /Jetpack Compose/ },
    ],
  },
  {
    label: "Backend",
    items: [
      { name: "Node.js", entries: ["moov", "aetherlabs", "transcript"] },
      { name: "NestJS", match: /NestJS/ },
      { name: "FastAPI", match: /FastAPI/, entries: ["transcriber"] },
      ...plain("REST APIs", "OpenAPI"),
      { name: "Serverless architecture", match: /serverless/i },
    ],
  },
  {
    label: "AI",
    items: [
      { name: "Amazon Bedrock", match: /Bedrock/ },
      { name: "Claude API", match: /Claude API/, entries: ["transcript"] },
      { name: "LangGraph", match: /LangGraph/ },
      { name: "RAG", match: /retrieval/i },
      { name: "ChromaDB", match: /ChromaDB/ },
      { name: "Multilingual embeddings", entries: ["transcriber"] },
      { name: "Structured outputs", match: /structured outputs|schema-validated/i },
      { name: "Model evaluation", match: /automated evaluation|cross-validation/i },
      { name: "Azure Speech", entries: ["transcriber"] },
      { name: "ElevenLabs", entries: ["transcriber"] },
    ],
  },
  {
    label: "Agentic Engineering",
    items: [
      { name: "Agent orchestration", match: /AI coding agents/ },
      { name: "Context engineering" },
      { name: "Specification driven development", match: /specification driven/i },
      ...plain("Claude Code", "Codex"),
    ],
  },
  {
    label: "Databases",
    items: [
      { name: "PostgreSQL", match: /PostgreSQL/ },
      { name: "MySQL", match: /MySQL/ },
      { name: "MongoDB", match: /MongoDB/ },
      { name: "Prisma", entries: ["moov"] },
      { name: "Relational data modelling" },
    ],
  },
  {
    label: "Cloud & DevOps",
    items: [
      { name: "AWS Lambda", match: /Lambda/ },
      { name: "AWS Fargate, RDS, Cognito", entries: ["moov"] },
      { name: "AWS CDK", match: /CDK/ },
      { name: "Docker" },
      { name: "GitHub Actions", match: /GitHub Actions/ },
      { name: "CI/CD", match: /continuous integration|\bCI\b/ },
    ],
  },
  {
    label: "Embedded",
    items: [
      { name: "nRF52840", entries: ["moov"] },
      { name: "ESP32" },
      { name: "Zephyr RTOS", entries: ["moov"] },
      { name: "Bluetooth Low Energy", match: /Bluetooth Low Energy/ },
      { name: "MCUboot", match: /firmware update/i },
      { name: "NFC", match: /\bNFC\b/ },
      { name: "NTAG 424 DNA", match: /NTAG/ },
    ],
  },
  {
    label: "Software Quality",
    items: [
      { name: "Unit testing", match: /unit and contract tests|server tests/ },
      { name: "Integration testing" },
      { name: "Contract testing", match: /contract tests/ },
      { name: "Automated validation", match: /automated validation|automated testing/i },
      { name: "Security auditing", match: /security audit/i },
      ...plain("Git", "Linux"),
    ],
  },
  {
    label: "Product Design",
    items: [
      { name: "Figma", match: /Figma/ },
      ...plain("Wireframing", "Prototyping", "Design systems"),
      { name: "Information architecture", match: /Information architecture/ },
      { name: "Data visualisation", match: /visualisation|charting/i },
      { name: "Accessibility" },
    ],
  },
];

const skillByName = new Map(skills.flatMap((g) => g.items).map((skill) => [skill.name, skill]));

const certs: Cert[] = [
  { name: "Mitacs Innovation Leader",                   issuer: "Mitacs" },
  { name: "Google IT Support Professional Certificate", issuer: "Google" },
  { name: "Meta Front-End Developer Certificate",       issuer: "Meta" },
  { name: "Comprehensive Master Java Developer",        issuer: "IJSE" },
];

const experience: Entry[] = [
  {
    id: "moov",
    date: "Aug 2026 — Nov 2026",
    title: "Software Engineering Intern (Mitacs)",
    org: "MOOV Technologies Inc. · St. John's, NL",
    context: "Connected smart alarm spanning native mobile applications, cloud infrastructure and embedded firmware",
    languages: ["TypeScript", "Swift", "Kotlin", "C", "SQL"],
    bullets: [
      ["Backend architecture", "Redesigned and rebuilt a legacy Express/MySQL backend using NestJS, PostgreSQL and AWS CDK, resolving security audit findings, with 194 unit and contract tests in CI."],
      ["Native application development", "Developed and shipped native iOS and Android applications using SwiftUI and Jetpack Compose, delivering three App Store releases and a Google Play launch."],
      ["Applied AI", "Led the development of MOOV's first commercial AI feature, from feasibility assessment and model selection to production deployment on Amazon Bedrock, incorporating structured outputs, guardrails and automated evaluation."],
      ["Product monetization", "Implemented the MOOV+ subscription platform across iOS, Android and backend services, integrating RevenueCat, entitlement management and subscription lifecycle policies."],
      ["Agentic engineering", "Established a specification driven development framework across five repositories, coordinating AI coding agents through shared system contracts, architectural decisions and automated validation."],
      ["Firmware reliability", "Delivered the company's first wireless firmware update system with automatic rollback, downgrade protection and battery safety checks."],
      ["Alarm architecture", "Designed a layered alarm system using AlarmKit and Bluetooth Low Energy to enforce physical device interaction during the normal alarm dismissal flow."],
      ["Platform capabilities", "Secured Apple's approval for restricted Screen Time entitlements, enabling application blocking during morning and sleep focus sessions."],
      ["Engineering infrastructure", "Established automated testing, continuous integration, deployment approval gates and production monitoring across the backend and mobile applications."],
    ],
  },
  {
    id: "aetherlabs",
    date: "Aug 2024 — Present",
    title: "Founder",
    org: "AetherLabs · aetherlabs.art",
    context: "Digital certificates of authenticity and provenance for physical artworks",
    languages: ["Swift", "Kotlin", "TypeScript", "SQL"],
    bullets: [
      ["Product development", "Designed and developed native iOS and Android applications that connect physical artworks to their digital certificates through NFC technology."],
      ["Cryptographic authentication", "Implemented NTAG 424 DNA authentication using AES-CMAC, so each NFC tap produces a unique signature and copied or replayed links fail verification."],
      ["Backend architecture", "Developed a serverless TypeScript backend on AWS Lambda with PostgreSQL for artwork records and certificate management."],
      ["Business development", "Developed the product through the Propel ICT and Genesis Evolve accelerator programs, and launched a private beta with invited artists."],
    ],
  },
  {
    id: "fyyndfit",
    date: "Mar 2026",
    title: "Product Design Consultant",
    org: "Fyynd Fit · St. John's, NL",
    context: "Fitness application that guides beginners through exercise and structured progression",
    bullets: [
      ["UX research", "Audited the existing application, reviewed competing fitness apps and explored Flutter's charting capabilities, so every proposed data visualisation could be built in time."],
      ["Information architecture", "Redesigned the profile and progress experience, establishing a clearer hierarchy for activity summaries, historical trends and training details."],
      ["Product design", "Took the redesign from early sketches to high fidelity interfaces in Figma, prioritising readability and implementation feasibility."],
      ["Developer collaboration", "Guided the founder and development team through implementation, with the redesigned experience shipping in the app's initial App Store release on March 14, 2026."],
    ],
  },
];

const projects: Entry[] = [
  {
    id: "transcriber",
    date: "Oct — Nov 2026",
    title: "Patient-Physician Transcriber",
    org: "AI medical interpreter prototype · Open source",
    link: { href: "/projects/patient-physician-transcriber", label: "Project page" },
    languages: ["Python", "TypeScript"],
    bullets: [
      "Built a live medical interpreter for patients and physicians who don't share a language: each turn is shown beside its translation and read aloud, and medication doses are checked in both languages before anything is spoken.",
      "Orchestrated the Claude API with LangGraph and retrieval over ChromaDB, kept the physician in control of every flagged mismatch, and backed it with 458 server tests.",
    ],
  },
  {
    id: "transcript",
    date: "Feb 2026",
    title: "Transcript Processing Pipeline",
    org: "AI tool for financial advisers",
    languages: ["TypeScript"],
    bullets: [
      "Built a pipeline with the Claude API that turns meeting transcripts into schema-validated CRM updates, action items and follow-up emails, and sends anything uncertain to a person to check instead of guessing.",
    ],
  },
  {
    id: "iceberg",
    date: "Apr — Dec 2026",
    title: "Iceberg Observatory",
    org: "North Atlantic iceberg map",
    link: { href: "https://iceberg-tracker-web.onrender.com", label: "Live site" },
    languages: ["Python", "TypeScript"],
    bullets: [
      "Built and deployed a full-stack tracker (FastAPI, MongoDB, Next.js, React-Leaflet, Three.js) that maps satellite radar iceberg detections from a scheduled GitHub Actions ingest, with a 3D size viewer and a dashboard.",
      "Moved the data source to Copernicus Marine, seeding 221,024 detections into a 512 MB free tier, and added a CNN that tells icebergs from ships with 0.905 accuracy in cross-validation.",
    ],
  },
  {
    id: "stockwise",
    date: "Oct 2026",
    title: "Stockwise",
    org: "ETF look-through tool · Open source",
    link: { href: "https://github.com/rashodkorala/stockwise", label: "GitHub" },
    languages: ["TypeScript"],
    bullets: [
      "Built a local tool that looks through ETFs, including funds of funds, to the companies they hold, with fund overlap and total portfolio exposure.",
      "Matches securities across iShares holdings files and SEC N-PORT filings by ISIN, CUSIP, ticker and normalised name, reconciling 97.5% of ITOT's weight with VTI's filing.",
    ],
  },
  {
    id: "moov-shopify",
    date: "Mar — Apr 2026",
    title: "MOOV Shopify Storefront",
    org: "Paid client project",
    languages: ["Liquid", "JavaScript", "HTML", "CSS"],
    bullets: [
      "Built a custom Shopify 2.0 theme that merged two legacy websites into one storefront, with a custom product page, live pricing and copy the client edits from Shopify admin.",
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
  const linked = bullets.size > 0 || !!skill.entries?.includes(e.id) || !!e.languages?.includes(skill.name);
  return { linked, bullets };
}

/** The languages written in an entry; each one selects its skill, as picking it in the sidebar does. */
function EntryLanguages({ names, selected, onPick }: { names: string[]; selected: Skill | null; onPick: (skill: Skill) => void }) {
  return (
    <p className="cv-entry-langs mt-fib-8 flex flex-wrap items-baseline gap-x-fib-8 gap-y-1 font-sans text-[length:clamp(var(--text-label),0.85vw,0.8125rem)] text-[color:var(--color-label)]">
      {names.map((name, i) => {
        const skill = skillByName.get(name);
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

function EntryGrid({ entries, skill, onPick }: { entries: Entry[]; skill: Skill | null; onPick: (skill: Skill) => void }) {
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
            {e.languages && <EntryLanguages names={e.languages} selected={skill} onPick={onPick} />}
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
  return allEntries().filter((e) => skillHits(e, skill).linked).length;
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function CVContent() {
  const [selected, setSelected] = useState<Skill | null>(null);

  /** `fromSidebar`: on narrow screens the skills sit below the entries, so bring the first match into view. */
  const toggleSkill = (skill: Skill, fromSidebar: boolean) => {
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
              <SectionHeader title="Technical Skills" />
            </div>
            <p className="cv-skill-hint cv-no-print -mb-fib-13 font-sans text-[length:var(--text-label)] leading-body text-[color:var(--color-label)]">
              Pick a highlighted skill, or a language under any entry, to see where I&apos;ve used it.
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
              {intro}
            </p>

            <section>
              <SectionHeader title="Professional Experience" />
              <EntryGrid entries={experience} skill={selected} onPick={(skill) => toggleSkill(skill, false)} />
            </section>

            <section>
              <SectionHeader title="Selected Projects" />
              <EntryGrid entries={projects} skill={selected} onPick={(skill) => toggleSkill(skill, false)} />
            </section>

            <section>
              <SectionHeader title="Additional Experience" />
              <EntryGrid entries={additionalExperience} skill={selected} onPick={(skill) => toggleSkill(skill, false)} />
            </section>

          </main>
        </div>
      </div>
    </>
  );
}
