import { Resend } from 'resend';
import { NextRequest, NextResponse } from 'next/server';

// Resend only accepts a `from` on a domain verified in the Resend account.
// nancykacungira.com is not verified yet (no resend._domainkey DNS record), so
// we fall back to Resend's shared sandbox sender, which delivers reliably only
// to the Resend account owner. Once the domain is verified, set
// CONTACT_FROM_EMAIL in Vercel (e.g. 'Website Enquiry <enquiries@nancykacungira.com>')
// — no code change or redeploy needed.
const FROM_ADDRESS =
  process.env.CONTACT_FROM_EMAIL || 'Website Enquiry <onboarding@resend.dev>';

export async function POST(req: NextRequest) {
  const resend = new Resend(process.env.RESEND_API_KEY);
  const body = await req.json();
  const { firstName, lastName, email, organisation, enquiryType, message } = body;

  try {
    await resend.emails.send({
      from: FROM_ADDRESS,
      to: 'info@nancykacungira.com',
      replyTo: email,
      subject: `New Enquiry: ${enquiryType || 'General'} — ${firstName} ${lastName}`,
      html: `
        <h2>New enquiry from nancykacungira.com</h2>
        <table cellpadding="8" style="border-collapse:collapse;width:100%;max-width:600px">
          <tr><td><strong>Name</strong></td><td>${firstName} ${lastName}</td></tr>
          <tr><td><strong>Email</strong></td><td>${email}</td></tr>
          <tr><td><strong>Organisation</strong></td><td>${organisation || '—'}</td></tr>
          <tr><td><strong>Enquiry type</strong></td><td>${enquiryType || '—'}</td></tr>
          <tr><td><strong>Message</strong></td><td>${message || '—'}</td></tr>
        </table>
      `,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    // Without this, a rejected sender domain or expired key fails silently and
    // enquiries are lost with no trace in the Vercel logs.
    console.error('[contact] Resend send failed:', error);
    return NextResponse.json({ success: false, error: 'Failed to send email.' }, { status: 500 });
  }
}
