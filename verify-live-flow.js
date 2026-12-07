const assert = require("assert");
const fs = require("fs");
const path = require("path");
const http = require("http");
const { spawn } = require("child_process");

const PROJECT_DIR = __dirname;
const PORT = 3099;
const BASE_URL = `http://127.0.0.1:${PORT}`;

function requestJson(method, urlPath, bodyObj = null) {
  return new Promise((resolve, reject) => {
    const payload = bodyObj ? JSON.stringify(bodyObj) : null;
    const url = new URL(urlPath, BASE_URL);

    const req = http.request(
      {
        hostname: url.hostname,
        port: url.port,
        path: url.pathname + url.search,
        method,
        headers: payload
          ? {
              "Content-Type": "application/json",
              "Content-Length": Buffer.byteLength(payload),
            }
          : {},
      },
      (res) => {
        const chunks = [];
        res.on("data", (d) => chunks.push(d));
        res.on("end", () => {
          const raw = Buffer.concat(chunks).toString("utf8");
          let json = null;
          try {
            json = JSON.parse(raw);
          } catch (_) {}
          resolve({ status: res.statusCode, headers: res.headers, raw, json });
        });
      }
    );

    req.on("error", reject);
    if (payload) req.write(payload);
    req.end();
  });
}

function downloadFile(urlPath) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlPath, BASE_URL);
    http
      .get(
        {
          hostname: url.hostname,
          port: url.port,
          path: url.pathname + url.search,
        },
        (res) => {
          const chunks = [];
          res.on("data", (d) => chunks.push(d));
          res.on("end", () => {
            resolve({
              status: res.statusCode,
              headers: res.headers,
              buffer: Buffer.concat(chunks),
            });
          });
        }
      )
      .on("error", reject);
  });
}

function waitForHealth(timeoutMs = 8000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const tick = async () => {
      try {
        const res = await requestJson("GET", "/api/health");
        if (res.status === 200 && res.json && res.json.ok) {
          return resolve();
        }
      } catch (_) {}
      if (Date.now() - start > timeoutMs) {
        return reject(new Error("השרת לא עלה בזמן לבדיקה"));
      }
      setTimeout(tick, 200);
    };
    tick();
  });
}

async function run() {
  const serverProc = spawn("node", ["server.js"], {
    cwd: PROJECT_DIR,
    env: { ...process.env, PORT: String(PORT) },
    stdio: ["ignore", "pipe", "pipe"],
  });

  try {
    await waitForHealth();
    console.log("1. השרת עלה והגיב תקין ב-/api/health ✓");

    const createRes = await requestJson("POST", "/api/orders/create-workbook", {
      id: "live_test_777",
      household_name: "משפחת בדיקה חיה",
      email: "test@example.com",
      active_period: "12/2026",
      plan: "pro",
      net_income: 24000,
      fixed_expenses: 9000,
      variable_expenses: 6000,
      liquid_cash: 30000,
      basic_expenses: 14000,
      protection_months: 6,
      current_fund: 20000,
      monthly_deposit: 4000,
    });

    assert.strictEqual(createRes.status, 200, `שגיאה ביצירת קובץ: ${createRes.raw}`);
    assert(createRes.json && createRes.json.ok, "חסר ok:true בתגובת השרת");
    assert(createRes.json.downloadUrl, "חסר downloadUrl בתגובת השרת");
    assert.strictEqual(createRes.json.summary.monthly_cashflow, 9000);
    assert.strictEqual(createRes.json.summary.target_emergency_fund, 84000);
    console.log("2. יצירת קובץ מותאם אישית וחישוב מדדים עברו ✓");

    // בדיקה שניסיון הורדה ללא טוקן נחסם
    const plainName = path.basename(new URL(createRes.json.downloadUrl, BASE_URL).pathname);
    const unauthRes = await downloadFile(`/api/orders/download/${encodeURIComponent(plainName)}`);
    assert.strictEqual(unauthRes.status, 403, "הורדה ללא טוקן הייתה אמורה להיחסם ב-403");
    console.log("3. חסימת הורדה לא מורשית ללא טוקן עובדת ✓");

    // בדיקת הורדה אמיתית עם הקישור המלא
    const dlRes = await downloadFile(createRes.json.downloadUrl);
    assert.strictEqual(dlRes.status, 200, "ההורדה המאובטחת נכשלה");
    assert(dlRes.buffer.length > 500, "הקובץ שהורד ריק או פגום");
    console.log(`4. הורדת קובץ האקסל מהשרת עברה בהצלחה (${dlRes.buffer.length} bytes) ✓`);

    console.log("\n✅ כל הבדיקות החיות מקצה לקצה עברו בהצלחה!");
  } finally {
    serverProc.kill("SIGTERM");
  }
}

run().catch((err) => {
  console.error("\n❌ הבדיקה החיה נכשלה:", err.message);
  process.exit(1);
});
