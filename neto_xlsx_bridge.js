function styleHeaderRow(row, fillArgb = "FF155EEF", fontArgb = "FFFFFFFF") {
  row.font = { bold: true, color: { argb: fontArgb }, size: 11 };
  row.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: fillArgb },
  };
  row.alignment = { vertical: "middle", horizontal: "right" };
  row.height = 24;
}

function styleSectionRow(row, fillArgb = "FFEFF4FF", textArgb = "FF155EEF") {
  row.font = { bold: true, color: { argb: textArgb }, size: 11 };
  row.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: fillArgb },
  };
  row.alignment = { vertical: "middle", horizontal: "right" };
  row.height = 22;
}

function applyGridBorders(sheet, startRow, endRow, startCol, endCol) {
  const thin = { style: "thin", color: { argb: "FFD0D5DD" } };
  for (let r = startRow; r <= endRow; r++) {
    const row = sheet.getRow(r);
    for (let c = startCol; c <= endCol; c++) {
      row.getCell(c).border = {
        top: thin,
        bottom: thin,
        left: thin,
        right: thin,
      };
    }
  }
}

async function generateWithExcelJs({ outPath, plan, clientData }) {
  const ExcelJS = require("exceljs");
  const wb = new ExcelJS.Workbook();
  wb.creator = "NeTo+";
  wb.created = new Date();

  const planLabel =
    plan === "family-pro"
      ? "Family Pro"
      : plan === "pro"
      ? "Pro"
      : "Basic";

  const ws = wb.addWorksheet("סקירה ותזרים", {
    views: [{ rightToLeft: true }],
  });

  ws.columns = [
    { width: 38 },
    { width: 20 },
    { width: 15 },
    { width: 46 },
  ];

  ws.mergeCells("A1:D1");
  const titleCell = ws.getCell("A1");
  titleCell.value = `NeTo+ (${planLabel}) – מפת דרכים ותכנון חיסכון: ${clientData.household_name}`;
  titleCell.font = { bold: true, size: 14, color: { argb: "FF101828" } };
  titleCell.alignment = { horizontal: "right", vertical: "middle" };
  ws.getRow(1).height = 28;

  ws.mergeCells("A2:D2");
  const subCell = ws.getCell("A2");
  subCell.value = `תקופה: ${clientData.active_period} | כחול בהיר = קלט לעדכון | אפור = נוסחה דינמית | ירוק בהיר = מנוף חיסכון`;
  subCell.font = { size: 10, italic: true, color: { argb: "FF475467" } };
  subCell.alignment = { horizontal: "right", vertical: "middle" };
  ws.getRow(2).height = 20;

  const hRow = ws.getRow(4);
  hRow.values = ["סעיף / מדד", "ערך", "סוג תא", "משמעות ופעולה מומלצת לחיסכון"];
  styleHeaderRow(hRow);

  const secIncome = ws.getRow(5);
  secIncome.values = ["הכנסות חודשיות", "", "", ""];
  styleSectionRow(secIncome);

  if (plan === "family-pro") {
    ws.getRow(6).values = ["הכנסה חודשית – בן/בת זוג / מקור 1", clientData.income_1, "קלט", "הכנסה נטו עיקרית 1"];
    ws.getRow(7).values = ["הכנסה חודשית – בן/בת זוג / מקור 2", clientData.income_2, "קלט", "הכנסה נטו נוספת 2"];
    ws.getRow(8).values = ["סה\"כ הכנסות נטו לחודש", { formula: "SUM(B6:B7)" }, "נוסחה", "סך ההכנסות הנכנסות למשק הבית"];
  } else {
    ws.getRow(6).values = ["הכנסה חודשית נטו", clientData.net_income, "קלט", "הכנסה חודשית נטו למשק הבית"];
    ws.getRow(7).values = ["הכנסות נוספות / צדדיות", 0, "קלט", "עבודה נוספת, בונוסים או הכנסות משניות"];
    ws.getRow(8).values = ["סה\"כ הכנסות נטו לחודש", { formula: "SUM(B6:B7)" }, "נוסחה", "סך ההכנסות הנכנסות לחודש"];
  }

  const secExp = ws.getRow(10);
  secExp.values = ["הוצאות חודשיות", "", "", ""];
  styleSectionRow(secExp);

  ws.getRow(11).values = ["הוצאות קבועות", clientData.fixed_expenses, "קלט", "דיור/משכנתא, חשבונות קבועים, ביטוחים והתחייבויות"];
  ws.getRow(12).values = ["הוצאות משתנות", clientData.variable_expenses, "קלט", "מזון, תחבורה, משפחה/ילדים, קניות ופנאי"];
  ws.getRow(13).values = ["סה\"כ הוצאות חודשיות", { formula: "SUM(B11:B12)" }, "נוסחה", "סך כל ההוצאות החודשיות"];

  const secFlow = ws.getRow(15);
  secFlow.values = ["תזרים, מנופי חיסכון וקרן חירום", "", "", ""];
  styleSectionRow(secFlow);

  ws.getRow(16).values = ["תזרים חודשי נטו", { formula: "B8-B13" }, "נוסחה", "הכנסות פחות הוצאות – מרווח הנשימה החודשי"];
  ws.getRow(17).values = [
    "אחוז הוצאות משתנות מההכנסה",
    { formula: "IF(B8>0,B12/B8,0)" },
    "נוסחה",
    "כאן לרוב נמצאות ההזדמנויות המהירות ביותר לצמצום הוצאות",
  ];
  ws.getRow(18).values = [
    "חיסכון חודשי מצמצום 10% במשתנות",
    { formula: "ROUND(B12*0.1,0)" },
    "נוסחה",
    "סכום חודשי שמתפנה מקיצוץ מתון של 10% בהוצאות המשתנות",
  ];
  ws.getRow(19).values = ["יתרה נזילה / מזומן", clientData.liquid_cash, "קלט", "מזומן ויתרות נזילות זמינות"];
  ws.getRow(20).values = ["הוצאות בסיסיות לחודש", clientData.basic_expenses, "קלט", "בסיס לחישוב יעד קרן החירום"];
  ws.getRow(21).values = ["חודשי הגנה לקרן חירום", clientData.protection_months, "קלט", "מספר חודשי ההגנה הרצויים"];
  ws.getRow(22).values = ["יעד קרן חירום", { formula: "B20*B21" }, "נוסחה", "הוצאות בסיסיות כפול חודשי ההגנה"];
  ws.getRow(23).values = ["קרן חירום קיימת", clientData.current_fund, "קלט", "הסכום שכבר צבור לקרן החירום"];
  ws.getRow(24).values = ["פער ליעד קרן חירום", { formula: "MAX(0,B22-B23)" }, "נוסחה", "כמה חסר להשלמת יעד קרן החירום"];
  ws.getRow(25).values = ["הפקדה חודשית מתוכננת", clientData.monthly_deposit, "קלט", "הפקדה קבועה לחיסכון / קרן חירום (מומלץ להעביר בתחילת חודש)"];
  ws.getRow(26).values = [
    "חודשים משוערים להשלמת היעד",
    { formula: "IF(B24<=0,0,IF(B25>0,ROUNDUP(B24/B25,1),999))" },
    "נוסחה",
    "זמן משוער להשלמת קרן החירום בקצב ההפקדה הנוכחי",
  ];
  ws.getRow(27).values = [
    "אחוז חיסכון מההכנסה",
    { formula: "IF(B8>0,B25/B8,0)" },
    "נוסחה",
    "שיעור ההפקדה החודשית מתוך סך ההכנסה",
  ];
  ws.getRow(28).values = [
    "צפי חיסכון שנתי (הפקדה + קיצוץ 10% במשתנות)",
    { formula: "(B25+B18)*12" },
    "נוסחה",
    "כמה כסף יצטבר בשנה בשילוב ההפקדה הקבועה וצמצום 10% במשתנות",
  ];

  const currencyRows = [6, 7, 8, 11, 12, 13, 16, 18, 19, 20, 22, 23, 24, 25, 28];
  for (const r of currencyRows) {
    ws.getCell(`B${r}`).numFmt = "₪#,##0";
  }
  ws.getCell("B17").numFmt = "0.0%";
  ws.getCell("B21").numFmt = "0";
  ws.getCell("B26").numFmt = "0.0";
  ws.getCell("B27").numFmt = "0.0%";

  const formulaRows = [8, 13, 16, 17, 22, 24, 26, 27];
  for (const r of formulaRows) {
    ws.getCell(`A${r}`).font = { bold: true };
    ws.getCell(`B${r}`).font = { bold: true };
    ws.getCell(`B${r}`).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFF2F4F7" },
    };
  }

  const savingHighlightRows = [18, 28];
  for (const r of savingHighlightRows) {
    ws.getCell(`A${r}`).font = { bold: true, color: { argb: "FF065F46" } };
    ws.getCell(`B${r}`).font = { bold: true, color: { argb: "FF065F46" } };
    ws.getCell(`B${r}`).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFECFDF3" },
    };
  }

  const inputRows = [6, 7, 11, 12, 19, 20, 21, 23, 25];
  for (const r of inputRows) {
    ws.getCell(`B${r}`).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFF5F8FF" },
    };
  }

  applyGridBorders(ws, 4, 28, 1, 4);

  // --- גיליון 2: תקציב מול ביצוע חודשי (ל-Pro ו-Family Pro) ---
  if (plan === "pro" || plan === "family-pro") {
    const wsActuals = wb.addWorksheet("תקציב מול ביצוע", {
      views: [{ rightToLeft: true }],
    });
    wsActuals.columns = [
      { width: 32 },
      { width: 18 },
      { width: 18 },
      { width: 18 },
      { width: 34 },
    ];

    wsActuals.mergeCells("A1:E1");
    wsActuals.getCell("A1").value =
      `בקרת תקציב מול ביצוע בפועל (${clientData.active_period}) – ${clientData.household_name}`;
    wsActuals.getCell("A1").font = { bold: true, size: 13 };
    wsActuals.getCell("A1").alignment = { horizontal: "right", vertical: "middle" };
    wsActuals.getRow(1).height = 26;

    const aHead = wsActuals.getRow(3);
    aHead.values = [
      "סעיף",
      "תקציב מתוכנן",
      "ביצוע בפועל",
      "פער / סטייה",
      "איך חוסכים יותר בסעיף זה",
    ];
    styleHeaderRow(aHead);

    const actualLines = [
      [
        "הכנסות נטו",
        "='סקירה ותזרים'!B8",
        "='סקירה ותזרים'!B8",
        "=C4-B4",
        "מעקב אחרי הכנסה בפועל כולל בונוסים והחזרים",
      ],
      [
        "הוצאות קבועות",
        "='סקירה ותזרים'!B11",
        "='סקירה ותזרים'!B11",
        "=B5-C5",
        "בדיקת מנויים כפולים, ביטוחים, תקשורת ותנאי אשראי פעם בשנה",
      ],
      [
        "הוצאות משתנות",
        "='סקירה ותזרים'!B12",
        "='סקירה ותזרים'!B12",
        "=B6-C6",
        "קביעת תקרת קניות שבועית + רשימת קניות קבועה לפני סופר",
      ],
      [
        "הפקדה לחיסכון / קרן חירום",
        "='סקירה ותזרים'!B25",
        "='סקירה ותזרים'!B25",
        "=C7-B7",
        "העברה אוטומטית לחיסכון בתחילת חודש לפני שההוצאות זולגות",
      ],
    ];

    actualLines.forEach(([label, planFormula, actFormula, diffFormula, tip], idx) => {
      const rNum = 4 + idx;
      const r = wsActuals.getRow(rNum);
      r.values = [label, { formula: planFormula }, { formula: actFormula }, { formula: diffFormula }, tip];
      r.getCell(2).numFmt = "₪#,##0";
      r.getCell(3).numFmt = "₪#,##0";
      r.getCell(4).numFmt = "+₪#,##0;-₪#,##0;₪0";
      r.getCell(3).fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFF5F8FF" },
      };
      r.getCell(4).font = { bold: true };
    });

    applyGridBorders(wsActuals, 3, 7, 1, 5);

    // --- גיליון 3: תחזית 12 חודשים ---
    const wsForecast = wb.addWorksheet("תחזית 12 חודשים", {
      views: [{ rightToLeft: true }],
    });

    wsForecast.columns = [
      { width: 14 },
      { width: 20 },
      { width: 20 },
      { width: 22 },
      { width: 22 },
    ];

    wsForecast.mergeCells("A1:E1");
    wsForecast.getCell("A1").value =
      `תחזית 12 חודשים – התקדמות קרן חירום (${clientData.household_name})`;
    wsForecast.getCell("A1").font = { bold: true, size: 13 };
    wsForecast.getCell("A1").alignment = { horizontal: "right", vertical: "middle" };
    wsForecast.getRow(1).height = 26;

    const fHead = wsForecast.getRow(3);
    fHead.values = [
      "חודש",
      "יתרת קרן פתיחה",
      "הפקדה חודשית",
      "יתרת קרן סגירה",
      "יעד קרן חירום",
    ];
    styleHeaderRow(fHead);

    for (let m = 1; m <= 12; m++) {
      const rowNum = 3 + m;
      const r = wsForecast.getRow(rowNum);
      const openingFormula = m === 1 ? "='סקירה ותזרים'!B23" : `=D${rowNum - 1}`;
      r.values = [
        `חודש ${m}`,
        { formula: openingFormula },
        { formula: "='סקירה ותזרים'!B25" },
        { formula: `=B${rowNum}+C${rowNum}` },
        { formula: "='סקירה ותזרים'!B22" },
      ];
      r.getCell(2).numFmt = "₪#,##0";
      r.getCell(3).numFmt = "₪#,##0";
      r.getCell(4).numFmt = "₪#,##0";
      r.getCell(5).numFmt = "₪#,##0";
      r.getCell(4).font = { bold: true };
    }

    applyGridBorders(wsForecast, 3, 15, 1, 5);
  }

  // --- גיליון הוראות שימוש ותכנית חיסכון ---
  const wsGuide = wb.addWorksheet("הוראות וחיסכון", {
    views: [{ rightToLeft: true }],
  });
  wsGuide.columns = [{ width: 30 }, { width: 66 }];

  wsGuide.mergeCells("A1:B1");
  wsGuide.getCell("A1").value = "תכנית פעולה מעשית לחיסכון והתנהלות עם NeTo+";
  wsGuide.getCell("A1").font = { bold: true, size: 13 };
  wsGuide.getCell("A1").alignment = { horizontal: "right", vertical: "middle" };
  wsGuide.getRow(1).height = 26;

  const guideRows = [
    ["1. שים את החיסכון ראשון", "העבר את ההפקדה החודשית לחיסכון/קרן חירום מיד כשנכנסת המשכורת – אל תחכה לראות מה יישאר בסוף החודש."],
    ["2. כלל 10% על הוצאות משתנות", "בחר סעיף משתנה אחד (משלוחים, קניות ספונטניות, בילויים) והורד ממנו 10%–15% החודש. ההשפעה המצטברת לאורך שנה משמעותית."],
    ["3. סריקת דליפות קבועות אחת לרבעון", "עבור על חיובי האשראי וההוראות הקבועות ובטל מנויים/שירותים שלא מנוצלים או שניתן להוזיל."],
    ["4. עבודה חודשית מסודרת", "שמור עותק חדש בתחילת כל חודש, עדכן את התאים הכחולים, ובדוק שהפער לקרן החירום קטן בהדרגה."],
  ];

  guideRows.forEach(([step, desc], idx) => {
    const r = wsGuide.getRow(idx + 3);
    r.values = [step, desc];
    r.getCell(1).font = { bold: true };
    r.alignment = { horizontal: "right", vertical: "middle", wrapText: true };
    r.height = 32;
  });

  applyGridBorders(wsGuide, 3, 6, 1, 2);

  await wb.xlsx.writeFile(outPath);
}

async function generateWithSheetJs({ outPath, plan, clientData }) {
  const XLSX = require("xlsx");
  const wb = XLSX.utils.book_new();

  const rows = [
    ["NeTo+ – סקירה פיננסית", clientData.household_name, `תקופה: ${clientData.active_period}`],
    ["סעיף", "ערך", "פירוט"],
    ["סה\"כ הכנסות נטו", clientData.net_income, "הכנסה חודשית נטו"],
    ["הוצאות קבועות", clientData.fixed_expenses, "הוצאות קבועות"],
    ["הוצאות משתנות", clientData.variable_expenses, "הוצאות משתנות"],
    ["סה\"כ הוצאות", clientData.total_expenses, "הוצאות קבועות + משתנות"],
    ["תזרים חודשי נטו", clientData.monthly_cashflow, "הכנסות פחות הוצאות"],
    ["חיסכון מקיצוץ 10% במשתנות", clientData.quick_10pct_variable_saving, "חיסכון חודשי משוער"],
    ["יעד קרן חירום", clientData.target_emergency_fund, `${clientData.protection_months} חודשי הגנה`],
    ["קרן חירום קיימת", clientData.current_fund, "יתרת קרן חירום"],
    ["הפקדה חודשית", clientData.monthly_deposit, "הפקדה חודשית מתוכננת"],
    ["אחוז חיסכון", clientData.savings_goal_pct, "חלק מההכנסה"],
    ["צפי חיסכון שנתי", clientData.projected_annual_savings, "12 חודשים קדימה"],
  ];

  const ws = XLSX.utils.aoa_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, "סקירה ותזרים");

  if (plan === "pro" || plan === "family-pro") {
    const fRows = [["חודש", "יתרת פתיחה", "הפקדה חודשית", "יתרת סגירה"]];
    let bal = clientData.current_fund;
    for (let m = 1; m <= 12; m++) {
      const open = bal;
      const close = open + clientData.monthly_deposit;
      fRows.push([`חודש ${m}`, open, clientData.monthly_deposit, close]);
      bal = close;
    }
    const wsF = XLSX.utils.aoa_to_sheet(fRows);
    XLSX.utils.book_append_sheet(wb, wsF, "תחזית 12 חודשים");
  }

  XLSX.writeFile(wb, outPath);
}

async function generateWorkbookFile({ outPath, plan, clientData }) {
  try {
    await generateWithExcelJs({ outPath, plan, clientData });
    return { engine: "exceljs", outPath };
  } catch (_) {
    await generateWithSheetJs({ outPath, plan, clientData });
    return { engine: "xlsx", outPath };
  }
}

module.exports = {
  generateWorkbookFile,
};
