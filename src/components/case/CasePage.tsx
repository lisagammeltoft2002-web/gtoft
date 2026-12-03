import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { Arrow } from "@/components/cases/Film";
import { Journey } from "./Journey";
import { InViewVideo } from "./InViewVideo";
import { ThemePair } from "./ThemePair";
import { CountUp } from "./CountUp";
import { EdgeMedia } from "./EdgeMedia";
import { ScreenWall } from "./ScreenWall";
import { Reveal, RevealWords } from "./Reveal";
import { marked, plain } from "./marks";
import { CaseRail } from "@/components/home/CaseRail";
import { caseCards } from "@/components/cases/caseCards";
import { ResultsDesk } from "./ResultsDesk";
import { HeroSettle, InsightMotion } from "./Scrubbed";
import { VeloryComCase } from "@/components/cases/VeloryComCase";
import { StudioCase } from "@/components/cases/StudioCase";
import { InsightsCase } from "@/components/cases/InsightsCase";
import { board, caseLabels as L, caseStudies, site, type CaseMedia, type CaseStudy } from "@/content/site";

/* A case study's own page: the home page card, opened. Going in, the card grows until its
   film fills the window. Under it, the home page's look and Velory's own product look: the
   warm light grey page, white rounded surfaces with no lines round them, one plain family,
   soft near-black words and a warm grey for anything secondary. Colour lives only in the
   work. Everything arrives once as you reach it, rising out of a soft blur. The story:
   lead and facts, the problem, the insight, the steps, the decisions, the results on the
   desk, what I learned, the wall of work, and the way on. */

const HERO = { "velory-com": VeloryComCase, "velory-studio": StudioCase, "actionable-insights": InsightsCase } as const;
// the breakpoint captures' pixel sizes (so the page doesn't jump while they load)
const BP_SIZE = { desktop: [1800, 1100], tablet: [1100, 1469], phone: [640, 1543] } as const;

export function caseMetadata(slug: string) {
  const c = caseStudies.find((x) => x.slug === slug);
  return { title: c ? `${c.title} · Lisa Gammeltoft` : "Lisa Gammeltoft", description: c ? plain(c.outcome) : undefined };
}

/* each case has its own small, fully static page file under app/work/ that renders this */
export function CasePage({ slug }: { slug: string }) {
  const c = caseStudies.find((x) => x.slug === slug);
  if (!c || !(slug in HERO)) notFound();
  const Hero = HERO[slug as keyof typeof HERO];

  return (
    <main id="main" className="case-page">
      <Hero copy={board.cases[slug]} hero />
      <HeroSettle />

      <ViewTransition enter="case-rise" default="none">
        <div className="case-body" id="story">
          <Intro c={c} />
          <Problem c={c} />
          <Insight quote={c.insight.quote} note={c.insight.note} />
          {c.salesMap && <SalesMap map={c.salesMap} />}
          {c.journey.length > 0 && (
            <Chapter id="journey" title={L.journey}>
              <Journey steps={c.journey} />
            </Chapter>
          )}
          <Decisions decisions={c.decisions} />
          {c.breakpoints && <Breakpoints bp={c.breakpoints} />}
          {c.underHood && <UnderHood hood={c.underHood} />}
          <Results c={c} />
          {c.voices && <Voices voices={c.voices} />}
          <Learned lines={c.reflection} />
          {c.wall && (
            <Chapter id="gallery" title={c.wall.title} lead={c.wall.lead} className="case-wall">
              <ScreenWall rows={c.wall.rows} />
            </Chapter>
          )}
          <WayOn slug={slug} live={c.live} />
        </div>
      </ViewTransition>
    </main>
  );
}

/* ---------------------------------------------------------------- the sections */

/* the lead, said plainly, word by word; the facts on one white surface under it */
function Intro({ c }: { c: CaseStudy }) {
  return (
    <header className="case-head" id="overview" data-chapter="overview">
      <RevealWords className="case-lead" text={c.outcome} />
      <Reveal as="dl" className="case-facts" stagger>
        {c.meta.map((m) => (
          <div key={m.label}>
            <dt>{m.label}</dt>
            <dd>{m.value}</dd>
          </div>
        ))}
      </Reveal>
    </header>
  );
}

/* a chapter opens with its claim (and maybe a line under it), then its content */
function Chapter({ id, title, lead, className = "", children }: { id: string; title: string; lead?: string; className?: string; children: React.ReactNode }) {
  return (
    <section className={`case-section ${className}`} id={id} data-chapter={id}>
      <header className="case-section-head">
        <RevealWords as="h2" className="case-h2" text={title} />
        {lead && (
          <Reveal>
            <p className="case-p case-p-big">{marked(lead)}</p>
          </Reveal>
        )}
      </header>
      {children}
    </section>
  );
}

function Problem({ c }: { c: CaseStudy }) {
  const words = (
    <div className="case-text">
      {c.problemTitle && <RevealWords as="h2" className="case-h2" text={c.problemTitle} />}
      <Reveal stagger className="case-copy">
        {c.problem.map((p, i) => (
          <p key={i} className="case-p">
            {marked(p)}
          </p>
        ))}
      </Reveal>
    </div>
  );
  return (
    <section className="case-section" id="problem" data-chapter="problem">
      {c.problemImage ? (
        <Split media={c.problemImage} side="right">
          {words}
        </Split>
      ) : (
        <div className={`case-solo ${c.problemTitle ? "" : "case-solo-plain"}`}>{words}</div>
      )}
      {c.problemStrip && (
        <Reveal as="ul" className="case-tiles case-pains" stagger>
          {c.problemStrip.map((p) => (
            <li key={p.src} className="case-tile">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.src} alt="" loading="lazy" />
              <span>“{p.quote.replace(/\.$/, "")}”</span>
            </li>
          ))}
        </Reveal>
      )}
    </section>
  );
}

/* the insight: one white surface, the words big in the middle, a sunflower turning slowly
   above them as you scroll past */
function Insight({ quote, note }: { quote: string; note: string }) {
  return (
    <InsightMotion className="case-quote case-panel tone-night" id="insight" data-chapter="insight">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="case-quote-sun" src="/images/home/sunflowers/sf-small.webp" alt="" aria-hidden="true" loading="lazy" />
      <blockquote>
        <RevealWords text={`“${quote.replace(/^“|”$/g, "")}”`} />
      </blockquote>
      <figcaption>{note}</figcaption>
    </InsightMotion>
  );
}

function SalesMap({ map }: { map: NonNullable<CaseStudy["salesMap"]> }) {
  return (
    <Chapter id="approach" title={map.title}>
      <Reveal as="ol" className="case-tiles case-map" stagger>
        {map.steps.map((st, i) => (
          <li key={st.call} className="case-tile">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={st.image.src} alt={st.image.alt} width={960} height={600} loading="lazy" />
            <span className="case-num">{String(i + 1).padStart(2, "0")}</span>
            <p className="case-tile-title">{st.call}</p>
            <p className="case-tile-text">{marked(st.page)}</p>
          </li>
        ))}
      </Reveal>
    </Chapter>
  );
}

/* each decision with its picture beside it, sides taking turns; a decision without a
   picture joins the others like it as white cards in a row */
function Decisions({ decisions }: { decisions: CaseStudy["decisions"] }) {
  const n = decisions.length;
  const withMedia = decisions.filter((d) => d.image);
  const plain = decisions.filter((d) => !d.image);
  return (
    <Chapter id="decisions" title={`${L.numberWords[n - 1] ?? n} ${L.decisions}`}>
      {withMedia.length > 0 && (
        <div className="case-stack">
          {withMedia.map((d, i) => (
            <Split key={d.title} media={d.image!} side={i % 2 ? "left" : "right"}>
              <div className="case-text">
                <span className="case-num">{String(decisions.indexOf(d) + 1).padStart(2, "0")}</span>
                <RevealWords as="h3" className="case-h3" text={d.title} />
                <Reveal>
                  <p className="case-p">{marked(d.body)}</p>
                </Reveal>
              </div>
            </Split>
          ))}
        </div>
      )}
      {plain.length > 0 && (
        <Reveal as="ul" className="case-tiles case-plain" stagger style={{ "--n": plain.length } as React.CSSProperties}>
          {plain.map((d) => (
            <li key={d.title} className="case-tile case-tile-text-only">
              <span className="case-num">{String(decisions.indexOf(d) + 1).padStart(2, "0")}</span>
              <h3 className="case-h3">{d.title}</h3>
              <p className="case-p">{marked(d.body)}</p>
            </li>
          ))}
        </Reveal>
      )}
    </Chapter>
  );
}

function Breakpoints({ bp }: { bp: NonNullable<CaseStudy["breakpoints"]> }) {
  return (
    <Chapter id="screens" title={bp.title} lead={bp.lead}>
      <Reveal className="case-bp" stagger>
        {bp.screens.map((sc) => (
          <figure key={sc.src} className={`case-bp-item case-bp-${sc.device}`} style={{ "--w": sc.width } as React.CSSProperties}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={sc.src} alt={sc.alt} loading="lazy" width={BP_SIZE[sc.device][0]} height={BP_SIZE[sc.device][1]} />
            <figcaption>
              <span>{sc.device[0].toUpperCase() + sc.device.slice(1)}</span>
              <span className="case-bp-w">{sc.width}</span>
            </figcaption>
          </figure>
        ))}
      </Reveal>
    </Chapter>
  );
}

function UnderHood({ hood }: { hood: NonNullable<CaseStudy["underHood"]> }) {
  return (
    <Chapter id="build" title={hood.title} lead={hood.lead}>
      <Reveal className="case-tiles case-stats" stagger>
        {hood.facts.map((f) => (
          <div key={f.value} className="case-tile case-stat">
            <CountUp className="case-stat-figure" value={f.value} />
            <span className="case-stat-label">{f.label}</span>
          </div>
        ))}
      </Reveal>
    </Chapter>
  );
}

/* the results on the desk; what it would have cost underneath, its sum behind a disclosure */
function Results({ c }: { c: CaseStudy }) {
  const e = c.estimate;
  return (
    <Chapter id="results" title={L.results} className="case-results-section case-panel">
      <ResultsDesk cards={c.results} />
      {e && (
        <Reveal className="case-estimate">
          <CountUp className="case-estimate-figure" value={e.value} />
          <p className="case-p">{e.label}</p>
          <details className="case-sum">
            <summary>{L.counted}</summary>
            <ul>
              {e.rows.map((r) => (
                <li key={r.piece}>
                  <span>{r.piece}</span>
                  <span>
                    {r.hours} {L.hours}
                  </span>
                </li>
              ))}
            </ul>
            <p>{e.note}</p>
          </details>
        </Reveal>
      )}
    </Chapter>
  );
}

/* what colleagues said, in reported speech (no exact words, so no quote marks), with who said it */
function Voices({ voices }: { voices: NonNullable<CaseStudy["voices"]> }) {
  return (
    <Chapter id="voices" title={voices.title}>
      <Reveal className="case-tiles case-voices" stagger>
        {voices.lines.map((v) => (
          <div key={v.who + v.said} className="case-tile case-voice">
            <p className="case-voice-said">{marked(v.said)}</p>
            <span className="case-stat-label">{v.who}</span>
          </div>
        ))}
      </Reveal>
    </Chapter>
  );
}

function Learned({ lines }: { lines: string[] }) {
  return (
    <section className="case-section case-learned" id="learned" data-chapter="learned">
      <RevealWords as="h2" className="case-h2" text={L.learned} />
      {lines.map((p, i) => (
        <RevealWords key={i} className="case-learned-line" text={p} />
      ))}
    </section>
  );
}

/* the way on: the same bending row of cases as on the home page, without this one; then
   the live site and a talk */
function WayOn({ slug, live }: { slug: string; live?: CaseStudy["live"] }) {
  return (
    <nav className="case-end" id="next" data-chapter="next" aria-label="Where to next">
      <section className="case-more" aria-labelledby="case-more-title">
        <h2 id="case-more-title" className="case-h2">{L.more}</h2>
        <CaseRail items={caseCards(slug)} back={false} />
      </section>
      <Reveal className="case-end-row" stagger>
        {live && (
          <a href={live.url} target="_blank" rel="noopener noreferrer" className="case-small case-visit">
            <span>
              <span className="case-kicker">{L.live}</span>
              <span className="case-small-title">{live.label}</span>
            </span>
            <span className="sr-only">{L.newTab}</span>
            <span className="case-cta" aria-hidden="true">
              <Arrow />
            </span>
          </a>
        )}
        <a href={`mailto:${site.email}`} className="case-small case-talk">
          <span>
            <span className="case-kicker">{L.talkKicker}</span>
            <span className="case-small-title">{L.talk}</span>
          </span>
          <span className="case-cta" aria-hidden="true">
            <Arrow />
          </span>
        </a>
      </Reveal>
    </nav>
  );
}

/* ---------------------------------------------------------------- pictures */

/* words in the column, the picture free on the page beside them, running off the window on
   its side where it bends (see EdgeMedia), its caption under it */
function Split({ media, side, children }: { media: CaseMedia; side: "left" | "right"; children: React.ReactNode }) {
  return (
    <div className={`case-split ${side === "left" ? "case-split-flip" : ""}`}>
      {children}
      <Media image={media} side={side} />
    </div>
  );
}

function Media({ image, side }: { image: CaseMedia; side: "left" | "right" }) {
  let visual: React.ReactNode;
  if (image.kind === "video" && image.video)
    visual = (
      <div className="case-shot-frame">
        <InViewVideo base={image.video} poster={image.src} label={image.alt} />
      </div>
    );
  else if (image.kind === "pair" && image.dark) visual = <ThemePair light={image.src} dark={image.dark} alt={image.alt} free />;
  // eslint-disable-next-line @next/next/no-img-element
  else visual = <img className="case-free-img" src={image.src} alt={image.alt} loading="lazy" />;
  return (
    <Reveal as="figure" className="case-free" fade data-side={side}>
      <EdgeMedia side={side}>{visual}</EdgeMedia>
      {image.caption && <figcaption>{image.caption}</figcaption>}
    </Reveal>
  );
}
