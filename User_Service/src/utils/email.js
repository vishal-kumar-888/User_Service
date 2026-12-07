const sgMail = require('@sendgrid/mail');
const { config } = require('../config'); // change to your config path

sgMail.setApiKey(config.SENDGRID_API_KEY);

const OTP_TTL = Number(config.OTP_TTL) || 300; // seconds

const layout = (title, color, body) => `<!DOCTYPE html>
<html lang="en">
<body style="margin:0; padding:0; background:#f4f6f8; font-family:Arial, sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px; background:#ffffff; border-radius:10px;">
        <tr><td align="center" style="background:${color}; color:#ffffff; padding:22px; border-radius:10px 10px 0 0; font-size:22px; font-weight:bold;">${title}</td></tr>
        <tr><td align="center" style="padding:28px; color:#333333; font-size:15px; line-height:1.6;">${body}</td></tr>
        <tr><td align="center" style="padding:14px; color:#888888; font-size:12px; border-top:1px solid #eeeeee;">This is an automated message.</td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

async function sendOTPMail(to, otp) {
  const minutes = Math.ceil(OTP_TTL / 60);

  await sgMail.send({
    to,
    from: config.SEND_MAIL,
    subject: 'Your OTP code',
    text: `Your OTP is ${otp}. It expires in ${minutes} minutes. Do not share it.`,
    html: layout('Verify your email', '#2563eb', `
      <p>Use this code to continue:</p>
      <p style="font-size:34px; font-weight:bold; letter-spacing:8px; background:#f1f5f9; padding:14px; border-radius:8px;">${otp}</p>
      <p>It expires in <strong>${minutes} minutes</strong>.</p>
      <p>Do not share this code with anyone.</p>`),
  });
}

async function verifyOTPMail(to) {
  await sgMail.send({
    to,
    from: config.SEND_MAIL,
    subject: 'OTP verified successfully',
    text: 'Your OTP was verified successfully. If this was not you, secure your account.',
    html: layout('Verification successful', '#16a34a', `
      <p style="font-size:40px; margin:0;">&#10004;</p>
      <p>Your OTP was verified successfully.</p>
      <p>If this wasn't you, secure your account immediately.</p>`),
  });
}

module.exports = { sendOTPMail, verifyOTPMail };