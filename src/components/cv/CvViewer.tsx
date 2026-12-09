"use client";

import { useEffect, useRef, useState } from "react";
import { cvPage as cv } from "@/content/site";
import { CvSheet } from "./CvSheet";
import { CvDownload } from "./CvDownload";

/* The CV in front of everything: any link marked data-cv (the footer's CV icon, the menu's CV)
   opens the sheet in a dialog over the page, with Download PDF and Close. Esc, Close or a click
   beside the sheet puts it away. Without script the same links simply open /cv */
export function CvViewer() {
  const ref = useRef<HTMLDialogElement>(null);
  const [ready, setReady] = useState(false); // (the sheet is only rendered once it's first asked for)

  useEffect(() => {
    const dlg = ref.current;
    const open = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("[data-cv]");
      if (!a || !dlg || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      setReady(true);
      if (!dlg.open) {
        dlg.showModal();
        dlg.scrollTop = 0;
        window.__lenis?.stop();
      }
    };
    document.addEventListener("click", open);
    return () => document.removeEventListener("click", open);
  }, []);

  const close = () => {
    const dlg = ref.current;
    if (!dlg?.open) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return dlg.close();
    dlg.dataset.closing = "";
    window.setTimeout(() => {
      delete dlg.dataset.closing;
      dlg.close();
    }, 200);
  };

  return (
    <dialog
      ref={ref}
      className="cv-dialog"
      aria-labelledby="cv-dialog-name"
      data-lenis-prevent=""
      onClose={() => window.__lenis?.start()}
      onCancel={(e) => {
        e.preventDefault(); // (Esc: close with the same fade)
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget || (e.target as Element).classList.contains("cv-dialog-inner")) close();
      }}
    >
      <div className="cv-dialog-inner">
        <div className="cv-bar">
          <CvDownload />
          <button type="button" className="cv-close" onClick={close} aria-label={cv.labels.close}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        {ready && <CvSheet titleId="cv-dialog-name" />}
      </div>
    </dialog>
  );
}
