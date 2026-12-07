const crypto = require("crypto");

const ACCESS_SECRET =
  process.env.WORKBOOK_ACCESS_SECRET ||
  process.env.SESSION_SECRET ||
  "neto-plus-dev-secret-change-in-production";

function createDownloadToken(fileName, orderId = "") {
  const payload = `${fileName}|${orderId}`;
  return crypto
    .createHmac("sha256", ACCESS_SECRET)
    .update(payload)
    .digest("hex");
}

function verifyDownloadToken(fileName, orderId = "", token = "") {
  if (!token || typeof token !== "string") return false;
  const expected = createDownloadToken(fileName, orderId);
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(token, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function hasSmtpConfig() {
  return Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_PORT &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS
  );
}

async function sendPurchaseConfirmationEmail({
  toEmail,
  householdName,
  plan,
  fileName,
  downloadUrl,
  summary,
}) {
  if (!toEmail || !String(toEmail).includes("@")) {
    return { sent: false, reason: "no_recipient_email" };
  }

  if (!hasSmtpConfig()) {
    return { sent: false, reason: "smtp_not_configured" };
  }

  let nodemailer;
  try {
    nodemailer = require("nodemailer");
  } catch (err) {
    return { sent: false, reason: "nodemailer_not_installed" };
  }

  const baseUrl = (process.env.APP_BASE_URL || "http://localhost:3000").replace(/\/+$/, "");
  const fullDownloadUrl = downloadUrl.startsWith("http")
    ? downloadUrl
    : `${baseUrl}${downloadUrl}`;

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  const fromAddress = process.env.SMTP_FROM || process.env.SMTP_USER;
  const fmtMoney = (val) =>
    `₪${Number(val || 0).toLocaleString("he-IL", { maximumFractionDigits: 0 })}`;

  const html = `
    <div dir="rtl" style="font-family: system-ui, -apple-system, sans-serif; line-height: 1.6; color: #161b26;">
      <h2>הקובץ הפיננסי האישי שלך ב-NeTo+ מוכן</h2>
      <p>שלום ${householdName || "לקוח יקר"},</p>
      <p>הקובץ המותאם לחבילת <strong>${String(plan || "basic").toUpperCase()}</strong> עבור תקופת <strong>${summary?.active_period || ""}</strong> הופק בהצלחה.</p>
      <ul>
        <li><strong>תזרים חודשי נטו:</strong> ${fmtMoney(summary?.monthly_cashflow)}</li>
        <li><strong>יעד קרן חירום:</strong> ${fmtMoney(summary?.target_emergency_fund)}</li>
        <li><strong>שם הקובץ:</strong> ${fileName}</li>
      </ul>
      <p>
        <a href="${fullDownloadUrl}" style="display:inline-block;padding:12px 20px;background:#155eef;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:bold;">
          להורדת קובץ האקסל האישי
        </a>
      </p>
      <p style="font-size:12px;color:#667085;">אם הכפתור לא נפתח, העתק את הקישור הבא לדפדפן:<br/>${fullDownloadUrl}</p>
    </div>
  `;

  await transporter.sendMail({
    from: fromAddress,
    to: toEmail,
    subject: `NeTo+ | קובץ האקסל הפיננסי שלך מוכן (${fileName})`,
    html,
  });

  return { sent: true };
}

module.exports = {
  createDownloadToken,
  verifyDownloadToken,
  sendPurchaseConfirmationEmail,
};
