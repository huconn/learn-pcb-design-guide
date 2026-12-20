/**
 * Single source of truth for site version + release history.
 *
 * Format follows Keep a Changelog (https://keepachangelog.com/) with SemVer
 * (https://semver.org/) — pre-1.0 so the rule of thumb is:
 *   0.minor.patch
 *   - minor bumped when a new topic ships or major UX change
 *   - patch bumped for bug fixes / image swaps / wording
 *
 * Mirror of CHANGELOG.md at the project root.
 */

export type Release = {
  version: string;
  date: string;       // ISO yyyy-mm-dd
  added?: string[];
  changed?: string[];
  fixed?: string[];
  notes?: string;
};

export const RELEASES: Release[] = [
  {
    version: '0.7.0',
    date: '2026-12-20',
    notes: 'Dark mode.',
    added: [
      'Dark mode — follows the OS setting by default, with a toggle in the sidebar (and mobile top bar) that is remembered per browser',
    ],
  },
  {
    version: '0.6.0',
    date: '2026-12-20',
    notes: 'Quality pass — site-wide audit of search, links, calculators and accessibility.',
    added: [
      'Prev / next links at the bottom of every topic page (sidebar reading order)',
      'Home page grouped by category, with topic count and total reading time',
      'Checklists remember ticks per page (localStorage) and show progress',
      'Search: arrow-key navigation, single-syllable Hangul queries, search button in the mobile top bar',
      'Print stylesheet, 404 page, sitemap, canonical + Open Graph metadata, skip-to-content link',
      'PDN target-Z calculator: allowed loop inductance at f_max',
      'Link checker (npm run check:links), type check (npm run check), CI workflow, 27 new unit tests',
    ],
    changed: [
      'Shared BaseLayout — head tags and footer now live in one place instead of three',
      'Basics / lab pages have distinct page titles',
      'Reflection simulator verdict is based on the round-trip coefficient |Γs·Γl|, so series termination is no longer flagged as bad',
      'FEXT in the crosstalk time sim now scales with coupled length and rise time, as its caption says',
    ],
    fixed: [
      'Search never worked in production: the inline script contained TypeScript syntax, the dialog was trapped inside the sidebar, and result links had a doubled base path',
      '40+ internal links and the four measurement-gallery images were missing the base path (404 when deployed under a sub-path)',
      'Decoupling time-domain sim: the "0 caps" preset produced NaN; the integrator is now sub-stepped and capacitor ESR is actually modelled',
      'Junction-temperature calculator showed "100%+" utilisation for any load below the limit',
      'Trace-width calculator could recommend a width narrower than required above ~8 A',
      'Load-cap, microstrip, diff-pair and buck calculators no longer show negative or NaN results at slider extremes',
      'Two widgets on the crosstalk page shared slider ids, so a label could move the wrong slider',
      'Snubber calculator snapped to a 10–100 Ω list only; now E12 / E6 across all decades',
      'Mobile drawer links were keyboard-focusable while the drawer was closed',
      'Changelog "repo" link pointed at an unrelated repository',
    ],
  },
  {
    version: '0.5.0',
    date: '2026-04-27',
    notes: 'Power & safety chapter — three new topics on heat, switching, and isolation domains.',
    added: [
      'Thermal Management — junction temp + θ_JA enhancement model + via/copper-area calculator',
      'Buck Layout · 심화 — Sandler RC snubber design, FB trace, soft-start, spread-spectrum',
      'EMI · Radiation — DM/CM mechanism, ferrite-bead Bode plot widget, FCC/CE limits',
      'BMS · 고전류 MOSFET — back-to-back topology, iterative R_DS(T) thermal solver, Kelvin sense',
      'Galvanic Isolation — IEC 60664-1 creepage/clearance calculator, 4 isolator methods',
    ],
  },
  {
    version: '0.4.0',
    date: '2026-04-26',
    notes: 'Foundation tools + first wave of Practical topics + site-wide quality of life.',
    added: [
      'Crystal · 오실레이터 레이아웃 — Pierce circuit, load cap calculator',
      'DFM — fab capability table + design fit checker (Economy/Precision/HDI/Aerospace)',
      'Pagefind full-text search with ⌘K modal',
      'Mobile drawer navigation (sidebar slides in below lg breakpoint)',
      'Chip-shaped favicon (QFP)',
      'Author credit (hulryung / hulryung@gmail.com / x.com/hulryung)',
    ],
    changed: [
      'ECharts tree-shaken via shared setup module (~1 MB → ~520 KB main chunk; Lighthouse perf 0.64 → 0.99–1.00)',
    ],
  },
  {
    version: '0.3.0',
    date: '2026-04-25',
    notes: 'Curriculum completion — sidebar fully populated, no more SOON badges.',
    added: [
      'Ohm · 전력 · 분압 (Fundamentals)',
      'AC 커플링 · 바이패스 캡 (Fundamentals)',
      'ESD Protection (Grounding & EMC) — IEC 61000-4-2 + TVS layout',
      'Crosstalk · NEXT/FEXT (Signal Integrity) — time-domain coupling sim',
      'VRM Selection · Buck Layout (Power Integrity) — efficiency loss breakdown',
      'PDN Planning (Power Integrity) — target Z + plane resonance',
      '고속 인터페이스 설계 (Practical) — USB/HDMI/GbE comparison',
      'Trace Geometry · Lab — 4 calculators (width/Z₀/Z_diff/crosstalk)',
      'Image generation prompt doc (docs/image-prompts.md) for ChatGPT Image 2.0',
    ],
  },
  {
    version: '0.2.0',
    date: '2026-04-24',
    notes: 'First topic neighbours — Power Integrity expansion + new Signal Integrity / Grounding sections.',
    added: [
      'Return Paths · Ground Bounce (Grounding & EMC) — loop inductance calculator',
      'Impedance Matching (Signal Integrity) — bounce-diagram reflection simulator',
      'Decoupling: split into basics (concept) + lab (interactive) subpages',
      'Measurement Gallery with simulated scope captures',
      'Topic-level basics/lab subpage convention',
    ],
  },
  {
    version: '0.1.0',
    date: '2026-04-23',
    notes: 'Initial release.',
    added: [
      'Decoupling Capacitor — first topic with concept + interactive sims',
      'PDN impedance Bode plot (PdnImpedance widget)',
      'Time-domain Vdd ripple (TimeDomainScope widget)',
      'Sidebar navigation, KpiStrip, Card layout',
      'Astro + Svelte + Tailwind v4 + ECharts foundation',
    ],
  },
];

export const SITE_VERSION = RELEASES[0].version;
export const RELEASE_DATE = RELEASES[0].date;
