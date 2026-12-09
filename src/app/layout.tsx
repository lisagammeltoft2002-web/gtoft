import type { Metadata, Viewport } from "next";
import { Figtree } from "next/font/google";
import { contact, site } from "@/content/site";
import { SunFooter } from "@/components/home/SunFooter";
import { SiteNav } from "@/components/nav/SiteNav";
import { CvViewer } from "@/components/cv/CvViewer";
import { Intro } from "@/components/Intro";
import { INTRO_DECIDE } from "@/components/introDecide";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { Magnetic } from "@/components/motion/Magnetic";
import "./globals.css";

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
    <html lang="en" className={sans.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: INTRO_DECIDE }} />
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
        <SunFooter title={contact.title} email={site.email} linkedin={site.linkedin} cv="/cv" name={site.name} year={site.year} />
        {/* the CV, opened over any page from a data-cv link */}
        <CvViewer />
      </body>
    </html>
  );
}
