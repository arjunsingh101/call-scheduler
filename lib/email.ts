import nodemailer from 'nodemailer'

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
})

export async function sendBookingConfirmation(booking: {
  customerName: string
  customerEmail: string
  startTime: Date
  endTime: Date
  assignedUserName: string
  organizationName: string
}) {
  const dateStr = new Date(booking.startTime).toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  })
  const timeStr = `${new Date(booking.startTime).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })} - ${new Date(booking.endTime).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`

  if (!process.env.SMTP_USER) {
    console.log('[Email] Skipped (no SMTP config) - Would send to:', booking.customerEmail)
    return
  }

  await transporter.sendMail({
    from: `"${booking.organizationName}" <${process.env.SMTP_USER}>`,
    to: booking.customerEmail,
    subject: `✅ Your call is confirmed - ${dateStr}`,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:32px;background:#0a0a0a;color:#fff;border-radius:16px;">
        <h1 style="font-size:28px;margin-bottom:8px;">Call Confirmed! 🎉</h1>
        <p style="color:#aaa;margin-bottom:32px;">Hi ${booking.customerName}, your call has been scheduled.</p>
        
        <div style="background:#1a1a1a;border:1px solid #333;border-radius:12px;padding:24px;margin-bottom:24px;">
          <p style="color:#888;font-size:12px;text-transform:uppercase;letter-spacing:1px;margin:0 0 8px;">Date & Time</p>
          <p style="font-size:18px;font-weight:600;margin:0 0 4px;">${dateStr}</p>
          <p style="color:#888;margin:0;">${timeStr}</p>
        </div>
        
        <div style="background:#1a1a1a;border:1px solid #333;border-radius:12px;padding:24px;">
          <p style="color:#888;font-size:12px;text-transform:uppercase;letter-spacing:1px;margin:0 0 8px;">Your Host</p>
          <p style="font-size:18px;font-weight:600;margin:0;">${booking.assignedUserName}</p>
        </div>

        <p style="color:#555;font-size:12px;margin-top:32px;text-align:center;">
          ${booking.organizationName} | Powered by CallScheduler
        </p>
      </div>
    `
  })
}

export async function sendWebhook(url: string, secret: string, payload: any) {
  try {
    const body = JSON.stringify(payload)
    await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Webhook-Secret': secret,
        'X-Event': payload.event
      },
      body
    })
  } catch (err) {
    console.error('Webhook failed:', url, err)
  }
}
