// Victor IA Tracker — /api/create
// Recibe la configuración + transcripción de voz de cualquiera de los 7 popups
// y registra la solicitud. Responde con un id de job para el loading state.
//
// Vercel Serverless Function (Node runtime). Sin dependencias externas.

export default async function handler(req, res) {
  // CORS (por si se llama desde otro subdominio del tracker)
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed. Use POST.' });
  }

  let body = req.body;
  // Vercel normalmente parsea JSON, pero por seguridad parseamos si llega string
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  body = body || {};

  const { action, voice, config, files } = body;

  if (!action) {
    return res.status(400).json({ ok: false, error: 'Falta el campo "action".' });
  }

  // ID de job determinístico-ish
  const jobId = `job_${action}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

  // Webhook opcional a n8n (si está configurada la env var)
  const webhook = process.env.N8N_CREATE_WEBHOOK;
  if (webhook) {
    try {
      await fetch(webhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId, action, voice, config, fileCount: (files || []).length, ts: Date.now() })
      });
    } catch (e) {
      // No bloqueamos la respuesta si el webhook falla
      console.error('n8n webhook error', e);
    }
  }

  const labels = {
    imagen: 'Imagen en cola de generación',
    video: 'Video en cola de generación',
    presentacion: 'Presentación en cola de generación',
    web: 'Sitio web en cola de generación',
    voz: 'Voz en cola de generación',
    capacitacion: 'Capacitación en cola de generación',
    admin: 'Reporte en cola de generación'
  };

  return res.status(200).json({
    ok: true,
    jobId,
    action,
    status: 'queued',
    message: labels[action] || 'Solicitud recibida',
    received: {
      voiceChars: (voice || '').length,
      config: config || {},
      fileCount: (files || []).length
    }
  });
}