import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Figtree, Fraunces } from "next/font/google";
import { contact, site } from "@/content/site";
import { SunFooter } from "@/components/home/SunFooter";
import { SiteNav } from "@/components/nav/SiteNav";
import { Intro } from "@/components/Intro";
import { INTRO_DECIDE } from "@/components/introDecide";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { Magnetic } from "@/components/motion/Magnetic";
import "./globals.css";

/* Fraunces: a soft, slightly wonky old-style serif, warm and organic like the sunflowers.
   A fixed cut (semibold, softest, wonky, display size) baked from the variable font, so the
   letter shapes on screen match exactly what Headline measures. Licence: src/fonts/OFL.txt */
const frauncesDisplay = localFont({ src: "../fonts/fraunces-soft-wonk-600.woff2", variable: "--font-flower", weight: "600" });
/* Inter: the plain sans used for the bits of product UI inside the case studies, so they
   read like real interface, the way Linear shows its product */
/* the same Fraunces, but as a reading cut: regular weight, drawn for text sizes (optical
   size) and kept soft, for body text, links and small labels */
const frauncesText = Fraunces({ subsets: ["latin"], axes: ["opsz", "SOFT"], variable: "--font-text" });
/* the brand's one family: Figtree, soft and round like the cards, for everything (headings medium and a
   little tight, text regular). It keeps the old --font-ui name every rule uses */
const sans = Figtree({ subsets: ["latin"], variable: "--font-ui" });

/* the browser's own bar matches the page's grey */
export const viewport: Viewport = { themeColor: "#f5f5f4" };

export const metadata: Metadata = {
  title: site.name,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // the intro decides before the first paint whether it plays (see INTRO_DECIDE), so the
    // html element gets an attribute React didn't render
    <html lang="en" className={`${frauncesDisplay.variable} ${frauncesText.variable} ${sans.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: INTRO_DECIDE }} />
        <link rel="preload" as="image" href="/images/home/sunflowers/sf-intro.webp" />
      </head>
      <body>
        {/* keyboard users can jump straight past the menu */}
        <a href="#main" className="skip-link">Skip to content</a>
        <SmoothScroll />
        <Magnetic />
        <Intro />
        <SiteNav />
        {children}
        {/* every page ends with the sunflower footer */}
        <SunFooter title={contact.title} email={site.email} linkedin={site.linkedin} cv={site.cv} name={site.name} year={site.year} />
      </body>
    </html>
  );
}
