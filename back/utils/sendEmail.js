const nodemailer = require("nodemailer");

const isEmailConfigured = () => Boolean(process.env.SMTP_HOST);

const createTransporter = () =>
  nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: (process.env.SMTP_PORT || "587") === "465",
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      : undefined,
  });

const sendEmail = async (to, subject, html) => {
  if (!isEmailConfigured()) {
    return false;
  }
  const transporter = createTransporter();
  const fromName = process.env.MAIL_FROM_NAME || "Maktabati";
  const from = process.env.MAIL_FROM || process.env.SMTP_USER;
  const info = await transporter.sendMail({
    from: `"${fromName}" <${from}>`,
    to,
    subject,
    html,
  });
  return Boolean(info.messageId);
};

module.exports = sendEmail;
module.exports.isEmailConfigured = isEmailConfigured;
