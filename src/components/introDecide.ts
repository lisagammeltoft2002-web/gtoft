/* Runs in the page's head, before anything is drawn: should the intro play? Once per visit
   (per browser tab), never with reduced motion. It marks the page html[data-intro="play"], so
   the CSS can keep the site hidden behind the intro from the very first frame (no flash of
   the page before it starts); otherwise "skip". Only when it plays does it fetch the intro's
   flower picture (ahead, as a preload): a visit that skips the intro never downloads it. */
export const INTRO_DECIDE = `(function(){try{var d=document.documentElement;var still=window.matchMedia("(prefers-reduced-motion: reduce)").matches;var seen=sessionStorage.getItem("intro-seen");d.dataset.intro=(still||seen)?"skip":"play";if(d.dataset.intro==="play"){var l=document.createElement("link");l.rel="preload";l.as="image";l.href="/images/home/sunflowers/sf-intro.webp";document.head.appendChild(l);}}catch(e){document.documentElement.dataset.intro="skip";}})();`;
