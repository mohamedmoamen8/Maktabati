const nodemailer = require("nodemailer");
const template = require("./template.js");

const transporter = nodemailer.createTransport({
  host: process.env.MAIL_HOST || "smtp.gmail.com",
  port: 587,
  secure: false,
  auth: {
    user: process.env.USER_EMAIL,
    pass: process.env.USER_PASS,
  },
});

const sendEmail = async (to, subject, name, code) => {
  if (!process.env.USER_EMAIL || !process.env.USER_PASS) {
    console.error("Email failed: USER_EMAIL/USER_PASS are not set.");
    return null;
  }
  try {
    const info = await transporter.sendMail({
      from: {
        name: process.env.MAIL_FROM_NAME || "Maktabati",
        address: process.env.USER_EMAIL,
      },
      to,
      subject,
      html: template(code, name, subject),
    });
    console.log("Email sent:", info.messageId);
    return info;
  } catch (error) {
    console.error("Email failed:", error.message);
    throw error;
  }
};

module.exports = sendEmail;
