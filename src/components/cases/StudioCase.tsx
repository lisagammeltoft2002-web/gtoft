"use client";

import type { CaseCopy } from "@/content/site";
import { CaseFrame } from "./Film";
import { StudioFilm } from "./StudioFilm";

/* Velory Studio: a message box that turns into a slide, and then into everything else
   Studio made (see StudioFilm). On the board it's only the film, edge to edge. */
export function StudioCase({ copy, hero = false }: { copy: CaseCopy; hero?: boolean }) {
  return <CaseFrame slug="velory-studio" copy={copy} hero={hero} bare stage={<StudioFilm hero={hero} />} />;
}
