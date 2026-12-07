#!/usr/bin/env python3
import subprocess
from pathlib import Path

ROOT = Path.cwd()
PUB = ROOT / "public"
FILES = ROOT / "files"
PUB.mkdir(parents=True, exist_ok=True)
FILES.mkdir(parents=True, exist_ok=True)

leak_finder_js = """(() => {
  if (window.__netoPublicLeakWired) return;
  window.__netoPublicLeakWired = true;
  const MODAL_ID = "neto-public-leak-backdrop";

  function ensureModal() {
    if (document.getElementById(MODAL_ID)) return;
    const style = document.createElement("style");
    style.textContent = `
      #${MODAL_ID} {
        position: fixed; inset: 0; background: rgba(15, 23, 42, 0.65);
        backdrop-filter: blur(4px); display: none; align-items: center;
        justify-content: center; z-index: 99999; padding: 16px;
        direction: rtl; font-family: inherit;
      }
      #${MODAL_ID}.is-open { display: flex; }
      #neto-leak-box {
        width: 100%; max-width: 460px; background: #fff; color: #0f172a;
        border-radius: 16px; padding: 24px; box-shadow: 0 24px 48px rgba(15,23,42,0.28);
        border: 1px solid #e2e8f0;
      }
      .neto-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 14px 0; }
      .neto-field label { display: block; font-size: 0.85rem; font-weight: 600; margin-bottom: 4px; color: #334155; }
      .neto-field input { width: 100%; box-sizing: border-box; padding: 9px 10px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.95rem; }
      .neto-res { background: #f0fdfa; border: 1px solid #99f6e4; border-radius: 10px; padding: 12px 14px; margin-bottom: 16px; line-height: 1.6; font-size: 0.92rem; }
      .neto-act { display: flex; gap: 10px; justify-content: flex-end; }
      .neto-sec { padding: 10px 16px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; color: #334155; cursor: pointer; font-weight: 600; }
      .neto-pri { padding: 10px 18px; border-radius: 8px; border: none; background: #0f766e; color: #fff; cursor: pointer; font-weight: 700; }
    `;
    document.head.appendChild(style);

    const wrap = document.createElement("div");
    wrap.id = MODAL_ID;
    wrap.innerHTML = `
      <div id="neto-leak-box">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <h3 style="margin:0;font-size:1.2rem;">מאתר דליפות מאשראי</h3>
          <button type="button" id="neto-x" style="background:none;border:none;font-size:1.3rem;cursor:pointer;color:#64748b;">&times;</button>
        </div>
        <p style="margin:6px 0 0;color:#475569;font-size:0.9rem;">חשב דליפה חודשית והעבר 50% מהסכום להפקדה החודשית שלך.</p>
        <div class="neto-grid">
          <div class="neto-field"><label>מנויים ושירותים (₪)</label><input type="number" id="nl-subs" min="0" step="10" value="150" /></div>
          <div class="neto-field"><label>משלוחים וקפה (₪)</label><input type="number" id="nl-food" min="0" step="10" value="400" /></div>
          <div class="neto-field"><label>קניות ספונטניות (₪)</label><input type="number" id="nl-misc" min="0" step="10" value="300" /></div>
          <div class="neto-field"><label>עמלות / חיובים קבועים (₪)</label><input type="number" id="nl-fees" min="0" step="10" value="100" /></div>
        </div>
        <div class="neto-res" id="nl-out"></div>
        <div class="neto-act">
          <button type="button" id="nl-close" class="neto-sec">סגור</button>
          <button type="button" id="nl-apply" class="neto-pri">החל חצי מהדליפה להפקדה</button>
        </div>
      </div>
    `;
    document.body.appendChild(wrap);

    ["nl-subs", "nl-food", "nl-misc", "nl-fees"].forEach((id) => {
      document.getElementById(id)?.addEventListener("input", calc);
    });
    document.getElementById("neto-x")?.addEventListener("click", close);
    document.getElementById("nl-close")?.addEventListener("click", close);
    wrap.addEventListener("click", (e) => { if (e.target.id === MODAL_ID) close(); });
    document.getElementById("nl-apply")?.addEventListener("click", () => {
      const half = calc();
      const dep = document.getElementById("monthly_deposit") || document.getElementById("sim-extra-deposit");
      if (dep) {
        dep.value = Math.round((Number(dep.value || 0) || 0) + half);
        dep.dispatchEvent(new Event("input", { bubbles: true }));
        dep.dispatchEvent(new Event("change", { bubbles: true }));
      }
      close();
    });
  }

  function calc() {
    const g = (id) => Math.max(0, Number(document.getElementById(id)?.value || 0) || 0);
    const total = g("nl-subs") + g("nl-food") + g("nl-misc") + g("nl-fees");
    const half = Math.round(total * 0.5);
    const yr = total * 12;
    const out = document.getElementById("nl-out");
    if (out) {
      out.innerHTML = `<strong>דליפה חודשית:</strong> ₪${total.toLocaleString("he-IL")} (₪${yr.toLocaleString("he-IL")}) בשנה<br><strong>תוספת להפקדה (50%):</strong> ₪${half.toLocaleString("he-IL")}`;
    }
    return half;
  }

  function open(e) {
    if (e) e.preventDefault();
    ensureModal();
    calc();
    document.getElementById(MODAL_ID)?.classList.add("is-open");
  }

  function close() {
    document.getElementById(MODAL_ID)?.classList.remove("is-open");
  }

  window.openNetoLeakFinder = open;

  function bind() {
    document.querySelectorAll("a, button, [role='button'], [data-leak-finder]").forEach((el) => {
      const t = (el.textContent || "").trim();
      if ((el.hasAttribute("data-leak-finder") || t.includes("דליפות")) && !el.dataset.netoBound) {
        el.dataset.netoBound = "1";
        el.addEventListener("click", open, true);
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => { ensureModal(); bind(); });
  } else {
    ensureModal(); bind();
  }
  new MutationObserver(bind).observe(document.documentElement, { childList: true, subtree: true });
})();
"""

(PUB / "leak-finder.js").write_text(leak_finder_js, encoding="utf-8")

tag = '<script src="/leak-finder.js"></script>'
for html_file in PUB.glob("*.html"):
    content = html_file.read_text(encoding="utf-8", errors="ignore")
    if "/leak-finder.js" not in content:
        if "</body>" in content:
            content = content.replace("</body>", f"  {tag}\n</body>", 1)
        else:
            content += f"\n{tag}\n"
        html_file.write_text(content, encoding="utf-8")

if (ROOT / ".git").exists():
    subprocess.run(["git", "add", "."], check=False)
    subprocess.run(["git", "commit", "-m", "Update NeTo+ client tools and v5 workbook"], check=False)
    subprocess.run(["git", "push"], check=False)

print("הסתיים בהצלחה — כל העמודים חוברו ומוכנים.")
