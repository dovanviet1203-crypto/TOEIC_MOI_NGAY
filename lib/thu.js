// Gửi email qua SMTP. Chưa đặt SMTP_URL thì mọi phần cần email báo rõ là chưa bật.
const nodemailer = require("nodemailer");
const { SMTP_URL, MAIL_FROM, APP_URL, PORT = 3000 } = process.env;
const ready = () => !!(SMTP_URL && MAIL_FROM);
const url = (APP_URL || `http://localhost:${PORT}`).replace(/\/+$/, "");
let t;
async function send(to, subject, text) {
  if (!ready()) throw Object.assign(new Error("Web chưa bật gửi email. Bạn liên hệ quản trị viên nhé."), { status: 503, expose: true });
  t = t || nodemailer.createTransport(SMTP_URL);
  await t.sendMail({ from: MAIL_FROM, to, subject: subject.replace(/[\r\n]+/g, " "), text });
}
module.exports = { ready, send, url };
