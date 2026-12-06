#!/bin/zsh
set -e

PORTAL_FILE=$(find . -maxdepth 3 -name "portal.html" -not -path "*/node_modules/*" | head -n 1)
if [ -z "$PORTAL_FILE" ]; then
  echo "לא נמצא portal.html בפרויקט"
  exit 1
fi

cp "$PORTAL_FILE" "${PORTAL_FILE}.bak.tool"

node -e '
const fs = require("fs");
const filePath = process.argv[1];
let html = fs.readFileSync(filePath, "utf8");

const markerStart = "<!-- NETOPLUS_SMART_TOOLS_START -->";
const markerEnd = "<!-- NETOPLUS_SMART_TOOLS_END -->";

const widgetCode = `
${markerStart}
<section id="netoplus-smart-tools" dir="rtl" style="max-width:1120px;margin:28px auto 48px;padding:24px;border-radius:16px;background:#111827;color:#f9fafb;border:1px solid rgba(255,255,255,0.12);font-family:system-ui,-apple-system,sans-serif;box-shadow:0 12px 30px rgba(0,0,0,0.25);">
  <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-bottom:20px;">
    <div>
      <span style="display:inline-block;font-size:12px;padding:4px 10px;border-radius:999px;background:rgba(250,204,21,0.16);color:#facc15;font-weight:700;">NeTo+ Smart Advisor</span>
      <h2 style="margin:8px 0 4px;font-size:22px;color:#ffffff;">תזרים חודשי, מנתח הוצאות וסימולטור קיצור דרך ליעד</h2>
      <p style="margin:0;font-size:14px;color:#cbd5e1;">הזן מספרים כדי לראות יתרה חודשית, איפה הכסף יורד, ואיך הקדמת הפקדה מקצרת את הזמן ליעד.</p>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;">
      <button type="button" id="ntFillDemo" style="padding:8px 14px;border-radius:10px;border:1px solid #334155;background:#1e293b;color:#f8fafc;cursor:pointer;font-weight:600;">מלא דוגמה</button>
      <button type="button" id="ntResetAll" style="padding:8px 14px;border-radius:10px;border:1px solid #334155;background:transparent;color:#cbd5e1;cursor:pointer;">איפוס</button>
    </div>
  </div>

  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:16px;">
    <!-- כרטיס 1: תזרים ויעד -->
    <div style="background:#1e293b;border:1px solid rgba(255,255,255,0.08);border-radius:14px;padding:16px;">
      <h3 style="margin:0 0 12px;font-size:16px;color:#facc15;">1. תזרים חודשי והאצת יעד</h3>
      <label style="display:block;font-size:13px;margin-bottom:4px;color:#e2e8f0;">הכנסה חודשית נטו (₪)</label>
      <input id="ntIncome" type="number" min="0" step="100" value="14000" style="width:100%;padding:8px 10px;border-radius:8px;border:1px solid #475569;background:#0f172a;color:#fff;margin-bottom:10px;box-sizing:border-box;">

      <label style="display:block;font-size:13px;margin-bottom:4px;color:#e2e8f0;">הוצאות קבועות (דיור, רכב, חשבונות, ביטוח)</label>
      <input id="ntFixed" type="number" min="0" step="100" value="6800" style="width:100%;padding:8px 10px;border-radius:8px;border:1px solid #475569;background:#0f172a;color:#fff;margin-bottom:10px;box-sizing:border-box;">

      <label style="display:block;font-size:13px;margin-bottom:4px;color:#e2e8f0;">הוצאות משתנות / אשראי (מזון, בילויים, קניות)</label>
      <input id="ntVariable" type="number" min="0" step="100" value="4400" style="width:100%;padding:8px 10px;border-radius:8px;border:1px solid #475569;background:#0f172a;color:#fff;margin-bottom:10px;box-sizing:border-box;">

      <label style="display:block;font-size:13px;margin-bottom:4px;color:#e2e8f0;">סכום יעד שנותר לקופה (₪)</label>
      <input id="ntGoalLeft" type="number" min="1" step="500" value="36000" style="width:100%;padding:8px 10px;border-radius:8px;border:1px solid #475569;background:#0f172a;color:#fff;margin-bottom:10px;box-sizing:border-box;">

      <label style="display:block;font-size:13px;margin-bottom:4px;color:#e2e8f0;">תוספת חיסכון חודשית לבדיקה: <strong id="ntBoostLabel">+500 ₪</strong></label>
      <input id="ntBoost" type="range" min="0" max="3000" step="100" value="500" style="width:100%;margin-bottom:12px;">

      <div id="ntCashSummary" style="background:#0f172a;border-radius:10px;padding:12px;font-size:13px;line-height:1.6;color:#e2e8f0;"></div>
    </div>

    <!-- כרטיס 2: מנתח הוצאות -->
    <div style="background:#1e293b;border:1px solid rgba(255,255,255,0.08);border-radius:14px;padding:16px;">
      <h3 style="margin:0 0 12px;font-size:16px;color:#38bdf8;">2. מנתח הוצאות לפי סעיפים</h3>
      <label style="display:block;font-size:13px;margin-bottom:4px;color:#e2e8f0;">חיסכון / השקעה חודשית בפועל (₪)</label>
      <input id="ntSavingsActual" type="number" min="0" step="100" value="2800" style="width:100%;padding:8px 10px;border-radius:8px;border:1px solid #475569;background:#0f172a;color:#fff;margin-bottom:10px;box-sizing:border-box;">

      <div id="ntBreakdown" style="background:#0f172a;border-radius:10px;padding:12px;font-size:13px;line-height:1.65;color:#e2e8f0;margin-bottom:12px;"></div>

      <h4 style="margin:10px 0 8px;font-size:14px;color:#facc15;">סימולטור "דליפות קטנות" שבועיות</h4>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;">
        <div>
          <label style="display:block;font-size:12px;color:#cbd5e1;margin-bottom:3px;">סכום לפעם (₪)</label>
          <input id="ntLeakAmt" type="number" min="0" step="5" value="55" style="width:100%;padding:7px 9px;border-radius:8px;border:1px solid #475569;background:#0f172a;color:#fff;box-sizing:border-box;">
        </div>
        <div>
          <label style="display:block;font-size:12px;color:#cbd5e1;margin-bottom:3px;">פעמים בשבוע</label>
          <input id="ntLeakFreq" type="number" min="0" max="21" step="1" value="3" style="width:100%;padding:7px 9px;border-radius:8px;border:1px solid #475569;background:#0f172a;color:#fff;box-sizing:border-box;">
        </div>
      </div>
      <div id="ntLeakResult" style="background:#0f172a;border-radius:10px;padding:10px 12px;font-size:13px;line-height:1.55;color:#fde68a;"></div>
    </div>

    <!-- כרטיס 3: פעולות חיסכון -->
    <div style="background:#1e293b;border:1px solid rgba(255,255,255,0.08);border-radius:14px;padding:16px;display:flex;flex-direction:column;justify-content:space-between;">
      <div>
        <h3 style="margin:0 0 12px;font-size:16px;color:#4ade80;">3. צ׳קליסט פעולות שמייצרות חיסכון</h3>
        <div id="ntChecklist" style="display:flex;flex-direction:column;gap:8px;font-size:13px;color:#e2e8f0;">
          <label style="display:flex;gap:8px;align-items:flex-start;cursor:pointer;"><input type="checkbox" class="nt-chk" data-idx="0"><span>העברת סכום קבוע לחיסכון ביום כניסת המשכורת (לפני הוצאות משתנות)</span></label>
          <label style="display:flex;gap:8px;align-items:flex-start;cursor:pointer;"><input type="checkbox" class="nt-chk" data-idx="1"><span>בדיקת חיובים מתחדשים ומנויים מיותרים בכרטיס האשראי של החודש האחרון</span></label>
          <label style="display:flex;gap:8px;align-items:flex-start;cursor:pointer;"><input type="checkbox" class="nt-chk" data-idx="2"><span>השוואת מחירים על ביטוחים, תקשורת ועמלות בנק/מסחר</span></label>
          <label style="display:flex;gap:8px;align-items:flex-start;cursor:pointer;"><input type="checkbox" class="nt-chk" data-idx="3"><span>קביעת תקרת משלוחים/בילויים שבועית מראש</span></label>
        </div>
      </div>
      <div id="ntChecklistStatus" style="margin-top:14px;padding:10px 12px;border-radius:10px;background:#0f172a;font-size:13px;color:#86efac;"></div>
    </div>
  </div>
</section>

<script>
(function() {
  const STORAGE_KEY = "netoplus_smart_tools_v1";
  const ids = ["ntIncome","ntFixed","ntVariable","ntGoalLeft","ntBoost","ntSavingsActual","ntLeakAmt","ntLeakFreq"];
  const els = Object.fromEntries(ids.map(id => [id, document.getElementById(id)]));
  const fmt = n => Math.round(Number(n) || 0).toLocaleString("he-IL") + " ₪";

  function saveState() {
    const checks = Array.from(document.querySelectorAll(".nt-chk")).map(c => c.checked);
    const data = Object.fromEntries(ids.map(id => [id, els[id].value]));
    data.checks = checks;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (e) {}
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      ids.forEach(id => { if (data[id] !== undefined) els[id].value = data[id]; });
      if (Array.isArray(data.checks)) {
        document.querySelectorAll(".nt-chk").forEach((c, i) => { c.checked = Boolean(data.checks[i]); });
      }
    } catch (e) {}
  }

  function recalc() {
    const income = Math.max(0, Number(els.ntIncome.value) || 0);
    const fixedExp = Math.max(0, Number(els.ntFixed.value) || 0);
    const varExp = Math.max(0, Number(els.ntVariable.value) || 0);
    const goalLeft = Math.max(1, Number(els.ntGoalLeft.value) || 1);
    const boost = Math.max(0, Number(els.ntBoost.value) || 0);
    const savingsActual = Math.max(0, Number(els.ntSavingsActual.value) || 0);

    els.ntBoostLabel.textContent = "+" + Number(boost).toLocaleString("he-IL") + " ₪";

    const freeCash = income - fixedExp - varExp;
    const saveRate = income > 0 ? Math.round((savingsActual / income) * 100) : 0;
    const baseMonths = savingsActual > 0 ? Math.ceil(goalLeft / savingsActual) : null;
    const boostedMonths = (savingsActual + boost) > 0 ? Math.ceil(goalLeft / (savingsActual + boost)) : null;
    const savedMonths = (baseMonths && boostedMonths) ? Math.max(0, baseMonths - boostedMonths) : 0;

    let cashHtml = "";
    cashHtml += "<div>יתרה חודשית פנויה (הכנסה פחות קבועות ומשתנות): <strong style=\\"color:" + (freeCash >= 0 ? "#4ade80" : "#f87171") + "\\">" + fmt(freeCash) + "</strong></div>";
    cashHtml += "<div>שיעור חיסכון חודשי: <strong>" + saveRate + "%</strong> (" + fmt(savingsActual) + " בחודש)</div>";
    cashHtml += "<div>זמן משוער ליעד בקצב נוכחי: <strong>" + (baseMonths ? baseMonths + " חודשים" : "הגדר חיסכון חודשי") + "</strong></div>";
    if (boost > 0 && boostedMonths) {
      cashHtml += "<div style=\\"margin-top:6px;color:#facc15;\\">עם תוספת של " + fmt(boost) + " בחודש: <strong>" + boostedMonths + " חודשים</strong>" + (savedMonths > 0 ? " (קיצור של " + savedMonths + " חודשים!)" : "") + "</div>";
    }
    if (freeCash < 0) {
      cashHtml += "<div style=\\"margin-top:6px;color:#fca5a5;\\">שים לב: ההוצאות גבוהות מההכנסה ב-" + fmt(Math.abs(freeCash)) + " החודש.</div>";
    }
    document.getElementById("ntCashSummary").innerHTML = cashHtml;

    const totalOut = fixedExp + varExp + savingsActual;
    const pctFixed = totalOut > 0 ? Math.round((fixedExp / totalOut) * 100) : 0;
    const pctVar = totalOut > 0 ? Math.round((varExp / totalOut) * 100) : 0;
    const pctSav = totalOut > 0 ? Math.round((savingsActual / totalOut) * 100) : 0;

    const biggest = fixedExp >= varExp
      ? "הוצאות קבועות (" + pctFixed + "%) — כדאי לבדוק חוזים, ביטוחים והתחייבויות."
      : "הוצאות משתנות (" + pctVar + "%) — שם נמצא הפוטנציאל המהיר ביותר לצמצום.";

    document.getElementById("ntBreakdown").innerHTML =
      "<div>קבועות: <strong>" + fmt(fixedExp) + "</strong> (" + pctFixed + "%) | משתנות: <strong>" + fmt(varExp) + "</strong> (" + pctVar + "%) | חיסכון: <strong>" + fmt(savingsActual) + "</strong> (" + pctSav + "%)</div>" +
      "<div style=\\"margin-top:6px;color:#93c5fd;\\">" + biggest + "</div>";

    const leakAmt = Math.max(0, Number(els.ntLeakAmt.value) || 0);
    const leakFreq = Math.max(0, Number(els.ntLeakFreq.value) || 0);
    const monthlyLeak = Math.round(leakAmt * leakFreq * 4.33);
    const yearlyLeak = monthlyLeak * 12;
    const monthsShavedByLeak = monthlyLeak > 0 ? Math.max(0, Math.ceil(goalLeft / Math.max(1, savingsActual)) - Math.ceil(goalLeft / Math.max(1, savingsActual + monthlyLeak))) : 0;

    document.getElementById("ntLeakResult").innerHTML =
      "הרגל כזה עולה כ-<strong>" + fmt(monthlyLeak) + "</strong> בחודש וכ-<strong>" + fmt(yearlyLeak) + "</strong> בשנה." +
      (monthsShavedByLeak > 0 ? " ניתוב הסכום ליעד יכול לקצר עד <strong>" + monthsShavedByLeak + " חודשים</strong>." : "");

    const chks = Array.from(document.querySelectorAll(".nt-chk"));
    const done = chks.filter(c => c.checked).length;
    document.getElementById("ntChecklistStatus").textContent =
      "הושלמו " + done + " מתוך " + chks.length + " פעולות חיסכון מומלצות.";

    saveState();
  }

  document.getElementById("ntFillDemo").addEventListener("click", function() {
    els.ntIncome.value = 15500;
    els.ntFixed.value = 7200;
    els.ntVariable.value = 4300;
    els.ntSavingsActual.value = 4000;
    els.ntGoalLeft.value = 48000;
    els.ntBoost.value = 700;
    els.ntLeakAmt.value = 60;
    els.ntLeakFreq.value = 3;
    recalc();
  });

  document.getElementById("ntResetAll").addEventListener("click", function() {
    els.ntIncome.value = 0;
    els.ntFixed.value = 0;
    els.ntVariable.value = 0;
    els.ntSavingsActual.value = 0;
    els.ntGoalLeft.value = 10000;
    els.ntBoost.value = 0;
    els.ntLeakAmt.value = 0;
    els.ntLeakFreq.value = 0;
    document.querySelectorAll(".nt-chk").forEach(c => { c.checked = false; });
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    recalc();
  });

  ids.forEach(id => els[id].addEventListener("input", recalc));
  document.querySelectorAll(".nt-chk").forEach(c => c.addEventListener("change", recalc));

  loadState();
  recalc();
})();
</script>
${markerEnd}
`;

if (html.includes(markerStart)) {
  const startIdx = html.indexOf(markerStart);
  const endIdx = html.indexOf(markerEnd);
  if (endIdx !== -1) {
    html = html.slice(0, startIdx) + widgetCode.trim() + html.slice(endIdx + markerEnd.length);
  }
} else if (/<\/body>/i.test(html)) {
  html = html.replace(/<\/body>/i, widgetCode + "\n</body>");
} else {
  html += widgetCode;
}

fs.writeFileSync(filePath, html, "utf8");
console.log("הוכנסו כלי החיסכון ל-" + filePath);
' "$PORTAL_FILE"

rm -f "${PORTAL_FILE}.bak.tool"
git add -A
git commit -m "Add cash flow calculator, expense analyzer, and savings simulator to portal" || true
git remote set-url origin https://liorhagbi1:ghp_GOEFh5fAeWWzy081HwCCXqmAr1NsKU4ONyJn@github.com/liorhagbi1/NeToplus-site.git
git push -u origin main
git remote set-url origin https://github.com/liorhagbi1/NeToplus-site.git
echo "הושלם והועלה ל-GitHub"
