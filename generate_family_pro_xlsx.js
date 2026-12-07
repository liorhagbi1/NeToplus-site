const fs = require('fs');
const path = require('path');

let ExcelJS;
try {
  ExcelJS = require('exceljs');
} catch (err) {
  console.error('exceljs is not installed. Run: npm install exceljs');
  process.exit(1);
}

const COLORS = {
  navy: 'FF0F172A',
  slate: 'FF1E293B',
  green: 'FF15803D',
  greenSoft: 'FFDCFCE7',
  blueSoft: 'FFDBEAFE',
  amberSoft: 'FFFEF3C7',
  zebra: 'FFF8FAFC',
  border: 'FFCBD5E1',
  text: 'FF0F172A',
  white: 'FFFFFFFF'
};

function setBorder(cell) {
  cell.border = {
    top: { style: 'thin', color: { argb: COLORS.border } },
    bottom: { style: 'thin', color: { argb: COLORS.border } },
    left: { style: 'thin', color: { argb: COLORS.border } },
    right: { style: 'thin', color: { argb: COLORS.border } }
  };
}

function addTopBanner(ws, title, subtitle, lastCol) {
  ws.mergeCells(1, 1, 1, lastCol);
  ws.mergeCells(2, 1, 2, lastCol);

  const c1 = ws.getCell(1, 1);
  c1.value = title;
  c1.font = { name: 'Arial', bold: true, size: 15, color: { argb: COLORS.white } };
  c1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.navy } };
  c1.alignment = { vertical: 'middle', horizontal: 'right' };
  ws.getRow(1).height = 32;

  const c2 = ws.getCell(2, 1);
  c2.value = subtitle;
  c2.font = { name: 'Arial', size: 11, color: { argb: COLORS.white } };
  c2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.slate } };
  c2.alignment = { vertical: 'middle', horizontal: 'right' };
  ws.getRow(2).height = 22;

  ws.getRow(3).height = 10;
}

function styleHeaderRow(row, fillArgb, height = 28) {
  row.height = height;
  row.eachCell({ includeEmpty: false }, (cell) => {
    cell.font = { name: 'Arial', bold: true, size: 11, color: { argb: COLORS.white } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fillArgb } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    setBorder(cell);
  });
}

function styleRow(row, { fillArgb = COLORS.white, bold = false, height = 26, centerCols = [] } = {}) {
  row.height = height;
  row.eachCell({ includeEmpty: false }, (cell, colIdx) => {
    cell.font = { name: 'Arial', bold, size: 11, color: { argb: COLORS.text } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fillArgb } };
    cell.alignment = {
      vertical: 'middle',
      horizontal: centerCols.includes(colIdx) ? 'center' : 'right',
      wrapText: true
    };
    setBorder(cell);
  });
}

async function generateWorkbook(targetPath, planTier = 'Family Pro') {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'NeTo+ Pro Studio';
  wb.created = new Date();

  // 1. התחל_כאן
  const startWs = wb.addWorksheet('התחל_כאן', {
    views: [{ rightToLeft: true }]
  });
  startWs.columns = [{ width: 12 }, { width: 28 }, { width: 68 }];

  addTopBanner(
    startWs,
    `NeTo+ Pro Studio (${planTier}) - מדריך עבודה מהיר`,
    'כלי מסודר לתכנון קופת חירום, מעקב צבירה 12 חודשים והקצאת כסף שנחסך',
    3
  );
  styleHeaderRow(startWs.addRow(['שלב', 'לשונית', 'מה עושים בפועל']), COLORS.green, 28);

  const steps = [
    ['1', 'קופת_חירום_והקצאה', 'הזן הוצאות חודשיות בסיסיות, חודשי הגנה, יתרה נוכחית והפקדה חודשית. תראה כמה חודשי הגנה קיימים ואיך לחלק עודפי צבירה.'],
    ['2', 'תכנון_12_חודשים', 'הגדר יתרת פתיחה, יעד חודשי והתאמת קצב. עדכן בלת"ם או חריגה רק בחודש שבו נוצרה סטייה.'],
    ['3', 'מבט_על', 'צפה בסיכום המרוכז של קופת החירום, היתרה הצפויה אחרי שנה ומוכנות להפניית כסף לצמיחה.'],
    ['4', 'עיקרון עבודה', 'קודם בונים בסיס נזיל ובטוח, ורק אחר כך מקצים עודפים לפי אופק זמן ורמת סיכון שמתאימה לך.']
  ];

  steps.forEach((s, idx) => {
    const row = startWs.addRow(s);
    styleRow(row, {
      fillArgb: idx % 2 === 1 ? COLORS.zebra : COLORS.white,
      height: 40,
      centerCols: [1]
    });
    row.getCell(1).font = { name: 'Arial', bold: true, size: 12, color: { argb: COLORS.green } };
  });

  // 2. מבט_על
  const overWs = wb.addWorksheet('מבט_על', {
    views: [{ rightToLeft: true }]
  });
  overWs.columns = [{ width: 36 }, { width: 24 }, { width: 52 }];

  addTopBanner(
    overWs,
    'מבט_על - סיכום מצב וקופת חירום',
    'מתעדכן אוטומטית מהנתונים בלשוניות קופת_חירום_והקצאה ותכנון_12_חודשים',
    3
  );
  styleHeaderRow(overWs.addRow(['מדד', 'ערך', 'הסבר קצר']), COLORS.navy, 28);

  const overData = [
    ['יעד קופת חירום כולל', { formula: 'קופת_חירום_והקצאה!B8' }, 'הסכום הבסיסי לכיסוי חודשי ההגנה שבחרת'],
    ['יתרה נוכחית בקופת החירום', { formula: 'קופת_חירום_והקצאה!B6' }, 'כמה כסף כבר שמור בצד היום'],
    ['חודשי הגנה קיימים כעת', { formula: 'קופת_חירום_והקצאה!B10' }, 'כמה חודשי הוצאות בסיס מכוסים כרגע'],
    ['סכום חסר לקופת החירום', { formula: 'קופת_חירום_והקצאה!B9' }, 'כמה נותר להשלים עד ליעד קופת החירום'],
    ['יתרה מצטברת אחרי 12 חודשים', { formula: 'תכנון_12_חודשים!E19' }, 'צבירה צפויה כולל יתרת פתיחה, התאמות וקיזוז בלת"מים'],
    ['מוכנות להקצאה (1=מוכן, 0=קודם קופה)', { formula: 'IF(קופת_חירום_והקצאה!B9=0,1,0)' }, '1 אומר שהקופה הבסיסית מלאה ואפשר להפנות עודף']
  ];

  overData.forEach((d, idx) => {
    const row = overWs.addRow(d);
    styleRow(row, {
      fillArgb: idx === 5 ? COLORS.greenSoft : (idx % 2 === 1 ? COLORS.zebra : COLORS.white),
      bold: idx === 4 || idx === 5,
      height: 28,
      centerCols: [2]
    });
    if (idx === 0 || idx === 1 || idx === 3 || idx === 4) {
      row.getCell(2).numFmt = '#,##0';
    } else if (idx === 2) {
      row.getCell(2).numFmt = '0.0';
    } else if (idx === 5) {
      row.getCell(2).numFmt = '0';
    }
  });

  // 3. קופת_חירום_והקצאה
  const efWs = wb.addWorksheet('קופת_חירום_והקצאה', {
    views: [{ rightToLeft: true }]
  });
  efWs.columns = [{ width: 38 }, { width: 20 }, { width: 22 }, { width: 52 }];

  addTopBanner(
    efWs,
    'קופת חירום והקצאת כסף שנחסך',
    'שנה את התאים בכחול בהיר כדי להתאים את קופת החירום ואת חלוקת הצבירה השנתית',
    4
  );
  styleHeaderRow(efWs.addRow(['פרמטר', 'ערך', 'סכום', 'הנחיה מעשית']), COLORS.slate, 28);

  const efInputs = [
    ['הוצאות חודשיות בסיסיות', 8500, null, 'הוצאות מחיה הכרחיות בחודש'],
    ['חודשי הגנה רצויים', 3, null, 'מספר חודשי הכיסוי הרצוי (למשל 3 או 6)'],
    ['יתרה נוכחית בקופת החירום', 5000, null, 'הסכום שקיים כבר בקופה'],
    ['הפקדה חודשית מתוכננת', 1500, null, 'סכום קבוע שמועבר לחיסכון/קופה מדי חודש'],
    ['יעד קופת חירום כולל', { formula: 'B4*B5' }, null, 'הוצאות בסיס כפול חודשי הגנה'],
    ['סכום חסר לקופת החירום', { formula: 'IF(B8>B6,B8-B6,0)' }, null, 'הפער שנותר עד ליעד'],
    ['חודשי הגנה קיימים כעת', { formula: 'IF(B4>0,B6/B4,0)' }, null, 'מספר חודשי המחיה המכוסים כיום'],
    ['חודשים משוערים להשלמת היעד', { formula: 'IF(B7>0,B9/B7,0)' }, null, 'זמן משוער בקצב ההפקדה הנוכחי']
  ];

  efInputs.forEach((r, idx) => {
    const row = efWs.addRow(r);
    const isInput = idx < 4;
    styleRow(row, {
      fillArgb: isInput ? COLORS.blueSoft : (idx % 2 === 1 ? COLORS.zebra : COLORS.white),
      bold: !isInput,
      height: 27,
      centerCols: [2, 3]
    });
    if (idx === 1) {
      row.getCell(2).numFmt = '0';
    } else if (idx === 6 || idx === 7) {
      row.getCell(2).numFmt = '0.0';
    } else {
      row.getCell(2).numFmt = '#,##0';
    }
  });

  styleHeaderRow(
    efWs.addRow(['אפיק שימוש בכסף שנחסך', 'אחוז', 'סכום משוער (12 חודשים)', 'מתי מתאים (ללא ייעוץ אישי)']),
    COLORS.green,
    28
  );

  const allocData = [
    ['נזילות / פיקדון / קרן כספית', 0.5, { formula: 'IF(תכנון_12_חודשים!E19>B4,(תכנון_12_חודשים!E19-B4)*B13,0)' }, 'לכסף נזיל ובטוח לטווח קצר או להשלמת קופת החירום'],
    ['צמיחה ארוכת טווח (מדד / מניות)', 0.35, { formula: 'IF(תכנון_12_חודשים!E19>B4,(תכנון_12_חודשים!E19-B4)*B14,0)' }, 'לטווח ארוך ולמי שמוכן לתנודתיות'],
    ['כרית בלת"מים / יעד קרוב', 0.15, { formula: 'IF(תכנון_12_חודשים!E19>B4,(תכנון_12_חודשים!E19-B4)*B15,0)' }, 'להכלה של הוצאות נקודתיות בלי לפגוע ביעד המרכזי']
  ];

  allocData.forEach((a, idx) => {
    const row = efWs.addRow(a);
    styleRow(row, {
      fillArgb: idx % 2 === 1 ? COLORS.zebra : COLORS.white,
      height: 28,
      centerCols: [2, 3]
    });
    row.getCell(2).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.blueSoft } };
    row.getCell(2).numFmt = '0%';
    row.getCell(3).numFmt = '#,##0';
  });

  const sumRow = efWs.addRow([
    'סה"כ הקצאה',
    { formula: 'SUM(B13:B15)' },
    { formula: 'SUM(C13:C15)' },
    'מומלץ שסך האחוזים יהיה 100%'
  ]);
  styleRow(sumRow, { fillArgb: COLORS.zebra, bold: true, height: 27, centerCols: [2, 3] });
  sumRow.getCell(2).numFmt = '0%';
  sumRow.getCell(3).numFmt = '#,##0';

  // 4. תכנון_12_חודשים (sheet4.xml) — נוסחאות נקיות ופשוטות ללא פונקציות מיוחדות בעייתיות
  const planWs = wb.addWorksheet('תכנון_12_חודשים', {
    views: [{ rightToLeft: true }]
  });
  planWs.columns = [
    { width: 15 },
    { width: 18 },
    { width: 18 },
    { width: 17 },
    { width: 19 },
    { width: 19 },
    { width: 20 }
  ];

  addTopBanner(
    planWs,
    'תכנון וצבירה ל-12 חודשים',
    'עדכן פרמטרים בשורה 5 ועדכן בלת"ם/חריגה בעמודה C בחודשים שבהם נוצר פער',
    7
  );

  styleHeaderRow(
    planWs.addRow(['יתרת פתיחה', 'סכום פתיחה', 'יעד חודשי', 'סכום יעד', 'התאמת קצב', 'סכום התאמה', 'הערה']),
    COLORS.slate,
    26
  );

  const pRow = planWs.addRow(['פתיחה', 5000, 'חודשי', 1800, 'התאמה', 0, 'הזן ערכים בכחול']);
  styleRow(pRow, { fillArgb: COLORS.blueSoft, bold: true, height: 26, centerCols: [1, 2, 3, 4, 5, 6] });
  pRow.getCell(2).numFmt = '#,##0';
  pRow.getCell(4).numFmt = '#,##0';
  pRow.getCell(6).numFmt = '#,##0';

  planWs.getRow(6).height = 10;

  styleHeaderRow(
    planWs.addRow(['חודש', 'הפקדה מתוכננת', 'בלת"ם / חריגה', 'צבירה נטו', 'יתרה מצטברת', 'יעד מצטבר', 'הפרש מול יעד']),
    COLORS.green,
    28
  );

  const sampleBuffer = [0, 0, 450, 0, 0, 250, 0, 0, 0, 300, 0, 0];
  for (let m = 1; m <= 12; m++) {
    const r = 7 + m;
    const prevCum = m === 1 ? '$B$5' : `E${r - 1}`;
    const prevTarget = m === 1 ? '$B$5' : `F${r - 1}`;

    const row = planWs.addRow([
      `חודש ${m}`,
      { formula: '$D$5' },
      sampleBuffer[m - 1],
      { formula: `IF(B${r}>C${r},B${r}-C${r},0)` },
      { formula: `${prevCum}+D${r}` },
      { formula: `${prevTarget}+$D$5+$F$5` },
      { formula: `E${r}-F${r}` }
    ]);

    styleRow(row, {
      fillArgb: m % 2 === 0 ? COLORS.zebra : COLORS.white,
      height: 24,
      centerCols: [1, 2, 3, 4, 5, 6, 7]
    });
    row.getCell(3).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.amberSoft } };
    ['B', 'C', 'D', 'E', 'F', 'G'].forEach((col) => {
      row.getCell(col).numFmt = '#,##0';
    });
  }

  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  await wb.xlsx.writeFile(targetPath);
  return targetPath;
}

if (require.main === module) {
  const defaultOut = path.join(__dirname, 'public', 'files', 'family-pro.xlsx');
  generateWorkbook(defaultOut, 'Family Pro')
    .then((p) => console.log('Generated clean compatible workbook:', p))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { generateWorkbook };
