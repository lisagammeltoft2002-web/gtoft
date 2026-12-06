import { board } from "@/content/site";

/* The case studies as cards for the bending row (home/CaseRail): one list for the whole
   site, so the home page and the end of every case page show the same cards. A case page
   leaves itself out. */
const CASES = [
  { slug: "velory-com", id: "velory" },
  { slug: "velory-studio", id: "studio" },
  { slug: "actionable-insights", id: "insights" },
] as const;

export function caseCards(except?: string) {
  return CASES.filter((c) => c.slug !== except).map(({ slug, id }) => ({
    id,
    slug,
    href: `/work/${slug}`,
    title: board.cases[slug]?.title ?? slug,
    // the card's film, recorded (scratchpad rec/record.mjs steps the film's own timeline frame by
    // frame), and its first frame: the row's card plays it, and its bent edges draw that same video
    poster: `/videos/home/case-${id}.jpg`,
    video: `/videos/home/case-${id}-v2.mp4`, // (re-encoded 2026-12-06: same picture, under half the size)
  }));
}
