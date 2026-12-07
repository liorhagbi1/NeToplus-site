const assert = require("assert");
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const { createClientWorkbook } = require("./createClientWorkbook");
const { createDownloadToken, verifyDownloadToken } = require("./mailerAndAccess");

const REQUIRED_FILES = [
  "server.js",
  "createClientWorkbook.js",
  "neto_xlsx_bridge.js",
  "mailerAndAccess.js",
  "checkout.html",
];

function checkFilesAndSyntax() {
  console.log("1. בודק קיום קבצים ותקינות תחביר...");
  for (const file of REQUIRED_FILES) {
    const fullPath = path.join(__dirname, file);
    assert(fs.existsSync(fullPath), `קובץ חסר: ${file}`);
    if (file.endsWith(".js")) {
      execSync(`node --check "${fullPath}"`, { stdio: "pipe" });
    }
  }
  console.log("   ✓ כל קובצי הליבה קיימים ותקינים תחבירית.");
}

function checkTokens() {
  console.log("2. בודק מנגנון חתימה ואימות טוקנים (HMAC)...");
  const fileName = "neto_pro_test101.xlsx";
  const orderId = "test101";
  const token = createDownloadToken(fileName, orderId);

  assert.strictEqual(
    verifyDownloadToken(fileName, orderId, token),
    true,
    "טוקן תקין אמור לעבור אימות"
  );
  assert.strictEqual(
    verifyDownloadToken(fileName, orderId, "invalid_token"),
    false,
    "טוקן שגוי אמור להיחסם"
  );
  assert.strictEqual(
    verifyDownloadToken("neto_basic_other.xlsx", orderId, token),
    false,
    "טוקן של קובץ אחר אמור להיחסם"
  );
  console.log("   ✓ מנגנון הגישה והטוקנים עובד תקין.");
}

async function checkWorkbookGeneration() {
  console.log("3. בודק הפקת קובצי אקסל מותאמים (Basic ו-Pro) וחישובים...");

  const sampleOrder = {
    id: "verify_9001",
    plan: "pro",
    household_name: "משפחת בדיקה נטו",
    active_period: "12/2026",
    net_income: 20000,
    fixed_expenses: 8000,
    variable_expenses: 5000,
    liquid_cash: 24000,
    basic_expenses: 12000,
    protection_months: 6,
    current_fund: 18000,
    monthly_deposit: 3000,
  };

  const res = await createClientWorkbook(sampleOrder);
  assert(fs.existsSync(res.outPath), "קובץ ה-xlsx לא נוצר ב-private_files");
  const stats = fs.statSync(res.outPath);
  assert(stats.size > 500, "קובץ ה-xlsx שנוצר ריק או קטן מדי");

  assert.strictEqual(res.clientData.total_expenses, 13000);
  assert.strictEqual(res.clientData.monthly_cashflow, 7000);
  assert.strictEqual(res.clientData.target_emergency_fund, 72000);
  assert.strictEqual(res.clientData.savings_goal_pct, 0.15);

  // בדיקה שנתונים חסרים מוחזרים כשגיאה ולא מייצרים מספרים פיקטיביים
  let threwOnEmpty = false;
  try {
    await createClientWorkbook({ household_name: "ללא נתונים" });
  } catch (err) {
    threwOnEmpty = true;
  }
  assert.strictEqual(
    threwOnEmpty,
    true,
    "המערכת אמורה לזרוק שגיאה כשאין נתוני הכנסה/הוצאות אמיתיים"
  );

  console.log(`   ✓ קובץ הבדיקה נוצר בהצלחה: ${res.fileName} (${stats.size} bytes).`);
}

function checkCheckoutHtml() {
  console.log("4. בודק ש-checkout.html מכיל טופס, חישוב תצוגה חיה ושליחה ל-API...");
  const html = fs.readFileSync(path.join(__dirname, "checkout.html"), "utf8");
  assert(html.includes('id="neto-checkout-form"'), "חסר טופס הצ'קאאוט");
  assert(html.includes("/api/orders/create-workbook"), "חסרה קריאת ה-API ליצירת קובץ");
  assert(html.includes('id="direct-download-link"'), "חסר כפתור ההורדה המיידית");
  console.log("   ✓ עמוד הצ'קאאוט והממשק המיידי תקינים.");
}

async function runAll() {
  try {
    checkFilesAndSyntax();
    checkTokens();
    await checkWorkbookGeneration();
    checkCheckoutHtml();
    console.log("\n✅ כל הבדיקות עברו בהצלחה!");
  } catch (err) {
    console.error("\n❌ הבדיקה נכשלה:", err.message);
    process.exit(1);
  }
}

runAll();
