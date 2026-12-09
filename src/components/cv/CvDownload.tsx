import { cvPage as cv, site } from "@/content/site";

/* an icon button (its name, "Download PDF", for screen readers and as a tooltip): the PDF of the same sheet, saved with a name a recruiter can find again */
export function CvDownload() {
  return (
    <a className="cv-download" href={site.cv} download="Lisa-Gammeltoft-CV.pdf" aria-label={cv.labels.download} title={cv.labels.download}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19.5h14" />
      </svg>
    </a>
  );
}
