import type { Metadata } from "next";
import { site, cvPage } from "@/content/site";
import { CvSheet } from "@/components/cv/CvSheet";
import { CvDownload } from "@/components/cv/CvDownload";

export const metadata: Metadata = {
  title: `CV · ${site.name}`,
  description: `${site.name}, ${cvPage.headline}. ${cvPage.promise}`,
};

/* the CV on its own page (where the sheet's link leads without script, and what the PDF is
   printed from: `npm run cv:pdf`) */
export default function CvRoute() {
  return (
    <main id="main" className="cv-page">
      <div className="cv-bar">
        <CvDownload />
      </div>
      <CvSheet titleId="cv-name" />
    </main>
  );
}
