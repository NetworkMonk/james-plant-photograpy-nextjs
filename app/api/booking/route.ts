import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'edge';

export async function POST(req: NextRequest) {
  const { env } = await (await import('@opennextjs/cloudflare')).getCloudflareContext();
  const { name, email, phone, date, session, message } = await req.json();

  const body = [
    `Name: ${name}`,
    `Email: ${email}`,
    phone ? `Phone: ${phone}` : null,
    `Preferred date: ${date}`,
    `Session type: ${session}`,
    message ? `\nMessage:\n${message}` : null,
  ].filter(Boolean).join('\n');

  const apiKey = (env as Record<string, string>).SMTP2GO_API_KEY ?? '';
  const sender = (env as Record<string, string>).SMTP2GO_SENDER ?? '';
  const recipient = (env as Record<string, string>).SMTP2GO_RECIPIENT ?? '';

  const res = await fetch('https://api.smtp2go.com/v3/email/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: apiKey,
      sender,
      to: [recipient],
      subject: `Booking enquiry — ${session} — ${date}`,
      text_body: body,
    }),
  });

  const json = await res.json() as { data?: { succeeded?: number } };
  if (json.data?.succeeded === 1) {
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ ok: false }, { status: 500 });
}
