const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const SENT_ORDERS_FILE = path.join(__dirname, 'sent-orders.json');

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
const path = require('path');
const fs = require('fs');
const publicDir = fs.existsSync(path.join(__dirname, 'public')) ? path.join(__dirname, 'public') : __dirname;
app.use(express.static(publicDir));
app.use(express.static(__dirname));
app.get('/', (req, res) => {
  const indexFile = path.join(publicDir, 'index.html');
  if (fs.existsSync(indexFile)) return res.sendFile(indexFile);
  res.status(404).send('index.html not found in ' + publicDir);
});

// --- הגדרת חבילות המוצר (החלף לקישורים ולתכנים האמיתיים שלך) ---
const PACKAGES = {
  starter: {
    name: 'NeTo+ Starter — תזרים וטבלת חיסכון אישית',
    items: [
      { title: 'טבלת חיסכון אישית מותאמת לצרכים ומטרות', url: 'https://netoplus-site.onrender.com/portal.html' },
      { title: 'מדריך התחלה מהירה לאיתור דליפות חודשיות', url: 'https://netoplus-site.onrender.com/portal.html' }
    ]
  },
  pro: {
    name: 'NeTo+ Pro Studio — חבילה מלאה + סימולטור יעדים',
    items: [
      { title: 'גישה מלאה ל-NeTo+ Pro Studio וסימולטור היעדים', url: 'https://netoplus-site.onrender.com/portal.html' },
      { title: 'טבלת חיסכון אישית מתקדמת ומותאמת אישית', url: 'https://netoplus-site.onrender.com/portal.html' },
      { title: 'עזרה וליווי מול שירות הלקוחות', url: 'https://netoplus-site.onrender.com/#support' }
    ]
  }
};

// --- מניעת שליחה כפולה (Idempotency) באמצעות קובץ JSON ---
function loadSentOrders() {
  try {
    if (!fs.existsSync(SENT_ORDERS_FILE)) return {};
    return JSON.parse(fs.readFileSync(SENT_ORDERS_FILE, 'utf8'));
  } catch (_) {
    return {};
  }
}

function saveSentOrder(orderId, payload) {
  const data = loadSentOrders();
  data[String(orderId)] = {
    sentAt: new Date().toISOString(),
    ...payload
  };
  fs.writeFileSync(SENT_ORDERS_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function isOrderAlreadySent(orderId) {
  if (!orderId) return false;
  const data = loadSentOrders();
  return Boolean(data[String(orderId)]);
}

// --- בניית תוכן המייל ללקוח ---
function buildOrderEmail({ customerName, orderId, amount, pkg }) {
  const safeName = customerName || 'לקוח יקר';
  const itemsListHtml = pkg.items
    .map((item) => `<li><strong>${item.title}:</strong> <a href="${item.url}">${item.url}</a></li>`)
    .join('');

  const itemsListText = pkg.items
    .map((item) => `- ${item.title}: ${item.url}`)
    .join('\n');

  const subject = `אישור הזמנה והחבילה שלך מוכנה | NeTo+ (${orderId})`;

  const text = [
    `היי ${safeName},`,
    '',
    `תודה רבה על הרכישה! התשלום אושר וההזמנה שלך מוכנה לשימוש.`,
    '',
    `--- פרטי אישור הזמנה ---`,
    `מספר הזמנה: ${orderId}`,
    `חבילה שנרכשה: ${pkg.name}`,
    `סכום ששולם: ${amount} ₪`,
    '',
    `--- מה מחכה לך בחבילה ---`,
    itemsListText,
    '',
    `זקוק לעזרה או התאמה של טבלת החיסכון? שירות הלקוחות שלנו זמין עבורך.`,
    `מייל תמיכה: ${process.env.SUPPORT_EMAIL || 'support@netoplus.example.com'}`
  ].join('\n');

  const html = `
    <div dir="rtl" style="font-family: system-ui, -apple-system, sans-serif; line-height: 1.7; color: #0f172a; max-width: 620px; margin: 0 auto;">
      <h2>היי ${safeName}, תודה על הרכישה!</h2>
      <p>התשלום התקבל בהצלחה והחבילה שלך ב-<strong>NeTo+</strong> מוכנה.</p>
      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px; margin: 16px 0;">
        <p style="margin: 0 0 6px;"><strong>מספר הזמנה:</strong> ${orderId}</p>
        <p style="margin: 0 0 6px;"><strong>חבילה שנרכשה:</strong> ${pkg.name}</p>
        <p style="margin: 0;"><strong>סכום ששולם:</strong> ${amount} ₪</p>
      </div>
      <h3>החבילה שלך:</h3>
      <ul>${itemsListHtml}</ul>
      <p style="margin-top: 20px; color: #334155;">
        לשאלות, הכוונה או עזרה עם טבלת החיסכון — פנה אלינו במייל:
        <a href="mailto:${process.env.SUPPORT_EMAIL || 'support@netoplus.example.com'}">${process.env.SUPPORT_EMAIL || 'support@netoplus.example.com'}</a>
      </p>
    </div>
  `;

  return { subject, text, html };
}

// --- שליחת מייל אמיתית (תומך ב-Resend או ב-Nodemailer SMTP) ---
async function sendPurchaseEmail({ to, customerName, orderId, amount, pkg }) {
  const emailContent = buildOrderEmail({ customerName, orderId, amount, pkg });
  const fromAddress = process.env.MAIL_FROM || 'NeTo+ <orders@yourdomain.com>';

  // אפשרות א': Resend API
  if (process.env.RESEND_API_KEY) {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [to],
        subject: emailContent.subject,
        html: emailContent.html,
        text: emailContent.text
      })
    });

    if (!resp.ok) {
      const errTxt = await resp.text();
      throw new Error(`Resend failed (${resp.status}): ${errTxt}`);
    }
    return { provider: 'resend' };
  }

  // אפשרות ב': Nodemailer SMTP (אם הותקן nodemailer והוגדרו משתני SMTP)
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    const nodemailer = require('nodemailer');
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });

    await transporter.sendMail({
      from: fromAddress,
      to,
      subject: emailContent.subject,
      text: emailContent.text,
      html: emailContent.html
    });
    return { provider: 'smtp' };
  }

  // מצב פיתוח/בדיקה כשאין עדיין מפתח ספק מייל
  console.log('[DRY-RUN EMAIL] To:', to);
  console.log('[DRY-RUN EMAIL] Subject:', emailContent.subject);
  console.log(emailContent.text);
  return { provider: 'dry-run' };
}

// --- אימות אופציונלי של סוד Webhook ---
function verifyWebhookSecret(req) {
  const configuredSecret = process.env.WEBHOOK_SECRET;
  if (!configuredSecret) return true;
  const incoming = req.get('x-webhook-secret') || req.query.secret || '';
  const a = Buffer.from(String(incoming));
  const b = Buffer.from(String(configuredSecret));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'netoplus-fulfillment' });
});

app.post('/api/webhooks/payment', async (req, res) => {
  try {
    if (!verifyWebhookSecret(req)) {
      return res.status(401).json({ error: 'Invalid webhook secret' });
    }

    const body = req.body || {};
    const data = body.data || body;

    const status = String(body.status || data.status || body.event || '').toLowerCase();
    const isPaid = ['paid', 'success', 'completed', 'payment.success', 'approved'].includes(status);
    if (!isPaid) {
      return res.status(200).json({ received: true, ignored: true, status });
    }

    const orderId = data.orderId || data.order_id || data.transactionId;
    const customerEmail = data.customerEmail || data.customer_email || data.email;
    const customerName = data.customerName || data.customer_name || data.name || '';
    const packageId = data.packageId || data.package_id || 'pro';
    const amount = data.amount ?? '';

    const pkg = PACKAGES[packageId] || PACKAGES.pro;

    if (!orderId || !customerEmail) {
      return res.status(400).json({ error: 'Missing orderId or customerEmail' });
    }

    if (isOrderAlreadySent(orderId)) {
      return res.status(200).json({ ok: true, duplicate: true, orderId });
    }

    const deliveryResult = await sendPurchaseEmail({
      to: customerEmail,
      customerName,
      orderId,
      amount,
      pkg
    });

    saveSentOrder(orderId, {
      to: customerEmail,
      packageId,
      amount,
      provider: deliveryResult.provider
    });

    return res.status(200).json({ ok: true, orderId, sent: true });
  } catch (err) {
    console.error('Webhook processing error:', err);
    return res.status(500).json({ error: 'Failed to process payment webhook' });
  }
});

app.listen(PORT, () => {
  console.log(`NeTo+ fulfillment server listening on port ${PORT}`);
});
