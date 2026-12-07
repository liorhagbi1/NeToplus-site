const fs = require('fs');
const path = require('path');

let ExcelJS;
try {
  ExcelJS = require('exceljs');
} catch (err) {
  console.error('exceljs is not installed. Run: npm install exceljs');
  process.exit(1);
}

function styleHeader(row, fillArgb = '152238', fontArgb = 'FFFFFF') {
  row.font = { bold: true, size: 11, color: { argb: fontArgb } };
  row.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: fillArgb }
  };
  row.alignment = { vertical: 'middle', horizontal: 'right', wrapText: true };
}

function formatMoneyCol(ws, colLetters, numFmt = '#,##0" ₪"') {
  colLetters.forEach((col) => {
    ws.getColumn(col).numFmt = numFmt;
  });
}

async function generateWorkbook(targetPath, planTier = 'Pro') {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'NeTo+ Pro Studio';
  wb.created = new Date();

  // 1. לשונית התחלה מהירה ופרקטית
  const startWs = wb.addWorksheet('התחל_כאן', { views: [{ rightToLeft: true }] });
  startWs.columns = [{ width: 28 }, { width: 68 }];

  const titleRow = startWs.addRow(['NeTo+ Pro Studio — מפת דרכים לתכנון וקופת חירום', `מסלול: ${planTier}`]);
  titleRow.font = { bold: true, size: 15, color: { argb: '0F172A' } };
  titleRow.height = 28;

  startWs.addRow(['שלב', 'מה עושים בפועל ב-10 דקות הראשונות']);
  styleHeader(startWs.getRow(2), '16A34A', 'FFFFFF');

  const steps = [
    ['1. קופת חירום (לשונית 2)', 'הזן הוצאות חודשיות בסיסיות וכמה חודשי הגנה חשובים לך. תראה מיד כמה חסר ליעד וכמה חודשים ייקח לסגור אותו בקצב הנוכחי.'],
    ['2. תכנון 12 חודשים (לשונית 3)', 'עדכן יתרת פתיחה, צבירה חודשית מתוכננת ובלת"מים/חריגות נקודתיות. הטבלה מחשבת אוטומטית צבירה, יעדי ביניים וסטייה.'],
    ['3. בדיקת עמידה חודשית', 'פעם בחודש עדכן רק את השורה הרלוונטית — בלי לבנות טבלאות חדשות ובלי ללכת לאיבוד בפרטים מיותרים.'],
    ['4. חודש עם חריגה / בלת"ם', 'אם חרגת — אל תמחק את התוכנית. הזן את הסכום בעמודת הבלת"ם או חלק את הפער על החודשים הבאים בלשונית התכנון.']
  ];
  steps.forEach((r, idx) => {
    const row = startWs.addRow(r);
    row.alignment = { vertical: 'top', horizontal: 'right', wrapText: true };
    row.height = 36;
    if (idx % 2 === 1) {
      row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'F8FAFC' } };
    }
  });

  // 2. לשונית קופת חירום פרקטית
  const efWs = wb.addWorksheet('קופת_חירום', { views: [{ rightToLeft: true }] });
  efWs.columns = [
    { width: 34 },
    { width: 20 },
    { width: 46 }
  ];
  efWs.addRow(['פרמטר / מדד', 'ערך', 'הסבר פרקטי']);
  styleHeader(efWs.getRow(1));

  efWs.addRow(['הוצאות חודשיות בסיסיות', 8500, 'שכירות/משכנתא, מזון, חשבונות ותחבורה הכרחית']);
  efWs.addRow(['חודשי הגנה מומלצים', 3, '3 חודשים = בסיס מינימלי | 6 חודשים = שקט נפשי גבוה']);
  efWs.addRow(['יתרה נוכחית בקופת החירום', 5000, 'כמה כבר יושב בצד היום']);
  efWs.addRow(['הפקדה חודשית מתוכננת לקופה', 1500, 'כמה את/ה מעביר/ה אוטומטית בכל חודש']);
  efWs.addRow(['יעד קופת חירום כולל', { formula: '=B2*B3' }, 'הסכום המלא לכיסוי התקופה שבחרת']);
  efWs.addRow(['סכום חסר להשלמת היעד', { formula: '=MAX(0,B6-B4)' }, 'כמה נשאר לצבור עד ליעד']);
  efWs.addRow(['חודשי הגנה קיימים כעת', { formula: '=IF(B2>0,B4/B2,0)' }, 'כמה חודשי מחיה בסיסיים מכוסים כבר היום']);
  efWs.addRow(['חודשים משוערים לסגירת היעד', { formula: '=IF(B5>0,ROUNDUP(B7/B5,1),0)' }, 'כמה חודשים ייקח להגיע ליעד בקצב ההפקדה הנוכחי']);

  efWs.getColumn('B').numFmt = '#,##0.0" ₪"';
  efWs.getCell('B2').numFmt = '#,##0" ₪"';
  efWs.getCell('B3').numFmt = '0" חודשים"';
  efWs.getCell('B4').numFmt = '#,##0" ₪"';
  efWs.getCell('B5').numFmt = '#,##0" ₪"';
  efWs.getCell('B6').numFmt = '#,##0" ₪"';
  efWs.getCell('B7').numFmt = '#,##0" ₪"';
  efWs.getCell('B8').numFmt = '0.0" חודשים"';
  efWs.getCell('B9').numFmt = '0.0" חודשים"';

  // 3. לשונית תכנון וצבירה ל-12 חודשים כולל בלת"ם/חריגה
  const planWs = wb.addWorksheet('תכנון_12_חודשים', { views: [{ rightToLeft: true }] });
  planWs.columns = [
    { width: 22 },
    { width: 18 },
    { width: 22 },
    { width: 18 },
    { width: 20 },
    { width: 20 },
    { width: 26 }
  ];

  planWs.addRow(['יתרת פתיחה', 5000, 'יעד צבירה חודשי', 1800, 'התאמת קצב חודשית', 0, 'הערת מעקב']);
  styleHeader(planWs.getRow(1), '1E293B', 'FFFFFF');
  planWs.getCell('B1').numFmt = '#,##0" ₪"';
  planWs.getCell('D1').numFmt = '#,##0" ₪"';
  planWs.getCell('F1').numFmt = '+#,##0" ₪";-#,##0" ₪";0" ₪"';

  planWs.addRow([
    'חודש',
    'הפקדה מתוכננת',
    'בלת"ם / חריגה בחודש',
    'צבירה נטו בחודש',
    'יתרה מצטברת',
    'יעד מצטבר מתוכנן',
    'סטטוס מול היעד'
  ]);
  styleHeader(planWs.getRow(2), '16A34A', 'FFFFFF');

  const sampleBuffer = [0, 0, 450, 0, 0, 250, 0, 0, 0, 300, 0, 0];
  for (let m = 1; m <= 12; m++) {
    const r = 2 + m;
    const prevCum = m === 1 ? '=$B$1' : `=E${r - 1}`;
    const prevTarget = m === 1 ? '=$B$1' : `=F${r - 1}`;
    const netFormula = `=MAX(0,B${r}-C${r})`;
    const cumFormula = `=${prevCum}+D${r}`;
    const targetFormula = `=${prevTarget}+MAX(0,$D$1+$F$1)`;
    const statusFormula = `=IF(E${r}>=F${r},"במסלול / מעל יעד","פער של "&TEXT(F${r}-E${r},"#,##0")&" ₪")`;

    planWs.addRow([
      `חודש ${m}`,
      { formula: '=$D$1' },
      sampleBuffer[m - 1],
      { formula: netFormula },
      { formula: cumFormula },
      { formula: targetFormula },
      { formula: statusFormula }
    ]);
  }

  formatMoneyCol(planWs, ['B', 'C', 'D', 'E', 'F']);

  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  await wb.xlsx.writeFile(targetPath);
  return targetPath;
}

if (require.main === module) {
  const defaultOut = path.join(__dirname, 'public', 'files', 'family-pro.xlsx');
  generateWorkbook(defaultOut, 'Pro')
    .then((p) => console.log('Generated:', p))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { generateWorkbook };
