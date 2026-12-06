#!/bin/zsh
set -e

PORTAL_FILE=$(find . -maxdepth 3 -name "portal.html" -not -path "*/node_modules/*" | head -n 1)
if [ -z "$PORTAL_FILE" ]; then
  echo "לא נמצא portal.html בפרויקט"
  exit 1
fi

cp "$PORTAL_FILE" "${PORTAL_FILE}.bak.pro"

node -e '
const fs = require("fs");
const filePath = process.argv[1];
let html = fs.readFileSync(filePath, "utf8");

const markerStart = "<!-- NETOPLUS_SMART_TOOLS_START -->";
const markerEnd = "<!-- NETOPLUS_SMART_TOOLS_END -->";

const widgetCode = `
${markerStart}
<section id="netoplus-smart-tools" dir="rtl" style="max-width:1160px;margin:32px auto 56px;padding:24px;border-radius:18px;background:linear-gradient(180deg,#0f172a 0%,#111827 100%);color:#f8fafc;border:1px solid rgba(250,204,21,0.22);font-family:system-ui,-apple-system,BlinkMacSystemFont,sans-serif;box-shadow:0 18px 40px rgba(0,0,0,0.35);">
  <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:14px;padding-bottom:18px;border-bottom:1px solid rgba(255,255,255,0.08);margin-bottom:20px;">
    <div>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
        <span style="font-size:12px;padding:4px 10px;border-radius:999px;background:rgba(250,204,21,0.16);color:#facc15;font-weight:700;">NeTo+ Pro Studio</span>
        <span id="ntHealthBadge" style="font-size:12px;padding:4px 10px;border-radius:999px;background:rgba(74,222,128,0.14);color:#4ade80;font-weight:700;">תזרים מאוזן</span>
      </div>
      <h2 style="margin:10px 0 6px;font-size:23px;color:#ffffff;font-weight:800;">מנוע תזרים, מנתח הוצאות וסימולטור האצת חיסכון</h2>
      <p style="margin:0;font-size:14px;color:#cbd5e1;max-width:740px;">כלי עבודה אפקטיבי שמחבר בין ההכנסות והחיסכון החודשי לקופת היעד, מזהה דליפות כסף חוזרות ובונה תוכנית קיצור דרך ליעד.</p>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;">
      <button type="button" id="ntSyncPageGoal" style="padding:9px 13px;border-radius:10px;border:1px solid rgba(250,204,21,0.45);background:rgba(250,204,21,0.12);color:#fde047;cursor:pointer;font-weight:700;font-size:13px;">סנכרן מהדף</button>
      <button type="button" id="ntFillDemo" style="padding:9px 13px;border-radius:10px;border:1px solid #334155;background:#1e293b;color:#f8fafc;cursor:pointer;font-weight:600;font-size:13px;">מלא דוגמה</button>
      <button type="button" id="ntCopyReport" style="padding:9px 13px;border-radius:10px;border:1px solid #2563eb;background:#1d4ed8;color:#ffffff;cursor:pointer;font-weight:700;font-size:13px;">העתק סיכום</button>
      <button type="button" id="ntDownloadReport" style="padding:9px 13px;border-radius:10px;border:1px solid #334155;background:#0f172a;color:#e2e8f0;cursor:pointer;font-weight:600;font-size:13px;">הורד דוח</button>
      <button type="button" id="ntResetAll" style="padding:9px 13px;border-radius:10px;border:1px solid #334155;background:transparent;color:#94a3b8;cursor:pointer;font-size:13px;">איפוס</button>
    </div>
  </div>

  <!-- שורת KPI עליונה -->
  <div id="ntKpiGrid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:20px;"></div>

  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px;">
    <!-- כרטיס 1: תזרים והאצת יעד -->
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
      <input id="ntBoost" type="range" min="0" max="4000" step="100" value="500" style="width:100%;margin-bottom:12px;">

      <div id="ntCashSummary" style="background:#0f172a;border-radius:10px;padding:12px;font-size:13px;line-height:1.65;color:#e2e8f0;"></div>
    </div>

    <!-- כרטיס 2: מנתח הוצאות ודליפות -->
    <div style="background:#1e293b;border:1px solid rgba(255,255,255,0.08);border-radius:14px;padding:16px;">
      <h3 style="margin:0 0 12px;font-size:16px;color:#38bdf8;">2. מנתח הוצאות ודליפות שבועיות</h3>
      <label style="display:block;font-size:13px;margin-bottom:4px;color:#e2e8f0;">חיסכון / השקעה חודשית בפועל (₪)</label>
      <input id="ntSavingsActual" type="number" min="0" step="100" value="2800" style="width:100%;padding:8px 10px;border-radius:8px;border:1px solid #475569;background:#0f172a;color:#fff;margin-bottom:10px;box-sizing:border-box;">

      <div id="ntBreakdown" style="background:#0f172a;border-radius:10px;padding:12px;font-size:13px;line-height:1.65;color:#e2e8f0;margin-bottom:12px;"></div>

      <h4 style="margin:10px 0 8px;font-size:14px;color:#facc15;">סימולטור "דליפות קטנות" חוזרות</h4>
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
      <div id="ntLeakResult" style="background:#0f172a;border-radius:10px;padding:10px 12px;font-size:13px;line-height:1.6;color:#fde68a;"></div>
    </div>

    <!-- כרטיס 3: תוכנית פעולה וצקליסט -->
    <div style="background:#1e293b;border:1px solid rgba(255,255,255,0.08);border-radius:14px;padding:16px;display:flex;flex-direction:column;justify-content:space-between;">
      <div>
        <h3 style="margin:0 0 12px;font-size:16px;color:#4ade80;">3. צ׳קליסט והמלצת פעולה ממוקדת</h3>
        <div id="ntActionPlan" style="background:#0f172a;border-radius:10px;padding:11px 12px;font-size:13px;line-height:1.6;color:#bae6fd;margin-bottom:12px;"></div>
        <div id="ntChecklist" style="display:flex;flex-direction:column;gap:8px;font-size:13px;color:#e2e8f0;">
          <label style="display:flex;gap:8px;align-items:flex-start;cursor:pointer;"><input type="checkbox" class="nt-chk" data-idx="0"><span>העברת סכום קבוע לחיסכון ביום כניסת המשכורת (לפני הוצאות משתנות)</span></label>
          <label style="display:flex;gap:8px;align-items:flex-start;cursor:pointer;"><input type="checkbox" class="nt-chk" data-idx="1"><span>בדיקת חיובים מתחדשים ומנויים מיותרים בכרטיס האשראי של החודש האחרון</span></label>
          <label style="display:flex;gap:8px;align-items:flex-start;cursor:pointer;"><input type="checkbox" class="nt-chk" data-idx="2"><span>השוואת מחירים על ביטוחים, תקשורת ועמלות בנק/מסחר</span></label>
          <label style="display:flex;gap:8px;align-items:flex-start;cursor:pointer;"><input type="checkbox" class="nt-chk" data-idx="3"><span>קביעת תקרת משלוחים/בילויים שבועית מראש</span></label>
        </div>
      </div>
      <div style="margin-top:14px;">
        <div id="ntChecklistStatus" style="padding:10px 12px;border-radius:10px;background:#0f172a;font-size:13px;color:#86efac;"></div>
        <div id="ntToast" style="margin-top:8px;font-size:12px;color:#facc15;min-height:18px;"></div>
      </div>
    </div>
  </div>
</section>

<script>
(function() {
  const STORAGE_KEY = "netoplus_smart_tools_v2";
  const ids = ["ntIncome","ntFixed","ntVariable","ntGoalLeft","ntBoost","ntSavingsActual","ntLeakAmt","ntLeakFreq"];
  const els = Object.fromEntries(ids.map(id => [id, document.getElementById(id)]));
  const fmt = n => Math.round(Number(n) || 0).toLocaleString("he-IL") + " ₪";
  let latestReportText = "";

  function showToast(msg) {
    const t = document.getElementById("ntToast");
    if (!t) return;
    t.textContent = msg;
    clearTimeout(t._timer);
    t._timer = setTimeout(() => { t.textContent = ""; }, 3500);
  }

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

  function syncFromPage() {
    let synced = 0;
    const inputs = Array.from(document.querySelectorAll("input, select"));
    for (const inp of inputs) {
      if (inp.closest("#netoplus-smart-tools")) continue;
      const labelText = ((inp.labels && inp.labels[0] && inp.labels[0].innerText) || inp.placeholder || inp.id || inp.name || "").toLowerCase();
      const val = Number(String(inp.value || "").replace(/[^0-9.-]/g, ""));
      if (!val || val <= 0) continue;
      if ((labelText.includes("יעד") || labelText.includes("goal") || labelText.includes("נשאר")) && !labelText.includes("חודש")) {
        els.ntGoalLeft.value = Math.round(val);
        synced++;
      } else if (labelText.includes("חיסכון") && (labelText.includes("חודש") || labelText.includes("הפקד"))) {
        els.ntSavingsActual.value = Math.round(val);
        synced++;
      }
    }
    recalc();
    showToast(synced > 0 ? "סונכרנו " + synced + " שדות מהדף" : "לא זוהו שדות מספרים פתוחים בדף — המספרים הנוכחיים נשמרו");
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

    const badge = document.getElementById("ntHealthBadge");
    if (freeCash < 0) {
      badge.textContent = "גירעון חודשי";
      badge.style.background = "rgba(248,113,113,0.16)";
      badge.style.color = "#f87171";
    } else if (saveRate >= 20) {
      badge.textContent = "קצב חיסכון מצוין (" + saveRate + "%)";
      badge.style.background = "rgba(74,222,128,0.16)";
      badge.style.color = "#4ade80";
    } else {
      badge.textContent = "יש מקום לשיפור (" + saveRate + "% חיסכון)";
      badge.style.background = "rgba(250,204,21,0.16)";
      badge.style.color = "#facc15";
    }

    document.getElementById("ntKpiGrid").innerHTML =
      "<div style=\\"background:#1e293b;border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:12px;\\"><div style=\\"font-size:12px;color:#94a3b8;\\">יתרה פנויה בחודש</div><div style=\\"font-size:19px;font-weight:800;margin-top:4px;color:" + (freeCash >= 0 ? "#4ade80" : "#f87171") + "\\">" + fmt(freeCash) + "</div></div>" +
      "<div style=\\"background:#1e293b;border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:12px;\\"><div style=\\"font-size:12px;color:#94a3b8;\\">שיעור חיסכון</div><div style=\\"font-size:19px;font-weight:800;margin-top:4px;color:#facc15;\\">" + saveRate + "%</div></div>" +
      "<div style=\\"background:#1e293b;border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:12px;\\"><div style=\\"font-size:12px;color:#94a3b8;\\">זמן משוער ליעד</div><div style=\\"font-size:19px;font-weight:800;margin-top:4px;color:#38bdf8;\\">" + (baseMonths ? baseMonths + " חודשים" : "—") + "</div></div>" +
      "<div style=\\"background:#1e293b;border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:12px;\\"><div style=\\"font-size:12px;color:#94a3b8;\\">קיצור עם תוספת הפקדה</div><div style=\\"font-size:19px;font-weight:800;margin-top:4px;color:#c084fc;\\">" + (boost > 0 ? (savedMonths > 0 ? "-" + savedMonths + " חודשים" : "ללא שינוי") : "הזז סליידר") + "</div></div>";

    let cashHtml = "";
    cashHtml += "<div>יתרה חודשית פנויה: <strong style=\\"color:" + (freeCash >= 0 ? "#4ade80" : "#f87171") + "\\">" + fmt(freeCash) + "</strong></div>";
    cashHtml += "<div>חיסכון חודשי בפועל: <strong>" + fmt(savingsActual) + "</strong> (" + saveRate + "% מההכנסה)</div>";
    cashHtml += "<div>זמן ליעד בקצב נוכחי: <strong>" + (baseMonths ? baseMonths + " חודשים" : "הגדר חיסכון חודשי") + "</strong></div>";
    if (boost > 0 && boostedMonths) {
      cashHtml += "<div style=\\"margin-top:6px;color:#facc15;\\">בהפקדה של " + fmt(savingsActual + boost) + "/חודש: <strong>" + boostedMonths + " חודשים</strong>" + (savedMonths > 0 ? " (חוסך " + savedMonths + " חודשים)" : "") + "</div>";
    }
    if (freeCash < 0) {
      cashHtml += "<div style=\\"margin-top:6px;color:#fca5a5;\\">נדרש צמצום של לפחות " + fmt(Math.abs(freeCash)) + " בחודש כדי להגיע לאיזון.</div>";
    }
    document.getElementById("ntCashSummary").innerHTML = cashHtml;

    const totalOut = fixedExp + varExp + savingsActual;
    const pctFixed = totalOut > 0 ? Math.round((fixedExp / totalOut) * 100) : 0;
    const pctVar = totalOut > 0 ? Math.round((varExp / totalOut) * 100) : 0;
    const pctSav = totalOut > 0 ? Math.round((savingsActual / totalOut) * 100) : 0;

    document.getElementById("ntBreakdown").innerHTML =
      "<div>קבועות: <strong>" + fmt(fixedExp) + "</strong> (" + pctFixed + "%) | משתנות: <strong>" + fmt(varExp) + "</strong> (" + pctVar + "%) | חיסכון: <strong>" + fmt(savingsActual) + "</strong> (" + pctSav + "%)</div>" +
      "<div style=\\"margin-top:6px;color:#93c5fd;\\">" + (varExp >= fixedExp ? "הוצאות משתנות הן המנוע המהיר ביותר לקיצוץ מיידי." : "הוצאות קבועות תופסות נתח גבוה — שווה לבדוק חוזים, ביטוחים והתחייבויות.") + "</div>";

    const leakAmt = Math.max(0, Number(els.ntLeakAmt.value) || 0);
    const leakFreq = Math.max(0, Number(els.ntLeakFreq.value) || 0);
    const monthlyLeak = Math.round(leakAmt * leakFreq * 4.33);
    const yearlyLeak = monthlyLeak * 12;
    const monthsShavedByLeak = monthlyLeak > 0 ? Math.max(0, Math.ceil(goalLeft / Math.max(1, savingsActual)) - Math.ceil(goalLeft / Math.max(1, savingsActual + monthlyLeak))) : 0;

    document.getElementById("ntLeakResult").innerHTML =
      "עלות חודשית משוערת: <strong>" + fmt(monthlyLeak) + "</strong> | שנתית: <strong>" + fmt(yearlyLeak) + "</strong>." +
      (monthsShavedByLeak > 0 ? " הסטת חצי מהסכום ליעד יכולה לקצר עד <strong>" + monthsShavedByLeak + " חודשים</strong>." : "");

    const cutTarget = Math.max(250, Math.round((varExp * 0.15) / 50) * 50);
    document.getElementById("ntActionPlan").innerHTML =
      "<strong>מה לעשות השבוע:</strong> יעד צמצום מומלץ של <strong>" + fmt(cutTarget) + "</strong> בהוצאות משתנות/דליפות, והעברתו לקופת היעד. אם תוסיף " + fmt(boost > 0 ? boost : 500) + " בחודש, תגיע ליעד מהר יותר.";

    const chks = Array.from(document.querySelectorAll(".nt-chk"));
    const done = chks.filter(c => c.checked).length;
    document.getElementById("ntChecklistStatus").textContent =
      "הושלמו " + done + " מתוך " + chks.length + " פעולות חיסכון.";

    latestReportText = [
      "סיכום תזרים וחיסכון — NeTo+",
      "הכנסה חודשית נטו: " + fmt(income),
      "הוצאות קבועות: " + fmt(fixedExp) + " | הוצאות משתנות: " + fmt(varExp),
      "יתרה פנויה בחודש: " + fmt(freeCash),
      "חיסכון חודשי בפועל: " + fmt(savingsActual) + " (" + saveRate + "%)",
      "סכום שנותר ליעד: " + fmt(goalLeft) + " | זמן משוער: " + (baseMonths ? baseMonths + " חודשים" : "לא הוגדר"),
      "דליפה שבועית משוערת: " + fmt(monthlyLeak) + "/חודש (" + fmt(yearlyLeak) + "/שנה)",
      "פעולות חיסכון שהושלמו: " + done + "/" + chks.length
    ].join("\n");

    saveState();
  }

  document.getElementById("ntSyncPageGoal").addEventListener("click", syncFromPage);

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
    showToast("נטענו נתוני דוגמה");
  });

  document.getElementById("ntCopyReport").addEventListener("click", function() {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(latestReportText).then(() => showToast("הסיכום הועתק ללוח")).catch(() => showToast("לא ניתן להעתיק אוטומטית"));
    } else {
      showToast("העתקה אינה נתמכת בדפדפן זה");
    }
  });

  document.getElementById("ntDownloadReport").addEventListener("click", function() {
    try {
      const blob = new Blob(["\uFEFF" + latestReportText], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "netoplus-savings-summary.txt";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast("הדוח הורד למחשב");
    } catch (e) {
      showToast("שגיאה בהורדת הדוח");
    }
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
    showToast("הנתונים אופסו");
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
console.log("שודרג הפורטל ב-" + filePath);
' "$PORTAL_FILE"

rm -f "${PORTAL_FILE}.bak.pro"
git add -A
git commit -m "Upgrade NeTo+ portal with KPI summary, targeted cut plan, and exportable report" || true
git remote set-url origin https://liorhagbi1:ghp_GOEFh5fAeWWzy081HwCCXqmAr1NsKU4ONyJn@github.com/liorhagbi1/NeToplus-site.git
git push -u origin main
git remote set-url origin https://github.com/liorhagbi1/NeToplus-site.git
echo "השדרוג הועלה בהצלחה ל-GitHub"
