const fs = require("fs");
const path = require("path");

const START_TAG = "<!-- NETO_PUBLIC_LEAK_FIX_START -->";
const END_TAG = "<!-- NETO_PUBLIC_LEAK_FIX_END -->";

const injection = `
${START_TAG}
<div id="neto-public-leak-backdrop" style="display:none;position:fixed;inset:0;background:rgba(10,14,23,0.78);backdrop-filter:blur(4px);z-index:2147483647;padding:18px;overflow-y:auto;">
  <div style="max-width:700px;margin:32px auto;background:#141923;color:#f8fafc;border:1px solid rgba(245,197,66,0.5);border-radius:18px;padding:24px;direction:rtl;text-align:right;font-family:system-ui,-apple-system,sans-serif;box-shadow:0 24px 60px rgba(0,0,0,0.65);">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
      <h2 style="margin:0;font-size:22px;color:#f5c542;">מאתר דליפות מאשראי</h2>
      <button type="button" id="neto-pub-leak-x" style="background:transparent;color:#e2e8f0;border:1px solid #475569;border-radius:10px;padding:6px 12px;cursor:pointer;">סגור ✕</button>
    </div>
    <p style="margin:8px 0 16px;color:#cbd5e1;font-size:14px;">
      הזן סכומים חודשיים או הדבק שורות מתדפיס אשראי (למשל: <code>וולט 240</code>, <code>מנויים 95</code>) כדי לזהות כמה כסף יוצא בחודש ובשנה.
    </p>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;">
      <div>
        <label style="display:block;font-size:13px;margin-bottom:4px;color:#e2e8f0;">מנויים וחיובים חוזרים (₪)</label>
        <input id="neto-pub-subs" type="number" min="0" value="180" style="width:100%;padding:10px;border-radius:10px;border:1px solid #334155;background:#0f131b;color:#fff;margin-bottom:10px;" />
      </div>
      <div>
        <label style="display:block;font-size:13px;margin-bottom:4px;color:#e2e8f0;">משלוחים / קפה / בילויים (₪)</label>
        <input id="neto-pub-food" type="number" min="0" value="650" style="width:100%;padding:10px;border-radius:10px;border:1px solid #334155;background:#0f131b;color:#fff;margin-bottom:10px;" />
      </div>
      <div>
        <label style="display:block;font-size:13px;margin-bottom:4px;color:#e2e8f0;">קניות ספונטניות / חניה (₪)</label>
        <input id="neto-pub-misc" type="number" min="0" value="350" style="width:100%;padding:10px;border-radius:10px;border:1px solid #334155;background:#0f131b;color:#fff;margin-bottom:10px;" />
      </div>
    </div>
    <label style="display:block;font-size:13px;margin-bottom:4px;color:#e2e8f0;">הדבקת שורות מתדפיס (אופציונלי)</label>
    <textarea id="neto-pub-lines" rows="3" placeholder="לדוגמה: ספוטיפיי 25, משלוח 140" style="width:100%;padding:10px;border-radius:10px;border:1px solid #334155;background:#0f131b;color:#fff;margin-bottom:12px;"></textarea>
    <div id="neto-pub-summary" style="background:rgba(245,197,66,0.1);border:1px solid rgba(245,197,66,0.35);border-radius:12px;padding:12px 14px;margin-bottom:14px;font-size:14px;"></div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;">
      <button type="button" id="neto-pub-apply" style="background:#f5c542;color:#111827;border:0;border-radius:10px;padding:11px 16px;font-weight:800;cursor:pointer;">העבר חצי מהדליפה להפקדה חודשית</button>
      <button type="button" id="neto-pub-close" style="background:transparent;color:#e2e8f0;border:1px solid #475569;border-radius:10px;padding:11px 16px;cursor:pointer;">סגור</button>
    </div>
  </div>
</div>

<script>
(function () {
  if (window.__netoPublicLeakWired) return;
  window.__netoPublicLeakWired = true;

  function calcPublicLeak() {
    const subs = Number(document.getElementById("neto-pub-subs")?.value || 0);
    const food = Number(document.getElementById("neto-pub-food")?.value || 0);
    const misc = Number(document.getElementById("neto-pub-misc")?.value || 0);
    const lines = document.getElementById("neto-pub-lines")?.value || "";
    const nums = (lines.match(/\\d+(?:[.,]\\d+)?/g) || []).reduce(
      (sum, x) => sum + (parseFloat(x.replace(",", ".")) || 0),
      0
    );
    const monthly = Math.max(0, subs + food + misc + nums);
    const half = Math.round(monthly * 0.5);
    const box = document.getElementById("neto-pub-summary");
    if (box) {
      box.innerHTML =
        "דליפות משוערות: <strong>₪" +
        Math.round(monthly).toLocaleString("he-IL") +
        "</strong> / חודש (<strong>₪" +
        Math.round(monthly * 12).toLocaleString("he-IL") +
        "</strong> / שנה) • צמצום 50% יפנה <strong>₪" +
        half.toLocaleString("he-IL") +
        "</strong> בחודש.";
    }
    return half;
  }

  function openPublicLeak(e) {
    if (e) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
    calcPublicLeak();
    const el = document.getElementById("neto-public-leak-backdrop");
    if (el) el.style.display = "block";
  }

  function closePublicLeak() {
    const el = document.getElementById("neto-public-leak-backdrop");
    if (el) el.style.display = "none";
  }

  document.addEventListener(
    "click",
    function (e) {
      const target = e.target.closest("a, button, [role='button']");
      if (!target) return;
      const txt = (target.textContent || "").replace(/\\s+/g, " ").trim();
      const href = (target.getAttribute("href") || "").trim();
      if (txt.includes("מאתר דליפות מאשראי") || href === "#statement-plan") {
        openPublicLeak(e);
      }
    },
    true
  );

  ["neto-pub-subs", "neto-pub-food", "neto-pub-misc", "neto-pub-lines"].forEach((id) => {
    document.getElementById(id)?.addEventListener("input", calcPublicLeak);
  });

  document.getElementById("neto-pub-leak-x")?.addEventListener("click", closePublicLeak);
  document.getElementById("neto-pub-close")?.addEventListener("click", closePublicLeak);
  document.getElementById("neto-public-leak-backdrop")?.addEventListener("click", (e) => {
    if (e.target.id === "neto-public-leak-backdrop") closePublicLeak();
  });
  document.getElementById("neto-pub-apply")?.addEventListener("click", () => {
    const half = calcPublicLeak();
    const dep = document.getElementById("monthly_deposit") || document.getElementById("sim-extra-deposit");
    if (dep) {
      dep.value = Math.round((Number(dep.value || 0) || 0) + half);
      dep.dispatchEvent(new Event("input", { bubbles: true }));
    }
    closePublicLeak();
  });
})();
</script>
${END_TAG}
`;

const publicDir = path.join(process.cwd(), "public");
const files = ["index.html", "checkout.html", "portal.html"];

for (const name of files) {
  const filePath = path.join(publicDir, name);
  if (!fs.existsSync(filePath)) continue;
  let html = fs.readFileSync(filePath, "utf8");
  const s = html.indexOf(START_TAG);
  const e = html.indexOf(END_TAG);
  if (s !== -1 && e !== -1) {
    html = html.slice(0, s) + injection.trim() + html.slice(e + END_TAG.length);
  } else if (html.includes("</body>")) {
    html = html.replace("</body>", injection.trim() + "\n</body>");
  } else {
    html = html + "\n" + injection.trim();
  }
  fs.writeFileSync(filePath, html, "utf8");
  console.log("Updated ./public/" + name);
}
