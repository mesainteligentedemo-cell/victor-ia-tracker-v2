// Victor IA Tracker — /api/create
// Recibe la configuración + transcripción de voz de cualquiera de los 7 popups
// y registra la solicitud. Responde con un id de job para el loading state.
//
// Vercel Serverless Function (Node runtime). Sin dependencias externas.
//
// INTEGRACIÓN BIBLIOTECA: Cuando la solicitud incluye `result_url` (inyectado por n8n
// u otro webhook de retorno), el activo se guarda automáticamente en library_assets.

// Mapeo acción → categoría de biblioteca
const ACTION_CATEGORY = {
  imagen:       'imagenes',
  video:        'videos',
  presentacion: 'presentaciones',
  web:          'documentos',
  voz:          'voice_overs',
  capacitacion: 'documentos',
  admin:        'documentos'
};

const ACTION_LABELS = {
  imagen:       'Imagen en cola de generación',
  video:        'Video en cola de generación',
  presentacion: 'Presentación en cola de generación',
  web:          'Sitio web en cola de generación',
  voz:          'Voz en cola de generación',
  capacitacion: 'Capacitación en cola de generación',
  admin:        'Reporte en cola de generación'
};

// Guarda un activo en la biblioteca via Supabase (no bloquea la respuesta principal)
async function saveToLibrary({ jobId, action, voice, config, result_url, result_thumbnail_url, user_id }) {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey || !result_url) return null;

  const name = config?.title
    || config?.topic
    || config?.prompt?.slice(0, 60)
    || voice?.slice(0, 60)
    || `${action} — ${new Date().toLocaleDateString('es-MX')}`;

  const asset = {
    id:            `asset_${jobId}`,
    user_id:       user_id || null,
    filename:      `${jobId}.${extForAction(action)}`,
    original_name: name.trim() || `${action} generado`,
    category:      ACTION_CATEGORY[action] || 'otros',
    mime_type:     mimeForAction(action),
    file_size:     0,
    storage_url:   result_url,
    thumbnail_url: result_thumbnail_url || '',
    created_at:    new Date().toISOString(),
    metadata:      { jobId, action, config: config || {}, prompt: voice || '' }
  };

  try {
    const r = await fetch(`${supabaseUrl}/rest/v1/library_assets`, {
      method: 'POST',
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify(asset)
    });
    if (!r.ok) console.error(`Library save error: Supabase ${r.status}`);
    return asset.id;
  } catch (e) {
    console.error('Library save exception:', e.message);
    return null;
  }
}

function extForAction(action) {
  const map = { imagen: 'webp', video: 'mp4', presentacion: 'html', web: 'html', voz: 'mp3', capacitacion: 'pdf', admin: 'pdf' };
  return map[action] || 'bin';
}

function mimeForAction(action) {
  const map = { imagen: 'image/webp', video: 'video/mp4', presentacion: 'text/html', web: 'text/html', voz: 'audio/mpeg', capacitacion: 'application/pdf', admin: 'application/pdf' };
  return map[action] || 'application/octet-stream';
}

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

  const { action, voice, config, files, result_url, result_thumbnail_url, user_id } = body;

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
        body: JSON.stringify({
          jobId, action, voice, config,
          fileCount: (files || []).length,
          ts: Date.now(),
          // n8n debe responder con result_url cuando el activo esté listo
          callback_url: `${process.env.VERCEL_URL ? 'https://'+process.env.VERCEL_URL : ''}/api/create`
        })
      });
    } catch (e) {
      // No bloqueamos la respuesta si el webhook falla
      console.error('n8n webhook error', e);
    }
  }

  // ── Auto-guardar en biblioteca si viene result_url ──────────────────────────
  // Esto ocurre cuando n8n llama de vuelta a /api/create con el activo terminado,
  // O cuando el popup incluye directamente una URL de resultado.
  let libraryAssetId = null;
  if (result_url) {
    libraryAssetId = await saveToLibrary({ jobId, action, voice, config, result_url, result_thumbnail_url, user_id });
  }

  return res.status(200).json({
    ok: true,
    jobId,
    action,
    status: result_url ? 'saved' : 'queued',
    message: result_url
      ? `${ACTION_LABELS[action] || 'Activo'} guardado en biblioteca`
      : (ACTION_LABELS[action] || 'Solicitud recibida'),
    library: libraryAssetId ? { saved: true, assetId: libraryAssetId } : { saved: false },
    received: {
      voiceChars: (voice || '').length,
      config: config || {},
      fileCount: (files || []).length
    }
  });
}
