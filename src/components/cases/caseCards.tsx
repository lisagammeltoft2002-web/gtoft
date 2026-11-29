import { VeloryComCase } from "./VeloryComCase";
import { StudioCase } from "./StudioCase";
import { InsightsCase } from "./InsightsCase";
import { board } from "@/content/site";

/* The case studies as cards for the bending row (home/CaseRail): one list for the whole
   site, so the home page and the end of every case page show the same cards. A case page
   leaves itself out. */
const CASES = [
  { slug: "velory-com", id: "velory", Film: VeloryComCase },
  { slug: "velory-studio", id: "studio", Film: StudioCase },
  { slug: "actionable-insights", id: "insights", Film: InsightsCase },
] as const;

export function caseCards(except?: string) {
  return CASES.filter((c) => c.slug !== except).map(({ slug, id, Film }) => ({
    id,
    href: `/work/${slug}`,
    title: board.cases[slug]?.title ?? slug,
    node: <Film copy={board.cases[slug]} />,
    poster: `/images/home/case-${id}.webp`,
  }));
}
