import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { Arrow } from "@/components/cases/Film";
import { Journey } from "./Journey";
import { HoverVideo } from "./HoverVideo";
import { InViewVideo } from "./InViewVideo";
import { ThemePair } from "./ThemePair";
import { CountUp } from "./CountUp";
import { EdgeMedia } from "./EdgeMedia";
import { ScreenWall } from "./ScreenWall";
import { VeloryComCase } from "@/components/cases/VeloryComCase";
import { StudioCase } from "@/components/cases/StudioCase";
import { InsightsCase } from "@/components/cases/InsightsCase";
import { board, caseStudies, site, type CaseMedia, type ImageSystem } from "@/content/site";
import { Marker } from "./Marker";

/* A case study's own page: the home page card, opened. Going in, the card grows until its
   film fills the window. Under it, the home page's look: a warm light grey page, white cards
   with a hairline, one plain sans (Inter), near-black words with a warm grey for anything
   secondary; colour only lives in the work itself. The story in order: the title, the lead
   (its words fill in as you scroll), the facts, the problem, the insight, the steps, the
   decisions, then the one loud moment, the results as huge numbers that count up once, what
   I learned, and the way on: the next case, the live site, a talk. */

const ORDER = ["velory-com", "velory-studio", "actionable-insights"];
const HERO = { "velory-com": VeloryComCase, "velory-studio": StudioCase, "actionable-insights": InsightsCase } as const;
// the breakpoint captures' pixel sizes (so the page doesn't jump while they load)
const BP_SIZE = { desktop: [1800, 1100], tablet: [1100, 1469], phone: [640, 1543] } as const;
// each case's resting frame, as on its home page card (for the next-case card)
const POSTER: Record<string, string> = {
  "velory-com": "/images/home/case-velory.webp",
  "velory-studio": "/images/home/case-studio.webp",
  "actionable-insights": "/images/home/case-insights.webp",
};

export function caseMetadata(slug: string) {
  const c = caseStudies.find((x) => x.slug === slug);
  return { title: c ? `${c.title} · Lisa Gammeltoft` : "Lisa Gammeltoft", description: c?.outcome };
}

/* each case has its own small, fully static page file under app/work/ that renders this */
export function CasePage({ slug }: { slug: string }) {
  const c = caseStudies.find((x) => x.slug === slug);
  if (!c || !(slug in HERO)) notFound();
  const Hero = HERO[slug as keyof typeof HERO];
  const next = caseStudies.find((x) => x.slug === ORDER[(ORDER.indexOf(slug) + 1) % ORDER.length])!;

  return (
    <main className="case-page">
      <Hero copy={board.cases[slug]} hero />

      <ViewTransition enter="case-rise" default="none">
        <div className="case-body" id="story">
          <header className="case-head" id="overview" data-chapter="overview">
            <p className="case-lead">{markFirst(c.outcome)}</p>
          </header>

          <dl className="case-facts">
            {c.meta.map((m) => (
              <div key={m.label}>
                <dt className="t-label">{m.label}</dt>
                <dd>{m.value}</dd>
              </div>
            ))}
          </dl>

          <section className="case-section" id="problem" data-chapter="problem">
            <div className="case-split">
              <div className="case-text">
                <p className="sr-only">The problem</p>
                {c.problemTitle && <h2 className="case-h2 case-problem-title">{c.problemTitle}</h2>}
                {c.problem.map((p, i) => (
                  <p key={i} className="case-p">
                    {p}
                  </p>
                ))}
              </div>
              <Media image={c.problemImage} hint="Before: the old version" side="right" />
            </div>
            {c.problemStrip && (
              <ul className="case-pains" aria-label="The five pains the new page opens with">
                {c.problemStrip.map((p) => (
                  <li key={p.src} className="case-pain">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.src} alt="" loading="lazy" />
                    <span>“{p.quote.replace(/\.$/, "")}”</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <figure className="case-quote" id="insight" data-chapter="insight">
            <blockquote>
              <Marker>“{c.insight.quote.replace(/^“|”$/g, "")}”</Marker>
            </blockquote>
            <figcaption className="t-label">{c.insight.note}</figcaption>
          </figure>

          {c.salesMap && (
            <section className="case-section" id="approach" data-chapter="approach">
              <SectionHead eyebrow="From sales call to page" title={c.salesMap.title} />
              <ol className="case-map">
                {c.salesMap.steps.map((st, i) => (
                  <li key={st.call} className="case-map-step">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={st.image.src} alt={st.image.alt} width={960} height={600} loading="lazy" />
                    <span className="case-num">{String(i + 1).padStart(2, "0")}</span>
                    <p className="case-map-call">{st.call}</p>
                    <p className="case-map-page">{st.page}</p>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {c.journey.length > 0 && (
            <section className="case-section" id="journey" data-chapter="journey">
              <SectionHead eyebrow="The journey" title="How it came together" />
              <Journey steps={c.journey} />
            </section>
          )}

          <section className="case-section" id="decisions" data-chapter="decisions">
            <SectionHead eyebrow="Key decisions" title={`${["One", "Two", "Three", "Four", "Five"][c.decisions.length - 1] ?? c.decisions.length} decisions`} />
            <div className="case-stack">
              {c.decisions.map((d, i) => (
                <div key={d.title} className={`case-split ${i % 2 ? "case-split-flip" : ""}`}>
                  <div className="case-text">
                    <h3 className="case-h3">{d.title}</h3>
                    <p className="case-p">{d.body}</p>
                  </div>
                  <Media image={d.image} hint={d.title} side={i % 2 ? "left" : "right"} />
                </div>
              ))}
            </div>
          </section>

          {/* the same page at each breakpoint, side by side at their real widths */}
          {c.breakpoints && (
            <section className="case-section" id="screens" data-chapter="screens">
              <SectionHead eyebrow="Breakpoints" title={c.breakpoints.title} />
              <p className="case-p case-p-big case-hood-lead">{c.breakpoints.lead}</p>
              <div className="case-bp">
                {c.breakpoints.screens.map((sc) => (
                  <figure key={sc.src} className={`case-bp-item case-bp-${sc.device}`} style={{ "--w": sc.width } as React.CSSProperties}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={sc.src} alt={sc.alt} loading="lazy" width={BP_SIZE[sc.device][0]} height={BP_SIZE[sc.device][1]} />
                    <figcaption>
                      <span>{sc.device[0].toUpperCase() + sc.device.slice(1)}</span>
                      <span className="case-bp-w">{sc.width}</span>
                    </figcaption>
                  </figure>
                ))}
              </div>
            </section>
          )}

          {c.imageSystem && <ImageSystemSection s={c.imageSystem} />}

          {c.underHood && (
            <section className="case-section" id="build" data-chapter="build">
              <SectionHead eyebrow="Under the hood" title={c.underHood.title} />
              <p className="case-p case-p-big case-hood-lead">{c.underHood.lead}</p>
              <div className="case-stats">
                {c.underHood.facts.map((f) => (
                  <div key={f.value} className="case-stat">
                    <CountUp className="case-stat-figure" value={f.value} />
                    <span className="case-stat-label">{f.label}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="case-section" id="results" data-chapter="results">
            <SectionHead eyebrow="Results" title="What it changed" />
            {/* the one loud moment: each result as a huge number across the page */}
            <div className="case-results">
              {c.results.map((r) => (
                <div key={r.label} className="case-result">
                  <CountUp className="case-figure" value={r.value} />
                  <span className="case-result-label">{r.label}</span>
                </div>
              ))}
              {c.estimate && (
                <div className="case-card case-estimate">
                  <CountUp className="case-estimate-figure" value={c.estimate.value} />
                  <span className="case-result-label">{c.estimate.label}</span>
                  <details className="case-sum">
                    <summary>How I counted</summary>
                    <ul>
                      {c.estimate.rows.map((r) => (
                        <li key={r.piece}>
                          <span>{r.piece}</span>
                          <span>{r.hours} h</span>
                        </li>
                      ))}
                    </ul>
                    <p>{c.estimate.note}</p>
                  </details>
                </div>
              )}
            </div>
          </section>

          <section className="case-section" id="learned" data-chapter="learned">
            <div className="case-learned">
              <h2 className="case-h2">What I learned</h2>
              {c.reflection.map((p, i) => (
                <p key={i} className="case-p case-p-big">
                  {p}
                </p>
              ))}
            </div>
          </section>

          {/* furthest down: everything else worth seeing, a full wall of screens and Studio images */}
          {c.wall && (
            <section className="case-section case-wall" id="gallery" data-chapter="gallery">
              <SectionHead eyebrow="Gallery" title={c.wall.title} />
              <p className="case-p case-p-big case-hood-lead">{c.wall.lead}</p>
              <ScreenWall rows={c.wall.rows} />
            </section>
          )}

          {/* the way on: the next case first and biggest, its card as on the home page; then the
              live site and a talk */}
          <nav className="case-end" id="next" data-chapter="next" aria-label="Where to next">
            {/* a sunflower resting on the next case, whole; it turns as you point at the card */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="case-next-sun" src="/images/home/sunflowers/sf-open.webp" alt="" aria-hidden="true" loading="lazy" />
            <Link href={`/work/${next.slug}`} transitionTypes={["nav-forward"]} className="case-card case-next">
              <span className="case-next-words">
                <span className="case-next-kicker">Next case</span>
                <span className="case-next-title">{next.title}</span>
                <span className="case-next-foot">
                  <span className="case-next-line">{board.cases[next.slug]?.role}</span>
                  <span className="case-cta" aria-hidden="true">
                    <Arrow />
                  </span>
                </span>
              </span>
              {/* its film's resting frame, the words under it cropped off (they're on the left) */}
              <span className="case-next-shot">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={POSTER[next.slug]} alt="" loading="lazy" />
              </span>
            </Link>
            {c.live && (
              <a href={c.live.url} target="_blank" rel="noopener noreferrer" className="case-card case-small case-visit">
                <span>
                  <span className="case-next-kicker">See it live</span>
                  <span className="case-small-title">{c.live.label}</span>
                </span>
                <span className="sr-only">(opens in a new tab)</span>
                <span className="case-cta case-visit-arrow" aria-hidden="true">
                  <Arrow />
                </span>
              </a>
            )}
            <a href={`mailto:${site.email}`} className="case-card case-small case-talk">
              <span>
                <span className="case-next-kicker">Want to hear more about this one?</span>
                <span className="case-small-title">Let’s talk</span>
              </span>
              <span className="case-cta" aria-hidden="true">
                <Arrow />
              </span>
            </a>
          </nav>
        </div>
      </ViewTransition>
    </main>
  );
}

/* a paragraph's first sentence under the sunflower highlighter; the rest as it was */
function markFirst(text: string) {
  const m = text.match(/^(.+?[.!?])(\s+[\s\S]*)?$/);
  if (!m) return <Marker>{text}</Marker>;
  return (
    <>
      <Marker>{m[1]}</Marker>
      {m[2] ?? ""}
    </>
  );
}

/* a section opens with its claim; the small label above it only repeated the heading, so it
   stays out of sight and is read only by screen readers */
function SectionHead({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <header className="case-section-head">
      <h2 className="case-h2">
        <span className="sr-only">{eyebrow}: </span>
        {title}
      </h2>
    </header>
  );
}

/* How the velory.com images were made: what they are, how they're made, both themes, the
   close-ups, the films and the numbers. */
function ImageSystemSection({ s }: { s: ImageSystem }) {
  return (
    <section className="case-section" aria-labelledby="images-title">
      <header className="case-section-head">
        <p className="case-eyebrow">The images</p>
        <h2 className="case-h2" id="images-title">How the images are made</h2>
      </header>
      <div className="case-stack">
        <div className="case-split">
          <div className="case-card tone-paper case-text">
            <p className="case-p case-p-big">{s.lead}</p>
            <p className="case-p">{s.why}</p>
          </div>
          <ThemePair {...s.pair} />
        </div>

        <ol className="case-recipe">
          {s.steps.map((st, i) => (
            <li key={st.title} className="case-card tone-paper">
              <span className="case-num">{String(i + 1).padStart(2, "0")}</span>
              <h3>{st.title}</h3>
              <p>{st.body}</p>
            </li>
          ))}
        </ol>

        <ul className="case-closeups" aria-label="Close-ups from the feature scroll">
          {s.closeUps.map((x) => (
            <li key={x.src}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={x.src} alt={`Product close-up: ${x.label}`} loading="lazy" />
              <span className="t-label">{x.label}</span>
            </li>
          ))}
        </ul>

        <div className="case-films">
          {s.films.map((f) => (
            <HoverVideo key={f.src} {...f} />
          ))}
        </div>

        <div className="case-results">
          {s.stats.map((r) => (
            <div key={r.label} className="case-card case-result">
              <span className="case-figure">{r.value}</span>
              <span className="t-label">{r.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* the picture beside a split section's words: no card, it lives on the page, running off the
   window on its side (where it bends, see EdgeMedia), its caption under it. Until Lisa adds
   one, a calm placeholder that says what belongs there. */
function Media({ image, hint, side }: { image?: CaseMedia; hint: string; side: "left" | "right" }) {
  const free = (visual: React.ReactNode) => (
    <figure className="case-free" data-side={side}>
      <EdgeMedia side={side}>{visual}</EdgeMedia>
      {image?.caption && <figcaption className="t-label">{image.caption}</figcaption>}
    </figure>
  );
  if (image?.kind === "video" && image.video)
    return free(
      <div className="case-shot-frame">
        <InViewVideo base={image.video} poster={image.src} label={image.alt} />
      </div>,
    );
  if (image?.kind === "pair" && image.dark) return free(<ThemePair light={image.src} dark={image.dark} alt={image.alt} free />);
  if (image?.kind === "shot")
    // eslint-disable-next-line @next/next/no-img-element
    return free(<img className="case-free-img" src={image.src} alt={image.alt} loading="lazy" />);
  if (image)
    return (
      <div className={`case-media ${image.kind === "still" ? "case-media-still" : ""}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image.src} alt={image.alt} />
      </div>
    );
  return (
    <div className="case-media case-media-empty" aria-hidden="true">
      <span className="case-media-frame">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="16" rx="3" />
          <circle cx="9" cy="10" r="1.6" />
          <path d="m4 18 5-5 4 4 3-3 4 4" />
        </svg>
        <span className="t-label">Image · {hint}</span>
      </span>
    </div>
  );
}
