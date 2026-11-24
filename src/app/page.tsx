import { type Tile as BoardTile } from "@/components/Board";
import { CaseRail } from "@/components/home/CaseRail";
import { AboutSection } from "@/components/home/AboutSection";
import { SunFooter } from "@/components/home/SunFooter";
import { Hobbies } from "@/components/Hobbies";
import { BottomText } from "@/components/BottomText";
import { WindyField } from "@/components/WindyField";
import { VeloryComCase } from "@/components/cases/VeloryComCase";
import { StudioCase } from "@/components/cases/StudioCase";
import { InsightsCase } from "@/components/cases/InsightsCase";
import { Arrow } from "@/components/cases/Film";
import { Tile } from "@/components/tiles/Tile";
import { NameTile } from "@/components/tiles/NameTile";
import { PortraitTile } from "@/components/tiles/PortraitTile";
import { ContactTile } from "@/components/tiles/ContactTile";
import { NowTile } from "@/components/tiles/NowTile";
import { HowIThink } from "@/components/tiles/HowIThink";
import { AboutTile, SunflowerDrawing, ToolboxTile } from "@/components/tiles/Quiet";
import { about, board, contact, howIThink, intro, introMore, site } from "@/content/site";

/* The home page: one board of rectangles. What matters most comes first and biggest:
   who Lisa is (the name), the proof (three wide case studies, each its own shade of blue
   and a short teaser of its story), the person (portrait, sunflowers, hobbies) and the next
   step (contact, the only yellow). */

const tools = about.facts.find((f) => f.label === "Toolbox")?.value.split(", ") ?? [];

/* every rectangle, most important first (on unusual screen sizes the last ones are left out) */
const tiles: BoardTile[] = [
  { id: "name", w: 2, node: <NameTile first={site.firstName} last={site.lastName} title={board.title} line={intro} /> },
  { id: "velory", w: 2, own: true, node: <VeloryComCase copy={board.cases["velory-com"]} /> },
  { id: "studio", w: 2, own: true, node: <StudioCase copy={board.cases["velory-studio"]} /> },
  { id: "insights", w: 2, own: true, node: <InsightsCase copy={board.cases["actionable-insights"]} /> },
  { id: "contact", node: <ContactTile title={contact.title} email={site.email} linkedin={site.linkedin} cv={site.cv} /> },
  { id: "portrait", node: <PortraitTile src={site.portrait.src} alt={site.portrait.alt} /> },
  { id: "hobbies", node: <Hobbies /> },
  {
    id: "sunflowers",
    node: (
      // where the photo was taken, on the photo itself
      <div className="photo-tile">
        <WindyField />
        <BottomText
          title="Byron Bay, Australia"
          text="28.63668° S, 153.55536° E"
          href="https://www.google.com/maps/search/?api=1&query=-28.63668,153.55536"
          label="Byron Bay, Australia, 28.63668° S, 153.55536° E. Open in Google Maps"
        />
      </div>
    ),
  },
  /* the calm extra row on taller screens */
  { id: "about", w: 2, node: <AboutTile hello={board.about.hello} lines={[introMore[0]]} facts={board.about.facts} /> },
  {
    id: "now",
    node: (
      <Tile tone="leaf" label="Now">
        <NowTile role={board.now.role} open={board.now.open} place={site.city} />
      </Tile>
    ),
  },
  { id: "how", node: <HowIThink label={howIThink.label} steps={howIThink.steps} /> },
  {
    id: "toolbox",
    node: (
      <Tile label="Toolbox" note="What I use every day">
        <ToolboxTile tools={tools} />
      </Tile>
    ),
  },
  {
    id: "drawing",
    node: (
      <Tile>
        <SunflowerDrawing />
      </Tile>
    ),
  },
];

/* hand-placed layouts for the common desktop nets: id → [column, row]. The eye reads it as
   a Z: name → portrait → first case → down through the other two → contact. */
type Spot = [number, number];
const twoRows: Record<string, Spot> = {
  name: [0, 0], portrait: [2, 0], velory: [3, 0], sunflowers: [5, 0],
  hobbies: [0, 1], studio: [1, 1], insights: [3, 1], contact: [5, 1],
};
const layouts: Record<string, Record<string, Spot>> = {
  "6x2": twoRows,
  "6x3": { ...twoRows, about: [0, 2], now: [2, 2], how: [3, 2], toolbox: [4, 2], drawing: [5, 2] },
};

/* The home page, one idea per section, scrolling down.
   1. Who: name, title, one line, and the three case studies on an endless row.
   (The board's other rectangles are kept above, ready for the next sections.) */
void layouts;

/* 2. a bit about me: one circle each, the board's personal rectangles (everything that
   moves keeps moving) */
const aboutIds: [string, string, string][] = [
  ["portrait", "Lisa, drawn in dots", "Me, in dots"],
  ["hobbies", "What I make: pottery, crochet, rug tufting, painting, sewing", "What I make"],
  ["sunflowers", "Sunflowers in the wind", "Sunflowers"],
  ["about", "A bit about me", "About me"],
  ["how", "How I think: the four questions I always ask", "How I think"],
  ["toolbox", "Toolbox", "Toolbox"],
];
// "how" lifts fully flat, so its questions read straight on
const aboutMe = aboutIds.map(([id, label, short]) => ({ id, label, short, flat: id === "how", node: tiles.find((t) => t.id === id)!.node }));

const cases = tiles.filter((t) => t.own).map((t) => ({ id: t.id, node: t.node, poster: `/images/home/case-${t.id}.webp` }));

export default function Home() {
  return (
    <main className="home">
      <section className="home-first" aria-label="Introduction">
        {/* the case pages' hero, at home: the name big, what she does under it, the longer
            line on the right with the way down */}
        <header className="home-intro">
          <div className="home-intro-main">
            <h1 className="home-name">{site.name}</h1>
            <p className="home-title">{board.title}</p>
          </div>
          <div className="home-intro-side">
            <p className="home-line">{site.positioning}</p>
            <a href="#about" className="case-cta home-down" aria-label="More about me">
              <Arrow down />
            </a>
          </div>
        </header>
        <CaseRail items={cases} />
      </section>
      <AboutSection items={aboutMe} title={board.about.hello} line={about.hello} />
      <SunFooter title={contact.title} email={site.email} linkedin={site.linkedin} name={site.name} year={site.year} />
    </main>
  );
}
