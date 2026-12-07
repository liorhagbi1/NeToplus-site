const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const SENT_ORDERS_FILE = path.join(__dirname, 'sent-orders.json');

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const candidateDirs = [
  __dirname,
  path.join(__dirname, 'public'),
  path.join(__dirname, 'dist'),
  path.join(__dirname, 'site')
];

const staticDir =
  candidateDirs.find((dir) => fs.existsSync(path.join(dir, 'index.html'))) || __dirname;

app.use(express.static(staticDir));
if (staticDir !== __dirname) {
  app.use(express.static(__dirname));
}

function loadSentOrders() {
  try {
    if (!fs.existsSync(SENT_ORDERS_FILE)) {
      return {};
    }
    const raw = fs.readFileSync(SENT_ORDERS_FILE, 'utf8');
    return JSON.parse(raw || '{}');
  } catch (err) {
    console.error('Failed reading sent-orders.json:', err.message);
    return {};
  }
}

function saveSentOrders(data) {
  try {
    fs.writeFileSync(SENT_ORDERS_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed writing sent-orders.json:', err.message);
  }
}

function buildOrderEmail({ orderId, customerEmail, customerName, packageName }) {
  const supportEmail = process.env.SUPPORT_EMAIL || 'support@netoplus.example';
  return {
    to: customerEmail,
    subject: `הזמנתך ב-NeTo+ Pro Studio אושרה (${orderId})`,
    html: `
      <div dir="rtl" style="font-family: Arial, sans-serif; line-height: 1.6;">
        <h2>שלום ${customerName || 'לקוח יקר'},</h2>
        <p>תודה על הרכישה של <strong>${packageName || 'NeTo+ Pro Studio'}</strong>.</p>
        <p>מספר הזמנה: <strong>${orderId}</strong></p>
        <p>לכל שאלה או תמיכה ניתן לפנות לכתובת: <a href="mailto:${supportEmail}">${supportEmail}</a>.</p>
      </div>
    `
  };
}

async function sendFulfillmentEmail(emailPayload) {
  const resendApiKey = process.env.RESEND_API_KEY;
  const mailFrom = process.env.MAIL_FROM || 'NeTo+ <onboarding@resend.dev>';

  if (!resendApiKey) {
    console.log('[DRY-RUN EMAIL] RESEND_API_KEY not set. Payload:', {
      from: mailFrom,
      to: emailPayload.to,
      subject: emailPayload.subject
    });
    return { delivered: false, mode: 'dry-run' };
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from: mailFrom,
      to: [emailPayload.to],
      subject: emailPayload.subject,
      html: emailPayload.html
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Resend API error (${response.status}): ${errorText}`);
  }

  return { delivered: true, mode: 'resend' };
}

app.get('/health', (req, res) => {
  res.json({
    ok: true,
    staticDir,
    hasIndex: fs.existsSync(path.join(staticDir, 'index.html'))
  });
});

app.get('/', (req, res) => {
  const indexPath = path.join(staticDir, 'index.html');
  if (fs.existsSync(indexPath)) {
    return res.sendFile(indexPath);
  }
  const htmlFiles = fs.readdirSync(__dirname).filter((f) => f.endsWith('.html'));
  res.status(200).send(
    `NeTo+ server is running. index.html was not found; available HTML files: ${
      htmlFiles.length ? htmlFiles.join(', ') : 'none'
    }`
  );
});


app.get('/api/fulfillment/download', (req, res) => {
  const orderId = String(req.query.orderId || '').trim();
  const email = String(req.query.email || '').trim().toLowerCase();

  if (!orderId || !email) {
    return res.status(400).json({ ok: false, error: 'Missing orderId or email' });
  }

  const sentOrders = loadSentOrders();
  const record = sentOrders[orderId];

  if (!record || String(record.email || '').toLowerCase() !== email) {
    return res.status(403).json({
      ok: false,
      error: 'Order not verified or payment not completed'
    });
  }

  const fileCandidates = [
    path.join(__dirname, 'public', 'files', 'family-pro.xlsx'),
    path.join(__dirname, 'files', 'family-pro.xlsx'),
    path.join(__dirname, 'family-pro.xlsx')
  ];
  const targetFile = fileCandidates.find((p) => fs.existsSync(p));

  if (!targetFile) {
    return res.status(404).json({ ok: false, error: 'Product file not found' });
  }

  return res.download(targetFile, 'family-pro.xlsx');
});


app.get('/api/fulfillment/order', (req, res) => {
  const orderId = String(req.query.orderId || '').trim();
  const email = String(req.query.email || '').trim().toLowerCase();

  if (!orderId || !email) {
    return res.status(400).json({ ok: false, error: 'יש להזין מספר הזמנה וכתובת אימייל' });
  }

  const sentOrders = loadSentOrders();
  const record = sentOrders[orderId];

  if (!record || String(record.email || '').toLowerCase() !== email) {
    return res.status(403).json({
      ok: false,
      verified: false,
      error: 'ההזמנה לא נמצאה או שטרם אושרה לתשלום'
    });
  }

  const downloadUrl = `/api/fulfillment/download?orderId=${encodeURIComponent(
    orderId
  )}&email=${encodeURIComponent(email)}`;

  return res.json({
    ok: true,
    verified: true,
    orderId,
    email: record.email,
    packageName: record.packageName || 'NeTo+ Pro Studio',
    sentAt: record.sentAt || null,
    downloadUrl
  });
});

app.get('/api/fulfillment/download', (req, res) => {
  const orderId = String(req.query.orderId || '').trim();
  const email = String(req.query.email || '').trim().toLowerCase();

  if (!orderId || !email) {
    return res.status(400).json({ ok: false, error: 'Missing orderId or email' });
  }

  const sentOrders = loadSentOrders();
  const record = sentOrders[orderId];

  if (!record || String(record.email || '').toLowerCase() !== email) {
    return res.status(403).json({
      ok: false,
      error: 'Order not verified or payment not completed'
    });
  }

  const fileCandidates = [
    path.join(__dirname, 'public', 'files', 'family-pro.xlsx'),
    path.join(__dirname, 'files', 'family-pro.xlsx'),
    path.join(__dirname, 'family-pro.xlsx')
  ];
  const targetFile = fileCandidates.find((p) => fs.existsSync(p));

  if (!targetFile) {
    return res.status(404).json({ ok: false, error: 'Product file not found' });
  }

  return res.download(targetFile, 'family-pro.xlsx');
});

app.post('/api/webhooks/payment', async (req, res) => {
  try {
    const webhookSecret = process.env.WEBHOOK_SECRET;
    if (webhookSecret) {
      const incomingSecret =
        req.headers['x-webhook-secret'] ||
        req.headers['authorization']?.replace(/^Bearer\s+/i, '') ||
        req.query.secret;
      if (incomingSecret !== webhookSecret) {
        return res.status(401).json({ ok: false, error: 'Unauthorized webhook' });
      }
    }

    const body = req.body || {};
    const orderId = String(
      body.orderId || body.order_id || body.transaction_id || body.id || ''
    ).trim();
    const customerEmail = String(
      body.email || body.customerEmail || body.customer_email || ''
    ).trim();
    const customerName = String(
      body.name || body.customerName || body.customer_name || ''
    ).trim();
    const packageName = String(
      body.packageName || body.package_name || body.product || 'NeTo+ Pro Studio'
    ).trim();

    if (!orderId || !customerEmail) {
      return res.status(400).json({
        ok: false,
        error: 'Missing required fields: orderId and email'
      });
    }

    const sentOrders = loadSentOrders();
    if (sentOrders[orderId]) {
      return res.json({
        ok: true,
        duplicate: true,
        orderId,
        message: 'Order already fulfilled'
      });
    }

    const emailPayload = buildOrderEmail({
      orderId,
      customerEmail,
      customerName,
      packageName
    });
    const mailResult = await sendFulfillmentEmail(emailPayload);

    const incomingProfile = (req.body && req.body.profile) || {
        plan: (req.body && (req.body.plan || req.body.tier || req.body.packageName)) || 'family-pro',
        customerName: (req.body && (req.body.customerName || req.body.name)) || '',
        focusGoal: (req.body && req.body.focusGoal) || '',
        baseExpense: req.body && req.body.baseExpense,
        protectionMonths: req.body && req.body.protectionMonths,
        currentBalance: req.body && req.body.currentBalance,
        monthlySaving: req.body && req.body.monthlySaving
      };
      sentOrders[orderId] = {
        profile: incomingProfile,
      email: customerEmail,
      packageName,
      mailMode: mailResult.mode,
      sentAt: new Date().toISOString()
    };
    saveSentOrders(sentOrders);

    return res.json({
      ok: true,
      orderId,
      mail: mailResult
    });
  } catch (err) {
    console.error('Webhook error:', err);
    return res.status(500).json({ ok: false, error: err.message });
  }
});


// אחסון פרופיל לקוח לזיכרון בין מכשירים והורדות חוזרות
const customerProfiles = new Map();
let latestDefaultProfile = null;

function normalizeLookupKey(raw) {
  return String(raw || '').trim().toLowerCase();
}

app.get('/api/profile', (req, res) => {
  const emailKey = normalizeLookupKey(req.query.email);
  const orderKey = normalizeLookupKey(req.query.orderId);
  const hit =
    (orderKey && customerProfiles.get('order:' + orderKey)) ||
    (emailKey && customerProfiles.get('email:' + emailKey)) ||
    null;

  const resolved = hit || latestDefaultProfile;
  if (!resolved) {
    return res.status(404).json({ ok: false, found: false, error: 'Profile not found' });
  }
  return res.json({ ok: true, found: true, profile: resolved });
});

app.post('/api/profile', (req, res) => {
  const body = req.body || {};
  const emailKey = normalizeLookupKey(body.email);
  const orderKey = normalizeLookupKey(body.orderId);
  // מאפשר שמירת פרופיל גם כפרופיל אחרון כשמשתמש מתאים חבילה לפני הזמנה

  const profileData = {
    email: body.email || '',
    orderId: body.orderId || '',
    plan: body.plan || 'family-pro',
    customerName: body.customerName || '',
    focusGoal: body.focusGoal || 'השלמת קופת חירום וצבירה יציבה',
    baseExpense: Number(body.baseExpense ?? 8500),
    protectionMonths: Number(body.protectionMonths ?? 3),
    currentBalance: Number(body.currentBalance ?? 5000),
    monthlySaving: Number(body.monthlySaving ?? 1500),
    updatedAt: new Date().toISOString()
  };

  latestDefaultProfile = profileData;
  if (orderKey) customerProfiles.set('order:' + orderKey, profileData);
  if (emailKey) customerProfiles.set('email:' + emailKey, profileData);

  return res.json({ ok: true, profile: profileData });
});


const { registerStatementParser } = require('./statement-parser');
if (typeof app !== 'undefined') {
  registerStatementParser(app);
}

app.listen(PORT, () => {
  console.log(`NeTo+ fulfillment server listening on port ${PORT}`);
});
