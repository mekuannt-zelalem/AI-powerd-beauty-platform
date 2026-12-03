const nodemailer = require('nodemailer');
const config = require('../config');

let transporter = null;

function getTransporter() {
  if (!config.smtpHost) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.smtpHost,
      port: config.smtpPort,
      secure: config.smtpSecure,
      auth: config.smtpUser ? { user: config.smtpUser, pass: config.smtpPass } : undefined,
    });
  }
  return transporter;
}

/**
 * Send a transactional e-mail. Returns true when an SMTP server accepted it,
 * false when no provider is configured (caller should fall back to dev behaviour).
 */
async function sendMail({
  to, subject, text, html,
}) {
  const tx = getTransporter();
  if (!tx) return false;
  await tx.sendMail({
    from: config.mailFrom, to, subject, text, html,
  });
  return true;
}

module.exports = { sendMail, mailConfigured: () => !!config.smtpHost };
