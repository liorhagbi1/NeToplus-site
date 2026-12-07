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

const HEBREW_MONTHS = [
  'ינואר',
  'פברואר',
  'מרץ',
  'אפריל',
  'מאי',
  'יוני',
  'יולי',
  'אוגוסט',
  'ספטמבר',
  'אוקטובר',
  'נובמבר',
  'דצמבר'
];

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

function normalizeProfile(profile = {}, planTier = 'Family Pro') {
  const tierMap = {
    starter: { label: 'NeTo+ Starter', months: 3, monthlySave: 1000, baseExpense: 7000, opening: 2000 },
    'family-pro': { label: 'NeTo+ Family Pro', months: 4, monthlySave: 1800, baseExpense: 9000, opening: 5000 },
    'studio-plus': { label: 'NeTo+ Studio Plus', months: 6, monthlySave: 2500, baseExpense: 10000, opening: 8000 }
  };
  const key = String(profile.plan || planTier || 'family-pro').toLowerCase();
  const base = tierMap[key] || tierMap['family-pro'];

  const numOr = (val, fallback) => {
    const n = Number(val);
    return Number.isFinite(n) && n >= 0 ? n : fallback;
  };

  const baseExpense = numOr(profile.baseExpense, base.baseExpense);
  const protectionMonths = Math.max(1, Math.min(12, Math.round(numOr(profile.protectionMonths, base.months))));
  const currentBalance = numOr(profile.currentBalance, base.opening);
  const monthlySaving = numOr(profile.monthlySaving, base.monthlySave);
  const monthlyBuffer = numOr(profile.monthlyBuffer, Math.round(baseExpense * 0.08));
  const audienceType = String(profile.audienceType || '').trim();
  const focusGoal = String(profile.focusGoal || 'השלמת קופת חירום וצבירה יציבה').trim();
  const customerName = String(profile.customerName || 'הלקוח').trim();

  // התאמת אחוזי הקצאה ברירת מחדל לפי מטרה עיקרית
  let alloc = { liquid: 0.5, growth: 0.35, buffer: 0.15 };
  if (focusGoal.includes('צמיחה') || focusGoal.includes('השקעה')) {
    alloc = { liquid: 0.35, growth: 0.5, buffer: 0.15 };
  } else if (focusGoal.includes('בלת"ם') || focusGoal.includes('פער') || focusGoal.includes('חירום')) {
    alloc = { liquid: 0.6, growth: 0.2, buffer: 0.2 };
  }

  return {
    planLabel: profile.planLabel || base.label,
    customerName,
    focusGoal,
    baseExpense,
    protectionMonths,
    currentBalance,
    monthlySaving,
    monthlyBuffer,
    audienceType,
    alloc
  };
}

async function generateWorkbook(targetPath, planTier = 'Family Pro', rawProfile = {}) {
  const cfg = normalizeProfile(rawProfile, planTier);
  const wb = new ExcelJS.Workbook();
  wb.creator = 'NeTo+ Pro Studio';
  wb.created = new Date();

  // 1. התחל_כאן
  const startWs = wb.addWorksheet('התחל_כאן', {
    views: [{ rightToLeft: true }]
  });
  startWs.columns = [{ width: 10 }, { width: 28 }, { width: 70 }];

  addTopBanner(
    startWs,
    `${cfg.planLabel} — מפת עבודה אישית עבור ${cfg.customerName}`,
    `מטרה מרכזית: ${cfg.focusGoal} | כחול = קלט שלך | צהוב = בלת"ם או בדיקת הוצאה | ירוק = סיכום`,
    3
  );
  styleHeaderRow(startWs.addRow(['שלב', 'איפה עובדים', 'מה עושים בפועל כדי להתקדם בקלות']), COLORS.green, 28);

  const steps = [
    [
      '1',
      'קופת_חירום_והקצאה',
      'הנתונים שלך כבר הוזנו כהתחלה. בדוק את ההוצאות החודשיות הבסיסיות ואת חודשי ההגנה, ותראה כמה חודשי ביטחון יש לך ומה סכום העודף שאפשר לחלק.'
    ],
    [
      '2',
      'תכנון_12_חודשים',
      'עקוב אחרי הצבירה החודשית מינואר עד דצמבר. אם קרה בלת"ם או חריגה בחודש מסוים, הזן את הסכום בתא הצהוב באותה שורה — הטבלה תעדכן מיד את היתרה והפער.'
    ],
    [
      '3',
      'בדיקה לפני הוצאה',
      'לפני קנייה או הוצאה לא שגרתית, הזן את הסכום בתא הצהוב בלשונית קופת_חירום_והקצאה ובדוק אם נשארת כרית ביטחון מספקת.'
    ],
    [
      '4',
      'מבט_על',
      'סיכום מהיר שמראה את יעד קופת החירום, היתרה הצפויה לסוף השנה והאם הבסיס מוכן להפניית כסף לצמיחה.'
    ]
  ];

  steps.forEach((s, idx) => {
    const row = startWs.addRow(s);
    styleRow(row, {
      fillArgb: idx % 2 === 1 ? COLORS.zebra : COLORS.white,
      height: 42,
      centerCols: [1]
    });
    row.getCell(1).font = { name: 'Arial', bold: true, size: 12, color: { argb: COLORS.green } };
    row.getCell(2).font = { name: 'Arial', bold: true, size: 11, color: { argb: COLORS.navy } };
  });

  // 2. מבט_על
  const overWs = wb.addWorksheet('מבט_על', {
    views: [{ rightToLeft: true }]
  });
  overWs.columns = [{ width: 38 }, { width: 22 }, { width: 54 }];

  addTopBanner(
    overWs,
    'מבט_על - מצב קופת החירום והצבירה השנתית',
    `מותאם למסלול ${cfg.planLabel} ולמטרה: ${cfg.focusGoal}`,
    3
  );
  styleHeaderRow(overWs.addRow(['מדד', 'ערך', 'מה זה אומר עבורך']), COLORS.navy, 28);

  const overData = [
    ['יעד קופת חירום כולל', { formula: 'קופת_חירום_והקצאה!B8' }, 'הסכום המלא לכיסוי חודשי ההגנה שבחרת'],
    ['יתרה נוכחית בקופת החירום', { formula: 'קופת_חירום_והקצאה!B6' }, 'היתרה הקיימת שלך כעת'],
    ['חודשי הגנה מכוסים כרגע', { formula: 'קופת_חירום_והקצאה!B10' }, 'כמה חודשי מחיה בסיסיים מכוסים כבר היום'],
    ['סכום חסר להשלמת קופת החירום', { formula: 'קופת_חירום_והקצאה!B9' }, 'כמה נותר להשלים עד ליעד קופת החירום'],
    ['יתרה מצטברת בסוף 12 חודשים', { formula: 'תכנון_12_חודשים!E19' }, 'היתרה הצפויה אחרי קיזוז בלת"מים'],
    ['פער מצטבר בסוף 12 חודשים מול היעד', { formula: 'תכנון_12_חודשים!G19' }, '0 או חיובי = עמידה ביעד | שלילי = פער שנותר'],
    ['מוכנות להפניית עודפים (1=כן, 0=קודם קופה)', { formula: 'IF(קופת_חירום_והקצאה!B9=0,1,0)' }, 'כאשר הסכום החסר לקופה הוא 0, קל יותר להפנות עודף לצמיחה']
  ];

  overData.forEach((d, idx) => {
    const row = overWs.addRow(d);
    styleRow(row, {
      fillArgb: idx === 6 ? COLORS.greenSoft : (idx % 2 === 1 ? COLORS.zebra : COLORS.white),
      bold: idx === 4 || idx === 5 || idx === 6,
      height: 28,
      centerCols: [2]
    });
    if (idx === 2) {
      row.getCell(2).numFmt = '0.0';
    } else if (idx === 6) {
      row.getCell(2).numFmt = '0';
    } else {
      row.getCell(2).numFmt = '#,##0';
    }
  });

  // 3. קופת_חירום_והקצאה
  const efWs = wb.addWorksheet('קופת_חירום_והקצאה', {
    views: [{ rightToLeft: true }]
  });
  efWs.columns = [{ width: 38 }, { width: 20 }, { width: 24 }, { width: 52 }];

  addTopBanner(
    efWs,
    'קופת חירום והקצאת כסף שנחסך',
    'עדכן נתונים בכחול למעלה | בדוק הוצאה מתוכננת בצהוב | כוון אחוזי הקצאה לעודפים',
    4
  );
  styleHeaderRow(efWs.addRow(['פרמטר לקופת החירום', 'ערך', 'הערה', 'הסבר פרקטי']), COLORS.slate, 28);

  const efInputs = [
    ['הוצאות חודשיות בסיסיות', cfg.baseExpense, 'שכירות, מזון, חשבונות', 'הוצאות מחיה הכרחיות בחודש'],
    ['חודשי הגנה רצויים', cfg.protectionMonths, 'לפי בחירתך', 'כמה חודשי מחיה בסיסיים תרצה שיהיו מכוסים'],
    ['יתרה נוכחית בקופת החירום', cfg.currentBalance, 'כסף קיים בצד', 'היתרה שכבר קיימת היום'],
    ['הפקדה חודשית מתוכננת', cfg.monthlySaving, 'הפרשה חודשית', 'סכום הצבירה/הפרשה החודשי המתוכנן'],
    ['יעד קופת חירום כולל', { formula: 'B4*B5' }, 'יעד מלא', 'הסכום המלא הנדרש לחודשי ההגנה שבחרת'],
    ['סכום חסר לקופת החירום', { formula: 'IF(B8>B6,B8-B6,0)' }, 'נותר להשלמה', 'כמה חסר עד ליעד קופת החירום'],
    ['חודשי הגנה קיימים כעת', { formula: 'IF(B4>0,B6/B4,0)' }, 'כיסוי נוכחי', 'כמה חודשי מחיה מכוסים כבר היום'],
    ['חודשים משוערים להשלמת היעד', { formula: 'IF(B7>0,B9/B7,0)' }, 'זמן משוער', 'כמה חודשים בקצב ההפקדה הנוכחי עד להשלמת היעד']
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
    efWs.addRow(['אפיק שימוש בכסף שנחסך (מעבר לקופת החירום)', 'אחוז', 'סכום שנתי משוער', 'התאמה לפי צורך (ללא ייעוץ אישי)']),
    COLORS.green,
    28
  );

  const allocData = [
    [
      'נזילות: פיקדון בנקאי או קרן כספית',
      cfg.alloc.liquid,
      { formula: 'IF(תכנון_12_חודשים!E19>B8,(תכנון_12_חודשים!E19-B8)*B13,0)' },
      'מתאים לכסף שצריך להיות זמין ובטוח לטווח קצר או להשלמת ביטחון'
    ],
    [
      'צמיחה: השקעה ארוכת טווח (מדד / מניות)',
      cfg.alloc.growth,
      { formula: 'IF(תכנון_12_חודשים!E19>B8,(תכנון_12_חודשים!E19-B8)*B14,0)' },
      'מתאים לכסף לטווח ארוך ולמי שמוכן לתנודות שוק'
    ],
    [
      'מטרה קרובה או כרית בלת"מים',
      cfg.alloc.buffer,
      { formula: 'IF(תכנון_12_חודשים!E19>B8,(תכנון_12_חודשים!E19-B8)*B15,0)' },
      'שומר על מטרות קרובות בלי לפגוע ביעד המרכזי'
    ]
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
    'סה"כ הקצאת עודפים',
    { formula: 'SUM(B13:B15)' },
    { formula: 'SUM(C13:C15)' },
    'מומלץ שסך האחוזים יהיה 100%'
  ]);
  styleRow(sumRow, { fillArgb: COLORS.zebra, bold: true, height: 27, centerCols: [2, 3] });
  sumRow.getCell(2).numFmt = '0%';
  sumRow.getCell(3).numFmt = '#,##0';

  efWs.getRow(17).height = 10;
  styleHeaderRow(
    efWs.addRow(['בדיקה לפני הוצאה / בלת"ם', 'סכום לבדיקה', 'יתרה לאחר הוצאה', 'מה קורה לקופת החירום שלך']),
    COLORS.navy,
    28
  );

  const checkRow = efWs.addRow([
    'הזן סכום הוצאה או קנייה לבדיקה',
    1000,
    { formula: 'B6-B19' },
    { formula: 'IF(B6>=B19,"אפשר לבצע ללא פגיעה ביעד הבסיסי","זה ינגוס בקופה — שקול לפרוס או להמתין")' }
  ]);
  styleRow(checkRow, { fillArgb: COLORS.white, bold: true, height: 30, centerCols: [2, 3] });
  checkRow.getCell(2).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.amberSoft } };
  checkRow.getCell(2).numFmt = '#,##0';
  checkRow.getCell(3).numFmt = '#,##0';

  const afterCoverRow = efWs.addRow([
    'חודשי הגנה שיישארו אחרי ההוצאה',
    { formula: 'IF(B4>0,C19/B4,0)' },
    { formula: 'IF(B8>C19,B8-C19,0)' },
    'עמודה B: חודשי כיסוי נותרים | עמודה C: פער שייווצר מול יעד קופת החירום'
  ]);
  styleRow(afterCoverRow, { fillArgb: COLORS.zebra, bold: false, height: 28, centerCols: [2, 3] });
  afterCoverRow.getCell(2).numFmt = '0.0';
  afterCoverRow.getCell(3).numFmt = '#,##0';

  // 4. תכנון_12_חודשים
  const planWs = wb.addWorksheet('תכנון_12_חודשים', {
    views: [{ rightToLeft: true }]
  });
  planWs.columns = [
    { width: 14 },
    { width: 18 },
    { width: 18 },
    { width: 16 },
    { width: 19 },
    { width: 18 },
    { width: 18 }
  ];

  addTopBanner(
    planWs,
    'תכנון וצבירה ל-12 חודשים',
    'מלא יתרת פתיחה ויעד חודשי בתאים הכחולים | הזן בלת"ם או חריגה בעמודה הצהובה רק כשיש הוצאה חריגה',
    7
  );

  styleHeaderRow(
    planWs.addRow([
      'הגדרות',
      'יתרת פתיחה',
      'יעד הפקדה חודשי',
      'התאמת קצב',
      'סיכום שנתי צבירה',
      'סיכום שנתי בלת"ם',
      'מצב כללי'
    ]),
    COLORS.slate,
    27
  );

  const pRow = planWs.addRow([
    'הזן כאן',
    cfg.currentBalance,
    cfg.monthlySaving,
    0,
    { formula: 'SUM(D8:D19)' },
    { formula: 'SUM(C8:C19)' },
    '12 חודשים'
  ]);
  styleRow(pRow, { fillArgb: COLORS.white, bold: true, height: 27, centerCols: [1, 2, 3, 4, 5, 6, 7] });
  pRow.getCell(2).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.blueSoft } };
  pRow.getCell(3).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.blueSoft } };
  pRow.getCell(4).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.blueSoft } };
  pRow.getCell(5).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.greenSoft } };
  pRow.getCell(6).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.amberSoft } };
  ['B', 'C', 'D', 'E', 'F'].forEach((col) => {
    pRow.getCell(col).numFmt = '#,##0';
  });

  planWs.getRow(6).height = 10;

  styleHeaderRow(
    planWs.addRow([
      'חודש',
      'הפקדה מתוכננת',
      'בלת"ם / חריגה',
      'צבירה נטו',
      'יתרה מצטברת',
      'יעד מצטבר',
      'הפרש מול יעד'
    ]),
    COLORS.green,
    28
  );

  for (let m = 0; m < 12; m++) {
    const r = 8 + m;
    const prevCum = m === 0 ? 'B5' : `E${r - 1}`;
    const prevTarget = m === 0 ? 'B5' : `F${r - 1}`;

    const row = planWs.addRow([
      HEBREW_MONTHS[m],
      { formula: 'C5' },
      0,
      { formula: `IF(B${r}>C${r},B${r}-C${r},0)` },
      { formula: `${prevCum}+D${r}` },
      { formula: `${prevTarget}+C5+D5` },
      { formula: `E${r}-F${r}` }
    ]);

    styleRow(row, {
      fillArgb: m % 2 === 1 ? COLORS.zebra : COLORS.white,
      height: 24,
      centerCols: [1, 2, 3, 4, 5, 6, 7]
    });
    row.getCell(3).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.amberSoft } };
    ['B', 'C', 'D', 'E', 'F', 'G'].forEach((col) => {
      row.getCell(col).numFmt = '#,##0';
    });
  }

  const totalRow = planWs.addRow([
    'סה"כ שנה',
    { formula: 'SUM(B8:B19)' },
    { formula: 'SUM(C8:C19)' },
    { formula: 'SUM(D8:D19)' },
    { formula: 'E19' },
    { formula: 'F19' },
    { formula: 'G19' }
  ]);
  styleRow(totalRow, {
    fillArgb: COLORS.greenSoft,
    bold: true,
    height: 27,
    centerCols: [1, 2, 3, 4, 5, 6, 7]
  });
  ['B', 'C', 'D', 'E', 'F', 'G'].forEach((col) => {
    totalRow.getCell(col).numFmt = '#,##0';
  });

  // 6. שגרה_ותרחישים — תרחישי האצה, צ'קליסט חודשי וערך ללקוח
  const routineWs = wb.addWorksheet('שגרה_ותרחישים', {
    views: [{ rightToLeft: true }]
  });
  routineWs.columns = [{ width: 34 }, { width: 22 }, { width: 22 }, { width: 52 }];

  addTopBanner(
    routineWs,
    'שגרה חודשית וסימולטור תרחישים',
    'איך להפוך את התוכנית להרגל קבוע שמחזיר הרבה יותר ממה שהשקעת בקנייה',
    4
  );

  styleHeaderRow(
    routineWs.addRow(['תרחיש / מהלך', 'תוספת חודשית (₪)', 'אפקט שנתי משוער', 'מה זה משנה עבורך בפועל']),
    COLORS.green,
    28
  );

  const scenarios = [
    [
      'האצת צבירה קבועה (הפקדה + תוספת)',
      500,
      { formula: 'B5*12' },
      'מקרב משמעותית את השלמת קופת החירום ומגדיל את הכרית השנתית'
    ],
    [
      'שילוב חיסכון מזליגות + תוספת הכנסה',
      1200,
      { formula: 'B6*12' },
      'משלב שליטה בהוצאות עם יותר כסף נכנס — הדרך המהירה ביותר לבנות מרווח נשימה'
    ],
    [
      'התמודדות מבוקרת עם בלת"ם שנתי',
      { formula: '-ROUND(תכנון_12_חודשים!F5/12,0)' },
      { formula: '-תכנון_12_חודשים!F5' },
      'מראה בדיוק איך בלת"ם שנתי משפיע על השנה כדי שתוכל לתכנן מראש ולא להילחץ'
    ]
  ];

  scenarios.forEach((sc, idx) => {
    const row = routineWs.addRow(sc);
    styleRow(row, {
      fillArgb: idx % 2 === 1 ? COLORS.zebra : COLORS.white,
      height: 29,
      centerCols: [2, 3]
    });
    if (idx < 2) {
      row.getCell(2).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.amberSoft } };
    }
    row.getCell(2).numFmt = '#,##0';
    row.getCell(3).numFmt = '#,##0';
  });

  routineWs.getRow(8).height = 10;

  styleHeaderRow(
    routineWs.addRow(['מתי עושים מה', 'זמן מומלץ', 'סטטוס', 'פעולה פרקטית שמייצרת תוצאות']),
    COLORS.navy,
    28
  );

  const checklist = [
    ['תחילת חודש', '5 דקות', 'קבוע', 'לוודא שההפקדה החודשית לקופה/חיסכון יצאה ולבדוק שאין מנוי מיותר'],
    ['אמצע חודש', '3 דקות', 'מעקב', 'לבדוק אם יש חריגה במשלוחים/קניות ולעדכן בלת"ם אם הופיעה הוצאה לא צפויה'],
    ['לפני קנייה משמעותית', '2 דקות', 'בדיקה', 'לבדוק בלשונית קופת_חירום_והקצאה אם ההוצאה פוגעת בחודשי ההגנה'],
    ['סוף חודש', '5 דקות', 'סגירה', 'לעדכן את הנתונים בחודש הרלוונטי ולבחון איפה אפשר להגדיל הכנסה בחודש הבא']
  ];

  checklist.forEach((item, idx) => {
    const row = routineWs.addRow(item);
    styleRow(row, {
      fillArgb: idx % 2 === 1 ? COLORS.zebra : COLORS.white,
      height: 27,
      centerCols: [2, 3]
    });
  });

  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  await wb.xlsx.writeFile(targetPath);
  return targetPath;
}

if (require.main === module) {
  const defaultOut = path.join(__dirname, 'public', 'files', 'family-pro.xlsx');
  generateWorkbook(defaultOut, 'Family Pro')
    .then((p) => console.log('Generated tailored workbook:', p))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { generateWorkbook, normalizeProfile };
