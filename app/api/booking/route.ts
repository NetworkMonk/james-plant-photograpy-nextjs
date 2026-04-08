import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'edge';

export async function POST(req: NextRequest) {
  const { env } = await (await import('@opennextjs/cloudflare')).getCloudflareContext();
  const { name, email, phone, date, session, message } = await req.json() as { name: string; email: string; phone?: string; date: string; session: string; message?: string };

  const body = [
    `Name: ${name}`,
    `Email: ${email}`,
    phone ? `Phone: ${phone}` : null,
    `Preferred date: ${date}`,
    `Session type: ${session}`,
    message ? `\nMessage:\n${message}` : null,
  ].filter(Boolean).join('\n');

  const cfEnv = env as CloudflareEnv;
  const apiKey = cfEnv.SMTP2GO_API_KEY ?? '';
  const sender = cfEnv.SMTP2GO_SENDER ?? '';
  const recipient = cfEnv.SMTP2GO_RECIPIENT ?? '';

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
