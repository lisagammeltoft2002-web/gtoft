/* The footer's "send": someone leaves their email and Lisa gets a mail with it.
   It sends through Resend when RESEND_API_KEY and CONTACT_TO are set (e.g. in Vercel's
   environment variables). Without them it answers 503 and the page opens the visitor's own
   mail app instead, so the form always leads somewhere. */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(req: Request) {
  let body: { email?: unknown; company?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "bad request" }, { status: 400 });
  }
  const email = typeof body.email === "string" ? body.email.trim() : "";
  // the hidden field: only bots fill it in. Say yes and send nothing.
  if (typeof body.company === "string" && body.company) return Response.json({ ok: true });
  if (!EMAIL.test(email) || email.length > 200) return Response.json({ error: "invalid email" }, { status: 400 });

  const key = process.env.RESEND_API_KEY, to = process.env.CONTACT_TO;
  if (!key || !to) return Response.json({ error: "not set up" }, { status: 503 });

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.CONTACT_FROM ?? "Portfolio <onboarding@resend.dev>",
      to: [to],
      reply_to: email,
      subject: `New contact from your portfolio: ${email}`,
      text: `${email} left their email on your portfolio and would like to hear from you.`,
    }),
  });
  if (!res.ok) return Response.json({ error: "send failed" }, { status: 502 });
  return Response.json({ ok: true });
}
