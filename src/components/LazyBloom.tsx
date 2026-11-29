"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

/* The dot sculptures need three.js (the biggest library on the site). They all sit below the
   first screen, so the library is only fetched once a sculpture is about to come into view,
   never with the page itself. */
const Real = dynamic(() => import("./Bloom").then((m) => m.Bloom), { ssr: false });

export function Bloom(props: React.ComponentProps<typeof Real>) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "15% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [near]);
  return (
    <div ref={ref} style={{ width: "100%", height: "100%" }}>
      {near && <Real {...props} />}
    </div>
  );
}
