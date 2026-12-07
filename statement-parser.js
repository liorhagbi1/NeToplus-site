function registerStatementParser(app) {
  app.post('/api/parse-statement', async (req, res) => {
    try {
      const { imageBase64, mimeType = 'image/jpeg', profileType = 'משפחה' } = req.body || {};
      if (!imageBase64) {
        return res.status(400).json({ ok: false, error: 'Missing imageBase64' });
      }

      const apiKey = process.env.GEMINI_API_KEY || '';
      if (!apiKey) {
        return res.json({
          ok: true,
          source: 'fallback-estimate',
          extracted: {
            fixedExpense: 5200,
            variableExpense: 3600,
            foodAndDelivery: 1620,
            lifestyleAndImpulse: 1260,
            subscriptionsAndFuel: 720,
            profileType,
            notes: 'הערכה ראשונית — מומלץ לאמת מול השורות בתמונה לפני אישור'
          }
        });
      }

      const prompt = [
        'נתח תמונה של פירוט אשראי ישראלי והחזר JSON בלבד (ללא markdown) עם השדות הבאים:',
        '{"fixedExpense": number, "variableExpense": number, "foodAndDelivery": number, "lifestyleAndImpulse": number, "subscriptionsAndFuel": number, "notes": string}',
        'אם סכום לא ברור בתמונה, הערך 0.'
      ].join('\n');

      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: prompt },
              { inline_data: { mime_type: mimeType, data: imageBase64 } }
            ]
          }]
        })
      });

      const data = await resp.json();
      const rawText = (data?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
      const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
      let parsed = {};
      try {
        parsed = JSON.parse(cleaned);
      } catch (e) {
        parsed = {};
      }

      return res.json({
        ok: true,
        source: 'gemini-vision',
        extracted: {
          fixedExpense: Number(parsed.fixedExpense || 0),
          variableExpense: Number(parsed.variableExpense || 0),
          foodAndDelivery: Number(parsed.foodAndDelivery || 0),
          lifestyleAndImpulse: Number(parsed.lifestyleAndImpulse || 0),
          subscriptionsAndFuel: Number(parsed.subscriptionsAndFuel || 0),
          profileType,
          notes: String(parsed.notes || 'חולץ מתמונת פירוט האשראי — בדוק ואשר')
        }
      });
    } catch (err) {
      return res.status(500).json({ ok: false, error: String(err.message || err) });
    }
  });
}

module.exports = { registerStatementParser };
