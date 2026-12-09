import { cvPage as cv, site } from "@/content/site";
import { marked } from "@/components/case/marks";

/* The CV as one A4 sheet: a white page with a grey card running its full height on the left
   (her photo, how to reach her, skills, languages)
   and the story on the white (name, role in blue, profile, work, beyond work). Blue only for
   the role and the results inside the text, so a quick read finds the outcomes.
   Reading order in the code is the order that matters (name, profile, experience, then the
   side card), so people, screen readers and hiring software read it the same way; the grid
   puts the card on the left. On phones it's one column. Used by /cv (and its PDF) and by
   the CV viewer. */
const bare = (url: string) =>
  url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

function Contact() {
  const rows = [
    { text: site.email, href: `mailto:${site.email}` },
    { text: site.phone, href: `tel:${site.phone.replace(/\s/g, "")}` },
    { text: bare(site.portfolio), href: site.portfolio },
    { text: "LinkedIn", href: site.linkedin },
    { text: cv.location },
  ];
  return (
    <ul className="cv-contact">
      {rows.map((c) => (
        <li key={c.text}>
          {c.href ? (
            <a
              href={c.href}
              target={c.href.startsWith("http") ? "_blank" : undefined}
              rel="noreferrer"
            >
              {c.text}
              {c.href.startsWith("http") && (
                <span className="sr-only"> (opens in a new tab)</span>
              )}
            </a>
          ) : (
            c.text
          )}
        </li>
      ))}
    </ul>
  );
}

export function CvSheet({ titleId }: { titleId?: string }) {
  return (
    <article className="cv-sheet" aria-labelledby={titleId}>
      <div className="cv-main">
        <header className="cv-head">
          {/* (on phones the photo sits by the name; on the page it's at the top of the card) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="cv-photo cv-photo-sm" src={site.portrait.src} alt="" width={380} height={475} />
          <div>
            <h1 id={titleId} className="cv-name">{site.name}</h1>
            <p className="cv-role">{cv.headline}</p>
          </div>
        </header>

        <p className="cv-profile">{marked(cv.summary)}</p>

        {cv.experience.map((x) => (
          <section key={x.org} className="cv-section">
            <h2 className="cv-h2">{cv.labels.experience}</h2>
            <div className="cv-job-head">
              <h3 className="cv-job">{x.org}</h3>
              <span className="cv-when">{x.when}</span>
            </div>
            <p className="cv-note">{x.note}</p>
            <ul className="cv-points">
              {x.points.map((pt) => (
                <li key={pt.title}>
                  <h4>{pt.title}</h4>
                  <p>{marked(pt.text)}</p>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <section className="cv-section">
          <h2 className="cv-h2">{cv.labels.education}</h2>
          {cv.education.map((e) => (
            <div key={e.org}>
              <div className="cv-job-head">
                <h3 className="cv-job">{e.org}</h3>
                <span className="cv-when">{e.when}</span>
              </div>
              <p className="cv-note">{e.note}</p>
            </div>
          ))}
        </section>

        <section className="cv-section cv-beyond">
          <h2 className="cv-h2">{cv.labels.beyond}</h2>
          <p>{cv.beyond}</p>
        </section>
      </div>

      <aside className="cv-side">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="cv-photo cv-photo-lg" src={site.portrait.src} alt={site.portrait.alt} width={380} height={475} />

        <section className="cv-side-block">
          <h2 className="cv-h2">{cv.labels.contact}</h2>
          <Contact />
        </section>

        <section className="cv-side-block">
          <h2 className="cv-h2">{cv.labels.skills}</h2>
          <ul className="cv-skills">
            {cv.skills.flatMap((g) => g.items).map((it) => (
              <li key={it}>{it}</li>
            ))}
          </ul>
        </section>

        <section className="cv-side-block">
          <h2 className="cv-h2">{cv.labels.languages}</h2>
          <ul className="cv-langs">
            {cv.languages.map((l) => (
              <li key={l.label}>
                <span>{l.label}</span>
                <span className="cv-muted">{l.value}</span>
              </li>
            ))}
          </ul>
        </section>
      </aside>
    </article>
  );
}
