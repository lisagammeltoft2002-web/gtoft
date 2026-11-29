"use client";

import { useEffect, useRef } from "react";

/* The sunflower field swaying in the wind. The clip (made with Kling from Lisa's photo)
   plays forward and then backward, so its end always meets its start and the loop never
   shows a seam. It's silent, loads and plays once it's near the screen; with reduced motion it stays still. */
export function WindyField() {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    // the clip (1 MB) only loads and plays once it's near the screen; the poster stands in until then
    let near = false;
    const apply = () => (near && !still.matches ? video.play().catch(() => {}) : video.pause());
    const io = new IntersectionObserver(([e]) => {
      near = e.isIntersecting;
      if (near && video.preload === "none") {
        video.preload = "auto";
        video.load();
      }
      apply();
    }, { rootMargin: "10% 0px" });
    io.observe(video);
    still.addEventListener("change", apply);
    return () => {
      io.disconnect();
      still.removeEventListener("change", apply);
    };
  }, []);

  return (
    <video
      ref={ref}
      className="h-full w-full object-cover"
      poster="/images/sunflower-wind-poster.jpg"
      muted
      loop
      playsInline
      preload="none"
      aria-label="Sunflowers and tall grass swaying in the wind against a blue sky"
    >
      <source src="/videos/sunflower-wind.webm" type="video/webm" />
      <source src="/videos/sunflower-wind.mp4" type="video/mp4" />
    </video>
  );
}
