/* Prints the /cv page to public/lisa-gammeltoft-cv.pdf (one A4 page, real selectable text).
   Run while the site is running: `npm run cv:pdf` (default http://localhost:3000, or pass a
   base URL). Uses the Chrome already on this Mac through its DevTools protocol, no packages. */
import { spawn } from "node:child_process";
import { writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const base = process.argv[2] || "http://localhost:3000";
const out = new URL("../public/lisa-gammeltoft-cv.pdf", import.meta.url);
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const port = 9222 + Math.floor(Math.random() * 500);
const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${port}`, "--no-first-run", `--user-data-dir=${mkdtempSync(join(tmpdir(), "cv-pdf-"))}`, "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

try {
  let url;
  for (let i = 0; i < 50 && !url; i++) {
    try {
      url = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === "page")?.webSocketDebuggerUrl;
    } catch {}
    if (!url) await sleep(200);
  }
  const ws = new WebSocket(url);
  await new Promise((r) => ws.addEventListener("open", r));
  let id = 0;
  const pending = new Map();
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) (pending.get(m.id)(m), pending.delete(m.id));
  });
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });

  await send("Page.enable");
  await send("Page.addScriptToEvaluateOnNewDocument", { source: "try{sessionStorage.setItem('intro-seen','1')}catch(e){}" }); // (no intro over the sheet)
  await send("Page.navigate", { url: `${base}/cv` });
  await sleep(3000);
  await send("Runtime.evaluate", { expression: "document.fonts.ready", awaitPromise: true });
  const pdf = await send("Page.printToPDF", { preferCSSPageSize: true, printBackground: true, generateTaggedPDF: true, generateDocumentOutline: true, marginTop: 0, marginBottom: 0, marginLeft: 0, marginRight: 0 });
  if (!pdf.result) throw new Error(JSON.stringify(pdf.error));
  writeFileSync(out, Buffer.from(pdf.result.data, "base64"));
  console.log("saved", out.pathname);
  ws.close();
} finally {
  chrome.kill();
}
