const nodemailer = require('nodemailer');

let transporter;

// Email is optional: without EMAIL_USER and EMAIL_PASS nothing is sent.
async function sendMail({ to, subject, html }) {
  const { EMAIL_USER, EMAIL_PASS } = process.env;
  if (!EMAIL_USER || !EMAIL_PASS || !to) return false;
  transporter ||= nodemailer.createTransport({ service: 'gmail', auth: { user: EMAIL_USER, pass: EMAIL_PASS } });
  try {
    await transporter.sendMail({ from: `"Smart Zakat" <${EMAIL_USER}>`, to, subject, html });
    return true;
  } catch (err) {
    console.error('Email error:', err.message);
    return false;
  }
}

module.exports = { sendMail };
