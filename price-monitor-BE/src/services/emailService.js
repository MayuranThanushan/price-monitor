const nodemailer = require('nodemailer');

const port = parseInt(process.env.EMAIL_PORT || '587');
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port,
  secure: port === 465,
  auth: process.env.EMAIL_USER ? { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS } : undefined
});

// Either SMTP credentials, or an explicit host that needs none (such as a local test server).
const isConfigured = () => !!((process.env.EMAIL_USER && process.env.EMAIL_PASS) || (process.env.EMAIL_HOST && process.env.EMAIL_FROM));

// Offer and product titles come from other websites, so they are never trusted as HTML.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function verifyTransport() {
  try {
    await transporter.verify();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

function baseWrapper(title, bodyLines, link, linkText) {
  const body = bodyLines.join('\n') + (link ? `\n\n${linkText}: ${link}` : '');
  title = esc(title);
  const htmlLines = bodyLines.map(l => `<p style="margin:0 0 8px;">${esc(l).replace(/\n/g,'<br/>')}</p>`).join('');
  const html = `<!DOCTYPE html><html><head><meta charset='utf-8'><title>${title}</title></head><body style="font-family:Arial,sans-serif;background:#f8f9fa;padding:24px;">`+
    `<div style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:8px;padding:32px;">`+
    `<h2 style="font-size:20px;margin:0 0 16px;color:#111827;">${title}</h2>`+
    `${htmlLines}`+
    (link ? `<p style="margin:20px 0 0;"><a href="${esc(link)}" style="display:inline-block;background:#15803d;color:#ffffff;text-decoration:none;padding:10px 18px;border-radius:6px;font-weight:600;">${esc(linkText)}</a></p>` : '')+
    `<hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0"/>`+
    `<p style="font-size:12px;color:#6b7280;">This is an automated message from Price Monitor. Do not reply.</p>`+
    `</div></body></html>`;
  return { text: body, html };
}

function buildTemplate(type, data = {}) {
  switch (type) {
    case 'test': {
      const subject = 'Price Monitor — Email Test';
      const lines = [
        'Hello,',
        'This confirms your email configuration is working.',
        `Timestamp: ${new Date().toISOString()}`
      ];
      return { subject, ...baseWrapper(subject, lines) };
    }
    case 'reset_link': {
      const subject = 'Reset your Price Monitor password';
      return { subject, ...baseWrapper(subject, [`Hello ${data.name || ''},`, 'Use the button below to choose a new password. The link works once and expires in 30 minutes.', 'If you did not ask for this, ignore this email. Your password has not changed.'], data.link, 'Choose a new password') };
    }
    case 'card_offer': {
      return { subject: data.heading, ...baseWrapper(data.heading, [`Hello ${data.name || ''},`, ...data.lines.filter(Boolean)], data.link, data.linkText) };
    }
    case 'reset_password_admin': {
      const subject = 'Price Monitor — Password Reset by Admin';
      const lines = [
        `Hello ${data.name || ''},`,
        'An administrator reset your password.',
        `Temporary Password: ${data.temp}`,
        'Please log in and update your password.'
      ];
      return { subject, ...baseWrapper(subject, lines) };
    }
    case 'alert_single': {
      const subject = `Price Monitor Alert — ${data.title}`;
      const lines = [
        `Hello ${data.name || ''},`,
        data.type === 'drop'
          ? `Price drop detected: ${data.oldPrice} → ${data.newPrice}`
          : `Price now below threshold: ${data.newPrice}`,
        data.url ? `Product Link: ${data.url}` : '',
        'Visit your dashboard for details.'
      ].filter(Boolean);
      return { subject, ...baseWrapper(subject, lines) };
    }
    case 'alert_digest': {
      const subject = `Price Monitor — ${data.count} Alert(s) for ${data.label}`;
      const itemLines = data.items.map(i => {
        if (i.type === 'drop') return `• ${i.title} | Drop: ${i.oldPrice} → ${i.newPrice}`;
        return `• ${i.title} | Price: ${i.newPrice}`;
      });
      const lines = [
        `Hello ${data.name || ''},`,
        `${data.count} alert(s) were generated for ${data.label}:`,
        ...itemLines,
        'Review your dashboard for more information.'
      ];
      return { subject, ...baseWrapper(subject, lines) };
    }
    default: {
      const subject = 'Price Monitor Notification';
      return { subject, ...baseWrapper(subject, ['Notification']) };
    }
  }
}

async function sendEmail({ to, subject, text, html, type, data }) {
  if (type) {
    const tpl = buildTemplate(type, data);
    subject = (subject || tpl.subject).replace(/[\r\n]+/g, ' ');
    text = tpl.text;
    html = tpl.html;
  }
  const mailOptions = { from: process.env.EMAIL_FROM || process.env.EMAIL_USER, to, subject, text, html };
  return transporter.sendMail(mailOptions);
}

module.exports = { sendEmail, verifyTransport, buildTemplate, isConfigured };
