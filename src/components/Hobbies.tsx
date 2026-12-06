"use client";

import { BottomText } from "./BottomText";

import { useState } from "react";
import { Bloom } from "./LazyBloom";
import { NAMES } from "./sculptures";

/* The hobbies rectangle: a fine linen weave on the green, the turning 3D dot sculptures,
   its line as the title at the top and the hobby showing right now at the bottom. */
export function Hobbies({ line }: { line: string }) {
  const [index, setIndex] = useState(0);

  return (
    <section className="tile tone-leaf linen">
      <Bloom onShape={setIndex} />
      {/* the hobby's name, then the line, bent round the circle's edge from 9 o'clock */}
      <p className="sr-only" aria-live="polite">
        {NAMES[index]}. {line}
      </p>
      <BottomText title={line} />
      <div key={index} className="fade-up absolute inset-0">
        <BottomText text={NAMES[index].charAt(0).toUpperCase() + NAMES[index].slice(1)} />
      </div>
    </section>
  );
}
