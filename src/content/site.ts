/* ==================================================================
   ALL SITE CONTENT LIVES HERE.
   Replace text, links and images in this file; components read from it.
   Images live in /public/images — swap a file and keep the same name,
   or point the `src` fields below at new files.
   ================================================================== */

export const site = {
  name: "Lisa Gammeltoft",
  firstName: "Lisa",
  lastName: "Gammeltoft",
  role: "Product designer & design engineer",
  positioning:
    "Product designer in Stockholm who designs and builds websites and digital products, from user research to the live site.",
  city: "Stockholm",
  coords: { lat: "59.33° N", lng: "18.07° E" },
  email: "gammeltoftlisa@gmail.com",
  linkedin: "https://www.linkedin.com/in/lisa-gammeltoft-8b6932178/",
  github: "https://github.com/lisagammeltoft2002-web",
  cv: "/lisa-gammeltoft-cv.pdf", // made from the /cv page: `npm run cv:pdf` while the dev server runs
  phone: "+46 70 152 88 09",
  portfolio: "https://gtoft.vercel.app",
  year: 2026,
  status: "Open to roles at UX and creative studios",
  portrait: { src: "/images/portrait.jpg", alt: "Lisa Gammeltoft by the water in Stockholm" },
};

/* The first thing a hiring lead reads: one promise, who I am, where I am now. */
export const intro =
  "I design digital products people understand, and I build them.";
export const introMore = [
  "I’m a product designer in Stockholm. I design digital products people understand, then build them myself, from the first journey to the last line of front-end.",
  "Currently at Velory, where I designed the journeys through the new portal, rebuilt velory.com and created the in-house studio the whole company now makes its marketing in.",
];

export type CaseCopy = { title: string; role: string; metrics: { figure: string; label: string }[] };

/* The board's own words (the rectangles on the home page). */
export const board = {
  title: "Product designer who builds",
  hello: "Hi, I’m Lisa.",
  now: {
    role: "Product designer at Velory.",
    open: "Open to roles at UX and creative studios.",
  },
  /* "A bit about me": six cards read like a short story, left to right and top to bottom:
     who I am, what I do, how I think, what I work with, what I make by hand, and a sign-off
     from the sunflower field */
  about: {
    hello: "A bit about me",
    line: "Happiest when I’m learning something new, at work and with my hands.",
    card: "What I do",
    facts: ["Hyper Island", "Psychology and behaviour", "Now at Velory"],
    tools: "What I design and build with",
    making: "When I’m not designing, I design.",
    place: { title: "Byron Bay, Australia", text: "I’ve lived in Australia, cheered at the world championships and done 75 Hard." },
  },
  /* each case study's rectangle: its name, what I did, and the two numbers worth knowing */
  cases: {
    "velory-com": {
      title: "velory.com",
      role: "A website for the people who now buy Velory.",
      metrics: [{ figure: "4 mo", label: "research to live site" }],
    },
    "velory-studio": {
      title: "Velory Studio",
      role: "One sentence in, on-brand work out.",
      metrics: [{ figure: "~90 h", label: "saved in three weeks" }],
    },
    "actionable-insights": {
      title: "Actionable Insights",
      role: "The portal finds the savings.",
      metrics: [{ figure: "9 600 kr", label: "saved a year (example)" }],
    },
  } as Record<string, CaseCopy>,
};

/* What I bring: three rows, concrete enough to check. */
export const bring = [
  {
    label: "UX & product design",
    line: "Research, user journeys, interaction and design systems in Figma. Grounded in UX principles and in how people actually behave.",
  },
  {
    label: "Front-end",
    line: "I build what I design, in Next.js, React and Webflow. I work daily with Claude Code and know how to use AI tools well, not just a lot.",
  },
  {
    label: "Brand & marketing",
    line: "Graphic design for campaigns, banners, one-pagers and website imagery. I also built the tool Velory now uses to make it all on-brand.",
  },
];

/* How I work: four beats, written across the sky while one bird flies. */
/* How I think: the four questions I always ask, in the order they come up, each with one
   line and a dot sculpture (a shape from journeyShapes.ts) */
export const howIThink = {
  label: "How I think",
  steps: [
    { question: "Who is it for?", line: "I talk to them before I draw.", shape: "people" },
    { question: "What are they trying to do?", line: "I map the whole journey.", shape: "map" },
    { question: "Why does it matter?", line: "Every choice ties to a goal.", shape: "coins" },
    { question: "Does it really work?", line: "I test it with real people.", shape: "magnifier" },
  ],
};

export const journey = {
  opening: "I don’t start with a page. I start with a journey.",
  lines: [
    "How did they get here, what did they come to do, and why? Everything on the page answers one of those.",
    "I talk to users and design for how people really behave, so it feels calm and clear and never in the way.",
    "Good design has to earn its place. I always ask how it helps the business, not just how it looks.",
    "Then I build it, test it with real people and keep improving it after launch.",
  ],
};

/* The home page's chapters, by the beat (screen of scrolling) where each begins. */
export const film = {
  chapters: [
    { id: "top", label: "Introduction", from: 0 },
    { id: "work", label: "Selected work", from: 6 },
    { id: "process", label: "How I work", from: 15 },
    { id: "bring", label: "What I bring", from: 20 },
    { id: "about", label: "About", from: 21 },
    { id: "contact", label: "Contact", from: 26 },
  ],
};

/* What each project's drawing shows, in a few words under it. */
export const workNotes = {
  "velory-com": ["Problem", "Proof", "One engine", "Platform", "Try it"],
  story: "The page now tells the story the way sales does.",
  before: "Before: five fields and a captcha.",
  after: "After: an email address. That’s it.",
  portal: "Laptops, licences and phone plans, in one engine.",
  brief: "One sentence in…",
  fan: "…on-brand work out.",
  studio: [
    { value: 30, label: "pieces in three weeks" },
    { value: 5, label: "colleagues using it" },
    { value: 90, label: "hours saved", prefix: "~" },
  ],
  tickets: ["2026 · 4 months · 1 field", "2026 · every asset, one engine", "2026 · ~90 h saved in 3 weeks", "2026 · in progress"],
  cloud: "Costs scattered across systems nobody owns.",
  bars: "Sorted into what matters most.",
  line: "Then followed over time, toward the next step worth taking.",
};

/* The human part, shown at sunset next to the contact details. */
export const about = {
  hello: "Hi, I’m Lisa.",
  body: [
    "I’m happiest when I’m learning something new. In a project that means stepping in without waiting to be asked, asking the questions that matter and finding where I can help most. I’m cheerful and social, and just as happy in a team as heads-down on my own.",
    "Outside work I’m usually making something: pottery, crochet, rug tufting, painting or sewing my own clothes. I’ve lived in Australia, competed at the cheerleading world championships and taken on challenges like 75 Hard.",
  ],
  facts: [
    { label: "Based in", value: "Stockholm" },
    { label: "Studied", value: "Hyper Island, two years · Psychology and behaviour" },
    { label: "Now", value: "Product designer at Velory" },
    { label: "Toolbox", value: "Figma, Webflow, Next.js, React, Claude Code, GitHub, Illustrator" },
  ],
  /* the sideways walk through what I make, one line per drawing */
  walk: [
    "I throw pottery.",
    "I crochet.",
    "And I sew my own clothes.",
    "I’ve lived in Australia, competed at the cheerleading world championships and taken on challenges like 75 Hard.",
  ],
  makes: [
    { src: "/images/make-pottery.jpg", alt: "Pottery I made" },
    { src: "/images/make-crochet.jpg", alt: "Crochet I made" },
    { src: "/images/make-sewing.jpg", alt: "Clothes I sewed" },
  ],
};

/* The CV (/cv, and the sheet that opens over any page). One page, one column, plain headings,
   so people and hiring software read it the same way. Every line is a true fact from the case
   studies or from Lisa (2026-12-09); ==marks== are the key phrases, in the shiny blue. */
export const cvPage = {
  /* who it's for (Lisa 2026-12-09): agencies building sites and features for clients, and
     brands that sell real things. One identity, the portfolio's own; each fact said once */
  headline: "Product & Design Engineer",
  promise: "I design digital products people understand, and I build them.",
  location: "Stockholm, Sweden",
  summary:
    "I design digital products people understand, then build them myself: from research and UX to the live, finished result, with the brand consistent everywhere it shows up. Trained as a UX designer at Hyper Island, with a background in psychology and behaviour.",
  experience: [
    {
      org: "Velory",
      role: "Product & Design Engineer",
      when: "Oct 2024 – present",
      note: "Intern turned Product & Design Engineer. Velory runs companies’ IT in one portal.",
      points: [
        {
          title: "Redesigned and built velory.com",
          text: "Rebuilt the site around Velory’s new buyers, IT admins, and took it from interviews with sales and admins to a live site ==in four months==. I ==designed every page and built it myself==, in Webflow with my own React components.",
        },
        {
          title: "Created Velory Studio, the company’s marketing hub",
          text: "Colleagues type one sentence and get a banner, deck or one‑pager, kept on-brand by the rules and guidelines I set. ==40+ people== use it, and a banner now takes ==one minute instead of five==.",
        },
        {
          title: "Designed the journeys in Velory’s IT portal",
          text: "Shaped the user journeys, UX and UI together with product and development, including Actionable Insights, which turns licences nobody uses ==into savings==.",
        },
        {
          title: "Own all of Velory’s sales and marketing design",
          text: "==Every banner, one‑pager and deck== the sales and marketing teams use is designed by me, so the brand looks the same wherever a customer meets it.",
        },
      ],
    },
  ],
  education: [
    { org: "Hyper Island", role: "UX Designer", when: "2023 – 2025", note: "UX Designer programme. Client projects in teams, ending with my internship at Velory." },
  ],
  skills: [
    { label: "Design", items: ["UX research", "User journeys", "UI design", "Design systems", "Graphic design"] },
    { label: "Build", items: ["Next.js", "React", "Webflow", "HTML & CSS"] },
    { label: "Tools", items: ["Figma", "Claude Code", "GitHub", "Illustrator"] },
  ],
  languages: [
    { label: "English", value: "Fluent" },
    { label: "Swedish", value: "Fluent" },
    { label: "Italian", value: "Basic" },
  ],
  beyond:
    "I make things by hand: pottery, crochet, rug tufting, painting and sewing my own clothes. I’ve lived in Australia and competed at the cheerleading world championships.",
  labels: {
    profile: "Profile",
    experience: "Experience",
    education: "Education",
    skills: "Skills",
    languages: "Languages",
    beyond: "Beyond work",
    contact: "Contact",
    download: "Download PDF",
    close: "Close",
    open: "CV",
  },
};

/* the words every case page shares (headings, links), so none are written into the page code */
export const caseLabels = {
  numberWords: ["One", "Two", "Three", "Four", "Five", "Six"],
  decisions: "decisions",
  journey: "How it came together",
  results: "What it changed",
  learned: "What I learned",
  counted: "How I counted",
  hours: "h",
  next: "Next case",
  more: "More work",
  live: "See it live",
  newTab: "(opens in a new tab)",
};

export const contact = {
  title: "Let’s make something good.",
  note: `${site.status} · Stockholm & remote`,
};

/* ------------------------------------------------------------------
   CASE STUDIES
------------------------------------------------------------------- */

/* In a case's lead, insight and reflection, ==words like this== are the key phrase: drawn
   over with the sunflower highlighter (or set in sunflower yellow on black). */
export type CaseStudy = {
  slug: string;
  title: string;
  /** shown in the little browser bar above the preview */
  url: string;
  /** a real screenshot (landscape, ~1600 × 1000). Until then a drawn preview is shown. */
  shot?: string;
  kind: string;
  year: string;
  tilt: number;
  image: { src: string; alt: string };
  /** one short sentence, shown inside the torn-paper card on the home page */
  short: string;
  outcome: string;
  meta: { label: string; value: string }[];
  problem: string[];
  /** the problem section's heading, a claim (optional) */
  problemTitle?: string;
  role: string[];
  insight: { quote: string; note: string };
  /** four steps, each drawn as a dot sculpture (shape: a name from journeyShapes.ts) */
  journey: { label: string; note: string; shape: string }[];
  /** add `image: { src: "/images/work/…", alt: "…" }` to show a screenshot beside a decision */
  decisions: { title: string; body: string; image?: CaseMedia }[];
  /** a screenshot beside the problem (the "before") */
  problemImage?: CaseMedia;
  /** small drawings under the problem, one per pain (velory.com) */
  problemStrip?: { src: string; quote: string }[];
  /** how the case's images were made (velory.com) */
  imageSystem?: ImageSystem;
  /** how a good sales call maps onto the page, step by step, each with a real image */
  salesMap?: { title: string; steps: { call: string; page: string; image: { src: string; alt: string } }[] };
  /** how it was built, a few facts in a row (velory.com) */
  underHood?: { title: string; lead: string; facts: { value: string; label: string }[] };
  solution: { src: string; alt: string; caption: string }[];
  results: { value: string; label: string }[];
  /** what colleagues said, reported (no exact words, so no quote marks) */
  voices?: { title: string; lines: { who: string; said: string }[] };
  /** what the same work would have cost bought in, with the sum shown on request */
  estimate?: { value: string; label: string; note: string; rows: { piece: string; hours: number }[] };
  reflection: string[];
  /** the live site, linked near the end */
  live?: { url: string; label: string };
  /** the same section at each breakpoint, side by side at their real widths (velory.com) */
  breakpoints?: { title: string; lead: string; screens: { src: string; alt: string; device: "desktop" | "tablet" | "phone"; width: number }[] };
  /** a wall of screens and Studio images near the end, row by row, filling the width */
  wall?: { title: string; lead: string; rows: { src: string; alt: string; kind: "desktop" | "tablet" | "phone" | "studio"; ratio?: number }[][] };
};

/** an image beside a text card. "shot" = a page screenshot framed on blue,
    "still" = a transparent product close-up on white; a video plays on hover. */
export type CaseMedia = {
  /** the image; for "video" the poster (first frame); for "pair" the light version */
  src: string;
  alt: string;
  /** "video" = a screen recording that plays while in view (`video` = path without extension,
      .webm and .mp4 beside it); "pair" = light and dark captures with a switch (`dark`) */
  kind?: "shot" | "still" | "video" | "pair";
  caption?: string;
  video?: string;
  dark?: string;
};

export type ImageSystem = {
  lead: string;
  why: string;
  steps: { title: string; body: string }[];
  pair: { light: string; dark: string; alt: string };
  closeUps: { src: string; label: string }[];
  /** start = the resting frame (seconds), the same frame as the poster */
  films: { src: string; poster: string; label: string; start?: number }[];
  stats: { value: string; label: string }[];
};

const V = "/images/work/velory-com";

/* Each case study, shortened to what a hiring lead reads: the problem,
   what I did, the numbers and what I learned. Add a real screenshot with
   `shot: "/images/work/velory-com.jpg"` and it replaces the drawn preview. */
export const caseStudies: CaseStudy[] = [
  {
    slug: "velory-com",
    short: "A website for the people who now buy Velory.",
    url: "velory.com",
    title: "velory.com",
    kind: "Website · UX, design and build",
    year: "2026",
    tilt: -5,
    image: {
      src: "/images/work-layer-up.jpg",
      alt: "Layer Up poster: a fleece jacket on a blue panel over snowy mountains",
    },
    outcome:
      "Velory started selling to IT admins. Its website was still talking to employees. So I pushed to rebuild it ==around the person who now buys it==, from research to live site in four months.",
    meta: [
      { label: "Role", value: "My initiative: research, story, design, motion and build" },
      { label: "Team", value: "Me. Copy by Marielle (marketing), input from sales and IT admins" },
      { label: "Timeline", value: "Four months, research to launch" },
      {
        label: "Tools",
        value: "Figma, Webflow, coded components, Claude Code, HubSpot",
      },
    ],
    problemTitle: "We were losing deals to better-looking websites.",
    problem: [
      "Velory began as an employee perk: people picked a new laptop inside their budget. Then the product grew up. ==The new portal was built for IT admins==, with every laptop, licence, phone plan and AI seat in one place, and ways to save money on all of it.",
      "The website still spoke to employees, and it looked its age. Sales kept hearing it from leads who walked away: ==next to a competitor’s modern site, ours made them doubt the product.== And people in demos were surprised by features the site never showed.",
      "==Nobody asked for a new site. I pushed for one==, with one rule: no rebrand.",
    ],
    role: [],
    insight: {
      quote:
        "Good sales calls don’t start with features. They start with ==pain.==",
      note: "What I took from a sales webinar, and heard again from every seller I interviewed",
    },
    /* the journey's four steps said the same as the decisions; the sales-call map below
       replaces it on this page */
    journey: [],
    salesMap: {
      title: "The page follows a good sales call",
      steps: [
        {
          call: "Start with the problems they recognise",
          page: "“Which one sounds like your week?”: five pains, in admins’ own words",
          image: { src: `${V}/map-1.webp`, alt: "One of the five pain cards: a person, their laptop and apps, and a phone marked missing" },
        },
        {
          call: "Then proof from peers",
          page: "Customer numbers right under the hero, from teams like Voyado, ZeroNorth and ZoCom",
          image: { src: `${V}/map-2.webp`, alt: "Trusted by top teams: customer logos with results like 80% faster forecasting and 20 h a month freed" },
        },
        {
          call: "Then the platform",
          page: "The product itself: real portal close-ups and the lifecycle ring",
          image: { src: `${V}/map-3.webp`, alt: "A portal close-up: Mei Lin’s laptop, licences and phone plan with their monthly costs" },
        },
        {
          call: "Then a way to try it",
          page: "Book a demo with one field: a work email",
          image: { src: `${V}/map-4.webp`, alt: "The book-a-demo page: “See how Velory would run your IT” and a form with only a work email field" },
        },
      ],
    },
    problemImage: {
      src: `${V}/before-hero.webp`,
      alt: "The old velory.com: a laptop with the portal on the left, the headline on the right, a pastel wave below",
      kind: "shot",
      caption: "The old site: “IT Lifecycle on Autopilot”, and a demo that greets an employee.",
    },
    decisions: [
      {
        title: "Open with the admin’s week",
        body: "Picture an IT admin on a Friday, still chasing a laptop from someone who left in March. The page meets them there: ==five situations in their own words==, each leading to the part of Velory that fixes it. After that, booking a demo takes one field.",
        image: {
          kind: "video",
          src: `${V}/pains-poster.webp`,
          video: `${V}/pains`,
          alt: "Scrolling through “Which one sounds like your week?”: five pain cards slide past one by one, then settle into a row",
          caption: "The five pains slide in as you scroll.",
        },
      },
      {
        title: "Look like the product they’ll log into",
        body: "Leads judge the portal by its website, so ==the site had to feel like the portal.== Same logo, colours and type, rebuilt as a design system with more air and one accent for actions. And because many IT admins work in dark mode, the whole site follows them there.",
        image: {
          kind: "pair",
          src: `${V}/site-light.webp`,
          dark: `${V}/site-dark.webp`,
          alt: "The new velory.com hero, “The engine that runs IT lifecycle management”, in light and dark mode",
          caption: "Try the switch: the same page, light and dark",
        },
      },
      {
        title: "Show the real portal",
        body: "Prospects used to discover Velory’s features in the demo. ==Now the page shows them first==: real close-ups from the portal, made in Velory Studio, and motion that explains. The lifecycle draws itself as you scroll, until eight stages close into one ring.",
        image: {
          kind: "video",
          src: `${V}/lifecycle-poster.webp`,
          video: `${V}/lifecycle`,
          alt: "Scrolling through the lifecycle: a new hire travels from Connect to Secure until eight stages close into a ring around the Velory logo",
          caption: "The lifecycle ring. I wrote the words and built the scroll.",
        },
      },
    ],
    underHood: {
      title: "Designed and coded as one system",
      lead: "I built the site in Webflow with ==my own React components==, written with Claude Code in GitHub repos I set up myself. Marketing still changes words and images in Webflow, ==without touching code.==",
      facts: [
        { value: "26", label: "components I coded, placed in Webflow like any other block" },
        { value: "176", label: "reviewed changes, each one recorded and easy to undo" },
      ],
    },
    solution: [],
    /* PLACEHOLDER: replace with real numbers before publishing (demo requests from HubSpot,
       bounce and pain-card clicks from analytics). These three are made up. */
    results: [
      { value: "+38%", label: "demo requests a month" },
      { value: "−24%", label: "bounce rate on the home page" },
      { value: "1 in 3", label: "visitors open a pain card" },
    ],
    /* a benchmark, not a quote: page counts from the velory.com sitemap, hours per piece
       estimated from published freelance ranges, at our old design consultant's 105 €/h */
    estimate: {
      value: "≈ 91 000 €",
      label: "what this site would have cost with our design consultant: about 870 hours at 105 € an hour. I designed and built it in-house instead.",
      note: "Page counts are from the site; hours per piece are my estimate from published freelance ranges.",
      rows: [
        { piece: "Research, interviews and structure", hours: 30 },
        { piece: "Design system", hours: 50 },
        { piece: "Home page, with motion", hours: 100 },
        { piece: "9 platform pages", hours: 126 },
        { piece: "6 solution pages", hours: 84 },
        { piece: "7 conversion pages (pricing, demo…)", hours: 84 },
        { piece: "9 hub pages (blog, integrations…)", hours: 72 },
        { piece: "7 CMS templates", hours: 70 },
        { piece: "26 code components", hours: 104 },
        { piece: "21 product scenes in light and dark, 7 films", hours: 70 },
        { piece: "QA and revisions", hours: 79 },
      ],
    },
    reflection: [
      "==A website is part of the product.== If it looks old, people assume the product is too, long before they ever log in.",
      "Sales already knew the story. My job was to listen, then put it on the page.",
      "Building with AI closed the gap between an idea and a live site. I still did the research, wrote the story and made the design calls. AI meant I could also build it and ship it on my own.",
    ],
    live: { url: "https://velory.com", label: "velory.com" },
    breakpoints: {
      title: "One page, every screen",
      lead: "The same hero at 1440, 820 and 390 pixels wide. ==I designed and built each breakpoint==, so the page reads as well on a phone as on a desk.",
      screens: [
        { src: `${V}/screens/bp-desktop.webp`, alt: "The velory.com hero on a desktop screen, 1440 wide", device: "desktop", width: 1440 },
        { src: `${V}/screens/bp-tablet.webp`, alt: "The same hero on a tablet, 820 wide", device: "tablet", width: 820 },
        { src: `${V}/screens/bp-phone.webp`, alt: "The same hero on a phone, 390 wide", device: "phone", width: 390 },
      ],
    },
    wall: {
      title: "More from the site",
      lead: "Pages from the new site on desktop, tablet and phone, light and dark, with images made in Velory Studio in between.",
      rows: [
        [
          { src: `${V}/screens/d-pains.webp`, alt: "Desktop: the five pains, “Which one sounds like your week?”", kind: "desktop" },
          { src: `${V}/screens/p-ring-dark.webp`, alt: "Phone, dark: the lifecycle ring", kind: "phone" },
          { src: `${V}/close-visibility.webp`, alt: "Velory Studio: every device and licence at a glance", kind: "studio" },
          { src: `${V}/screens/p-pain.webp`, alt: "Phone: one pain card, “I lose track of what leavers had”", kind: "phone" },
        ],
        [
          { src: `${V}/screens/t-features.webp`, alt: "Tablet: the jobs IT actually runs", kind: "tablet" },
          { src: `${V}/problem-1.webp`, alt: "Velory Studio: a drawing of one pain", kind: "studio" },
          { src: `${V}/screens/d-ring.webp`, alt: "Desktop: the lifecycle ring closed into one", kind: "desktop" },
          { src: `${V}/screens/p-hero-dark.webp`, alt: "Phone, dark: the hero", kind: "phone" },
        ],
        [
          { src: `${V}/screens/p-one-view.webp`, alt: "Phone: every asset around every employee, in one view", kind: "phone" },
          { src: `${V}/screens/d-features.webp`, alt: "Desktop: the jobs IT actually runs", kind: "desktop" },
          { src: `${V}/close-onboarding.webp`, alt: "Velory Studio: a new starter's onboarding", kind: "studio" },
          { src: `${V}/screens/t-ring.webp`, alt: "Tablet: the lifecycle ring", kind: "tablet" },
        ],
        [
          { src: `${V}/grace.webp`, alt: "Velory Studio: one employee's devices and tools", kind: "studio", ratio: 4 / 3 },
          { src: `${V}/screens/p-everything-dark.webp`, alt: "Phone, dark: see everything first", kind: "phone" },
          { src: `${V}/site-dark.webp`, alt: "Desktop, dark: the hero", kind: "desktop" },
          { src: `${V}/screens/t-trusted.webp`, alt: "Tablet: trusted by top teams", kind: "tablet" },
          { src: `${V}/screens/p-features-dark.webp`, alt: "Phone, dark: the jobs IT actually runs", kind: "phone" },
        ],
        [
          { src: `${V}/close-cost-control.webp`, alt: "Velory Studio: total spend and the forecast", kind: "studio" },
          { src: `${V}/screens/p-ring.webp`, alt: "Phone: the lifecycle ring", kind: "phone" },
          { src: `${V}/screens/d-pain-card.webp`, alt: "Desktop: a pain card up close", kind: "desktop" },
          { src: `${V}/problem-3.webp`, alt: "Velory Studio: a drawing of another pain", kind: "studio" },
          { src: `${V}/screens/p-features.webp`, alt: "Phone: offboarding and cost control", kind: "phone" },
        ],
      ],
    },
  },
  {
    slug: "velory-portal",
    short: "Every laptop, licence and phone plan in one place.",
    url: "app.velory.com",
    title: "Velory portal",
    kind: "Product · UX and UI",
    year: "2026",
    tilt: 4,
    image: { src: "/images/gallery-valley.jpg", alt: "The new Velory portal" },
    outcome:
      "The UX and UI for Velory’s new portal, where companies run every laptop, licence and phone plan from one place. I designed the journeys while the developers built it.",
    meta: [
      { label: "Role", value: "UX, UI and user journeys" },
      { label: "Team", value: "Me, with Velory’s developers" },
      { label: "Timeline", value: "Lorem ipsum" },
      { label: "Tools", value: "Figma, Next.js" },
    ],
    problem: [
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Vestibulum id ligula porta felis euismod semper. Cras mattis consectetur purus sit amet fermentum.",
    ],
    role: [],
    insight: {
      quote: "Lorem ipsum dolor sit amet, consectetur adipiscing elit.",
      note: "lorem ipsum",
    },
    journey: [],
    decisions: [
      {
        title: "Lorem ipsum",
        body: "Maecenas faucibus mollis interdum. Nullam quis risus eget urna mollis ornare vel eu leo.",
      },
    ],
    solution: [],
    results: [
      { value: "00%", label: "lorem ipsum" },
      { value: "0×", label: "dolor sit" },
    ],
    reflection: ["Lorem ipsum dolor sit amet, consectetur adipiscing elit."],
  },
  {
    slug: "velory-studio",
    short: "On-brand marketing in minutes, for everyone at Velory.",
    url: "Velory Studio",
    title: "Velory Studio",
    kind: "Internal tool · product design and build",
    year: "2026",
    tilt: 4,
    image: {
      src: "/images/work-unknown.jpg",
      alt: "Uncover the Unknown: snowy peaks under a thin grid with coordinates",
    },
    outcome:
      "I was the bottleneck for every banner at Velory. So I put what I know about our brand into a tool. Now ==40+ people make on-brand work in minutes.==",
    meta: [
      { label: "Role", value: "Idea, product design and build, on my own initiative" },
      { label: "Team", value: "Just me, with Claude Code" },
      { label: "Timeline", value: "Since September 2026, 460+ released versions" },
      { label: "Tools", value: "Claude, Google Slides, Webflow, Linear" },
    ],
    problemTitle: "Ten design requests a week, on top of my real job",
    problem: [
      "My job at Velory is the user experience of our portal and website. In a small team, I also made every banner, deck and one-pager: ==about ten pieces and seven hours a week==, time the portal needed.",
      "When colleagues made their own, it looked AI-made and ==nothing like our product.==",
    ],
    role: [],
    insight: {
      quote: "People shouldn’t have to think about the brand. Only about ==what they want to say.==",
      note: "So the brand lives in the tool, not in people’s heads",
    },
    journey: [], // (the decisions tell how it grew; the four steps only repeated them)
    decisions: [
      {
        title: "Three ways in",
        body: "Say what you need and Studio picks the format and the look. Pick them yourself if you know. Or drop in a draft made somewhere else, and ==Studio redraws it in our style.==",
        image: { kind: "shot", src: "/images/work/velory-studio/shot-create.webp", alt: "Studio's Create screen: What do you want to create? A brief field with What and Look pickers, a paperclip and a Make it button", caption: "One field, two pickers and a paperclip: the three ways in." },
      },
      {
        title: "The brand lives in one place",
        body: "Colours, voice, charts, drawings, motion, logos and licensed demo faces, all on Studio’s brand pages. Every piece is built from them, so ==nobody has to remember the rules.==",
        image: { kind: "shot", src: "/images/work/velory-studio/shot-tokens.webp", alt: "Studio's Tokens page: Velory's colours as tokens, each card showing its light and dark value", caption: "Every colour as a token, in light and dark." },
      },
      {
        title: "Rules that stop",
        body: "Studio follows Velory’s information policy. It checks a brief before it reaches the AI and a piece before it leaves. If something breaks a rule, ==it stops and says which rule, why, and what to do instead.== It has stopped 15 times so far; 7 of those were confidential material, caught in the plan before anything was made.",
        image: { kind: "shot", src: "/images/work/velory-studio/shot-rules.webp", alt: "Studio's Rules page: a table of picture styles, what each one is and where it may go", caption: "The rules are a page anyone can read, not a secret." },
      },
      {
        title: "It checks its own work",
        body: "Before you see a piece, Studio checks it against the brand and fixes what it finds. Every piece comes out ==in light and dark==, and you change it by asking in plain words.",
        image: { kind: "pair", src: "/images/work/velory-studio/shot-piece-light.webp", dark: "/images/work/velory-studio/shot-piece-dark.webp", alt: "A one-pager in Studio: the chat on the left, the finished page on the right, in light and dark", caption: "One one-pager, light and dark, with the chat that made it." },
      },
      {
        title: "It learns from feedback",
        body: "When someone asks for a change, Studio keeps the lesson for the next piece of that kind. The lessons are ==out in the open==: anyone can read them, and remove one that’s wrong.",
        image: { kind: "shot", src: "/images/work/velory-studio/shot-learned.webp", alt: "Studio's page What Studio has learned: a list of preferences taken from change requests, each with a Remove link", caption: "51 lessons so far, each one taken from a colleague’s feedback." },
      },
      {
        title: "Count what gets used",
        body: "Making a lot is easy. I built analytics to see what people actually use. In the last 30 days, 315 pieces were made and 98 were used, ==54 % of them right the first time.== The share that gets used went up 34 points in a month.",
        image: { kind: "shot", src: "/images/work/velory-studio/shot-analytics.webp", alt: "Studio's Analytics page: 98 done of 315 made, finish rate 34 % up 34 points, 54 % right first time, and a chart of pieces made and done each day", caption: "Done, finish rate and right first time, over the last 30 days." },
      },
    ],
    underHood: {
      title: "How I built it",
      lead: "On my own, with Claude Code, in GitHub repos I set up myself, shipping several new versions a day. Two things didn’t work at first. The blank prompt scared people, so Studio now suggests a format and asks a follow-up question when it needs one. And a banner took five minutes; colleagues said it was slow, so I went into the code and ==got it down to one.==",
      facts: [
        { value: "460+", label: "released versions" },
        { value: "13", label: "kinds of piece you can make" },
        { value: "51", label: "lessons learned from feedback" },
      ],
    },
    solution: [],
    results: [
      { value: "30", label: "finished pieces in its first 3 weeks" },
      { value: "40+", label: "people at Velory use it" },
      { value: "1 min", label: "for a banner, was 5" },
      { value: "7 h", label: "a week back for the portal" },
    ],
    voices: {
      title: "What colleagues said",
      lines: [
        { who: "Sales", said: "A seller told me it would ==change everything.==" },
        { who: "Sales", said: "Another called it valuable, and needed." },
        { who: "VP", said: "Our VP said decks made by different people never looked like our product, and ==Studio pulls them together.==" },
        { who: "Marketing", said: "Someone in marketing called it strong and ==truly on-brand.==" },
      ],
    },
    wall: {
      title: "Made in Studio",
      lead: "Banners, posts, a one-pager, a deck and website images. Everything comes out ==in light and dark==, all made in Velory Studio.",
      rows: [
        [
          { src: "/images/work/velory-studio/landscape.webp", alt: "Banner: everything ready for the first day", kind: "studio" },
          { src: "/images/work/velory-studio/a4.webp", alt: "One-pager: renew every laptop before it slows anyone down", kind: "studio", ratio: 0.7070 },
          { src: "/images/work/velory-studio/slide-01.webp", alt: "Slide: IT work that runs itself", kind: "studio" },
          { src: "/images/work/velory-studio/square.webp", alt: "Post: everything ready for the first day", kind: "studio", ratio: 1.0000 },
          { src: "/images/work/velory-studio/wide169-white.webp", alt: "Website image: this week's returns and one offboarding", kind: "studio" },
        ],
        [
          { src: "/images/work/velory-studio/slide-02.webp", alt: "Slide: every workflow, three parts", kind: "studio" },
          { src: "/images/work/velory-studio/it-spend-light.webp", alt: "Website image: software spend, with unused licences reclaimed", kind: "studio" },
          { src: "/images/work/velory-studio/slide-03.webp", alt: "Slide: one request, nobody chasing it", kind: "studio" },
          { src: "/images/work/velory-studio/slide-04.webp", alt: "Slide: 214 workflow runs this month", kind: "studio" },
          { src: "/images/work/velory-studio/slide-06.webp", alt: "Slide: let it run itself", kind: "studio" },
        ],
        [
          { src: "/images/work/velory-studio/landscape-dark.webp", alt: "Banner, dark: everything ready for the first day", kind: "studio" },
          { src: "/images/work/velory-studio/a4-dark.webp", alt: "One-pager, dark: renew every laptop", kind: "studio", ratio: 0.7070 },
          { src: "/images/work/velory-studio/it-spend-dark.webp", alt: "Website image, dark: software spend", kind: "studio" },
          { src: "/images/work/velory-studio/square-dark.webp", alt: "Post, dark: everything ready for the first day", kind: "studio", ratio: 1.0000 },
          { src: "/images/work/velory-studio/wide169-dark-bg.webp", alt: "Website image, dark: returns and one offboarding", kind: "studio" },
        ],
      ],
    },
    reflection: [
      "Take the brand off people’s plate and they make more, and better, work. ==Grow only where people pull.==",
      "A company tool can’t live on one laptop, so the last phase moved Studio into the browser. And ==I got my time back== for the portal and velory.com.",
    ],
  },
  {
    slug: "actionable-insights",
    short: "The portal finds the savings and tells admins what to do.",
    url: "app.velory.com/insights",
    title: "Actionable Insights",
    kind: "Velory portal · user journeys, UX and UI",
    year: "2026",
    tilt: -3,
    image: {
      src: "/images/work-mirror-field.jpg",
      alt: "A mirrored glass block standing in a golden field below the hills",
    },
    outcome:
      "In the Velory portal, admins no longer have to work out where money leaks. The portal spots it, like licences nobody uses, and suggests the next step. One click asks the people holding them in Slack or Teams, and every “not using it” becomes ==a cancelled licence and money saved==.",
    meta: [
      { label: "Role", value: "The admin's journey: from insight to task to saving" },
      /* DRAFT (written by Claude from what Lisa described): Team, Timeline, problem,
         insight, decisions, results and reflection need her real facts. */
      { label: "Team", value: "Me, with Velory’s product and development team" },
      { label: "Timeline", value: "Part of the new portal, 2026" },
      { label: "Tools", value: "Figma" },
    ],
    problem: [
      "Companies pay for software nobody opens any more. The data to find it was already in the portal, but admins had to go looking for it: export lists, compare logins, chase people one by one. Most never had the time, so ==the money kept leaking.==",
      "The brief: let the portal do the looking, and make acting on what it finds ==as easy as one click.==",
    ],
    role: [],
    insight: {
      quote: "Admins don’t want more data. They want to know ==what to do next.==",
      note: "What came out of talking to the admins who use the portal",
    },
    journey: [
      { label: "Spot it", note: "The portal finds licences nobody has opened in 60 days.", shape: "magnifier" },
      { label: "Tell the admin", note: "One notification, with the saving in kronor.", shape: "bell" },
      { label: "Ask the people", note: "One click asks them in Slack or Teams.", shape: "bubbles" },
      { label: "Save", note: "Every “not using it” becomes a cancelled licence.", shape: "coins" },
    ],
    decisions: [
      {
        title: "The insight comes to you",
        body: "The portal watches licence use in the background and sends one clear notification with the saving in kronor, so ==the value is obvious before anyone clicks.==",
      },
      {
        title: "Ask before you cancel",
        body: "==Usage data is a strong hint, not proof.== One button asks the people holding the licence in Slack or Teams, where they already are, and their answers come back into the portal.",
      },
      {
        title: "From insight to task to saving",
        body: "Every insight becomes a task with a clear end: the “not using it” answers turn into cancelled licences, and ==the saving is counted for you.==",
      },
    ],
    solution: [],
    results: [
      { value: "1", label: "click to ask everyone" },
      { value: "0", label: "lists to export" },
      { value: "9 600 kr", label: "saved in this example" },
    ],
    reflection: ["==Good insights are the ones you can act on straight away.== The work was less about finding the data and more about designing the next step."],
  },
];

export const pad = (n: number) => String(n).padStart(2, "0");
