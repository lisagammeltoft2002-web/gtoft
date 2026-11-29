import { CaseRail } from "@/components/home/CaseRail";
import { caseCards } from "@/components/cases/caseCards";
import { AboutSection } from "@/components/home/AboutSection";
import { TypeLine } from "@/components/TypeLine";
import { Hobbies } from "@/components/Hobbies";
import { BottomText } from "@/components/BottomText";
import { WindyField } from "@/components/WindyField";
import { Tile } from "@/components/tiles/Tile";
import { PortraitTile } from "@/components/tiles/PortraitTile";
import { HowIThink } from "@/components/tiles/HowIThink";
import { AboutTile, ToolboxTile } from "@/components/tiles/Quiet";
import { about, board, howIThink, introMore, site } from "@/content/site";

/* The home page, one idea per section, scrolling down:
   1. who: name, title, and the case studies on an endless bending row
   2. a bit about me: six cards on a desk (everything that moves keeps moving)
   (the sunflower footer ends every page, see the layout) */

const tools = about.facts.find((f) => f.label === "Toolbox")?.value.split(", ") ?? [];

// the about cards, in reading order (left to right, top to bottom): who → what I do → how I
// think → what I work with → what I make by hand → a sign-off from the sunflower field.
// [id, label for screen readers, short name]; "how" lifts fully flat so its questions read straight on
const A = board.about;
const aboutMe = [
  { id: "portrait", label: "Lisa, drawn in dots", short: "Me", node: <PortraitTile src={site.portrait.src} alt={site.portrait.alt} /> },
  { id: "about", label: A.card, short: A.card, node: <AboutTile hello={A.card} lines={[introMore[0]]} facts={A.facts} factsTitle={A.factsTitle} /> },
  { id: "how", label: "How I think: the four questions I always ask", short: "How I think", flat: true, node: <HowIThink label={howIThink.label} steps={howIThink.steps} /> },
  {
    id: "toolbox",
    label: `Toolbox: ${A.tools}`,
    short: "Toolbox",
    node: (
      <Tile label="Toolbox" note={A.tools}>
        <ToolboxTile tools={tools} />
      </Tile>
    ),
  },
  { id: "hobbies", label: "What I make by hand: pottery, crochet, rug tufting, painting, sewing", short: "What I make", node: <Hobbies line={A.making} /> },
  {
    id: "sunflowers",
    label: `${A.place.title}. ${A.place.text}`,
    short: "Australia",
    node: (
      // where the photo was taken, on the photo itself (opens the spot in Google Maps)
      <div className="photo-tile">
        <WindyField />
        <BottomText
          title={A.place.title}
          text={A.place.text}
          href="https://www.google.com/maps/search/?api=1&query=-28.63668,153.55536"
          label={`${A.place.title}. ${A.place.text} Open in Google Maps`}
        />
      </div>
    ),
  },
];

const cases = caseCards();

export default function Home() {
  return (
    <main id="main" className="home">
      <section className="home-first" id="work" data-crumb="work" aria-label="Introduction">
        <header className="home-intro">
          <div className="home-intro-main">
            <TypeLine as="h1" now className="home-name" text={site.name} />
            <p className="home-title">{board.title}</p>
          </div>
        </header>
        <CaseRail items={cases} />
      </section>
      <AboutSection items={aboutMe} title={A.hello} line={A.line} />
    </main>
  );
}
