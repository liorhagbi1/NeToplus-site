const express = require("express");
const fs = require("fs");
const path = require("path");
const { createClientWorkbook } = require("./createClientWorkbook");
const {
  createDownloadToken,
  verifyDownloadToken,
  sendPurchaseConfirmationEmail,
} = require("./mailerAndAccess");

const app = express();
const PORT = process.env.PORT || 3000;
const ROOT_DIR = path.resolve(__dirname);
const PRIVATE_DIR = path.join(ROOT_DIR, "private_files");

if (
  process.env.NODE_ENV === "production" &&
  (!process.env.WORKBOOK_ACCESS_SECRET ||
    process.env.WORKBOOK_ACCESS_SECRET.length < 16)
) {
  console.warn(
    "⚠️ אזהרה: מומלץ להגדיר WORKBOOK_ACCESS_SECRET חזק (לפחות 16 תווים) בסביבת ייצור."
  );
}

fs.mkdirSync(PRIVATE_DIR, { recursive: true });

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

app.get("/api/health", (req, res) => {
  res.json({ ok: true, service: "NeTo+", timestamp: new Date().toISOString() });
});

app.post("/api/orders/create-workbook", async (req, res) => {
  try {
    const result = await createClientWorkbook(req.body);
    const orderId = String(
      req.body?.id || req.body?.orderId || req.body?.order_id || ""
    ).replace(/[^a-zA-Z0-9_-]/g, "");

    const token = createDownloadToken(result.fileName, orderId);
    const query = new URLSearchParams({ token });
    if (orderId) query.set("orderId", orderId);

    const downloadUrl = `/api/orders/download/${encodeURIComponent(
      result.fileName
    )}?${query.toString()}`;

    const customerEmail =
      req.body?.email ||
      req.body?.customerEmail ||
      req.body?.customer_email ||
      "";

    const summary = {
      household_name: result.clientData.household_name,
      active_period: result.clientData.active_period,
      total_expenses: result.clientData.total_expenses,
      monthly_cashflow: result.clientData.monthly_cashflow,
      target_emergency_fund: result.clientData.target_emergency_fund,
      savings_goal_pct: result.clientData.savings_goal_pct,
    };

    let emailStatus = { sent: false, reason: "no_recipient_email" };
    if (customerEmail) {
      try {
        emailStatus = await sendPurchaseConfirmationEmail({
          toEmail: customerEmail,
          householdName: result.clientData.household_name,
          plan: result.plan,
          fileName: result.fileName,
          downloadUrl,
          summary,
        });
      } catch (mailErr) {
        console.error("Email send failed (non-blocking):", mailErr.message);
        emailStatus = { sent: false, reason: "send_error" };
      }
    }

    return res.status(200).json({
      ok: true,
      fileName: result.fileName,
      plan: result.plan,
      downloadUrl,
      emailStatus,
      summary,
    });
  } catch (err) {
    console.error("Error creating workbook:", err);
    return res.status(400).json({
      ok: false,
      error: err && err.message ? err.message : "שגיאה ביצירת הקובץ",
    });
  }
});

app.get("/api/orders/download/:fileName", (req, res) => {
  const safeName = path.basename(req.params.fileName || "");
  if (!/^neto_(basic|pro)_[a-zA-Z0-9_-]+\.xlsx$/.test(safeName)) {
    return res.status(400).send("שם קובץ לא תקין");
  }

  const token = typeof req.query.token === "string" ? req.query.token.trim() : "";
  if (!token) {
    return res.status(403).send("גישה נדחתה – חסר טוקן הורדה");
  }

  const orderId = String(req.query.orderId || "").replace(/[^a-zA-Z0-9_-]/g, "");
  if (!verifyDownloadToken(safeName, orderId, token)) {
    return res.status(403).send("גישה נדחתה – קישור הורדה לא תקין");
  }

  const fullPath = path.resolve(PRIVATE_DIR, safeName);
  if (!fullPath.startsWith(PRIVATE_DIR + path.sep) || !fs.existsSync(fullPath)) {
    return res.status(404).send("הקובץ לא נמצא");
  }

  return res.download(fullPath, safeName);
});

app.use(express.static(ROOT_DIR, { index: "checkout.html" }));

app.listen(PORT, () => {
  console.log(`NeTo+ server running on http://localhost:${PORT}`);
});
