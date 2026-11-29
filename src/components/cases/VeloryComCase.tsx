"use client";

import type { CaseCopy } from "@/content/site";
import { CaseFrame } from "./Film";
import { VeloryFilm } from "./VeloryFilm";

/* velory.com: Lisa's process down one line, from a question to the new site on every screen
   (see VeloryFilm). On the board it's only the film, edge to edge. */
export function VeloryComCase({ copy, hero = false }: { copy: CaseCopy; hero?: boolean }) {
  return <CaseFrame slug="velory-com" copy={copy} hero={hero} bare stage={<VeloryFilm hero={hero} />} />;
}
