#!/bin/zsh
set -e

PORTAL_FILE=$(find . -maxdepth 3 -name "portal.html" -not -path "*/node_modules/*" | head -n 1)
if [ -z "$PORTAL_FILE" ]; then
  echo "לא נמצא portal.html בפרויקט"
  exit 1
fi
echo "נמצא קובץ: $PORTAL_FILE"

SERVER_FILE=""
for candidate in server.js index.js app.js src/server.js src/index.js; do
  if [ -f "$candidate" ]; then
    SERVER_FILE="$candidate"
    break
  fi
done

if [ -n "$SERVER_FILE" ]; then
  if ! grep -q "/portal.html" "$SERVER_FILE"; then
    cp "$SERVER_FILE" "${SERVER_FILE}.bak"
    node -e '
      const fs = require("fs");
      const path = require("path");
      const serverPath = process.argv[1];
      const portalRel = process.argv[2].replace(/^\.\//, "");
      let code = fs.readFileSync(serverPath, "utf8");
      const routeSnippet = `\napp.get(["/portal", "/portal.html"], (req, res) => {\n  res.sendFile(path.resolve(process.cwd(), "${portalRel}"));\n});\n`;
      if (code.includes("app.listen")) {
        code = code.replace(/app\.listen\s*\(/, routeSnippet + "\napp.listen(");
      } else {
        code += routeSnippet;
      }
      fs.writeFileSync(serverPath, code, "utf8");
    ' "$SERVER_FILE" "$PORTAL_FILE"
    rm -f "${SERVER_FILE}.bak"
    echo "עודכן נתיב /portal.html בתוך $SERVER_FILE"
  else
    echo "נתיב /portal.html כבר קיים ב-$SERVER_FILE"
  fi
else
  echo "לא נמצא קובץ שרת (server.js / index.js / app.js)"
fi

rm -f public/portal.html.bak
git add -A
git commit -m "Fix /portal.html route and deployment" || true
git remote set-url origin https://liorhagbi1:ghp_GOEFh5fAeWWzy081HwCCXqmAr1NsKU4ONyJn@github.com/liorhagbi1/NeToplus-site.git
git push -u origin main
git remote set-url origin https://github.com/liorhagbi1/NeToplus-site.git
echo "הסתיים בהצלחה"
