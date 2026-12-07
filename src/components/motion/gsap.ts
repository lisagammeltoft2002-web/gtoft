"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";
import { useLayoutEffect, type RefObject } from "react";
import { afterMorph } from "./afterMorph";

/* GSAP, registered once for the whole site: ScrollTrigger for things tied to the scroll,
   SplitText for headings that rise line by line out of a mask, useGSAP so every animation
   is cleaned up when its component leaves. */
if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);

/** the one ease for things arriving: fast out, long soft landing */
export const EASE = "expo.out";

export const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export { gsap, ScrollTrigger, SplitText, useGSAP };

/** useGSAP for a page's own animations, kept out of the page transitions: they're set up once
    a transition has finished, and undone (which reads styles, and takes a while) only after the
    one that hides the page has finished too. Runs once, like useGSAP with no dependencies. */
export function useMorphGSAP(setup: () => void, scope?: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {}, scope?.current ?? undefined);
    const unwait = afterMorph(() => ctx.add(setup));
    return () => {
      unwait();
      afterMorph(() => ctx.revert());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
