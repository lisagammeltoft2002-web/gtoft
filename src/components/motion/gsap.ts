"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";

/* GSAP, registered once for the whole site: ScrollTrigger for things tied to the scroll,
   SplitText for headings that rise line by line out of a mask, useGSAP so every animation
   is cleaned up when its component leaves. */
if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);

/** the one ease for things arriving: fast out, long soft landing */
export const EASE = "expo.out";

export const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export { gsap, ScrollTrigger, SplitText, useGSAP };
