// Victor IA Tracker — /api/library-sign
// POST (auth) → firma para subir DIRECTO a Cloudinary desde el navegador.
// El binario NUNCA pasa por Vercel (evita el límite de 4.5MB del body).
//
// Respuesta: { ok, cloudName, apiKey, timestamp, signature, folder, uploadUrl }
// El frontend hace POST multipart a uploadUrl con: file, api_key, timestamp, signature, folder.

import { cors, parseBody, supabaseEnv, requireAuth, cloudinaryEnv, cloudinarySign } from './_lib.js';

export default async function handler(req, res) {
  cors(res, 'POST,OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Usa POST.' });

  if (!supabaseEnv().ok) return res.status(500).json({ ok: false, error: 'Backend no configurado.' });

  const auth = await requireAuth(req);
  if (auth.error) return res.status(401).json({ ok: false, error: auth.error });

  const cld = cloudinaryEnv();
  if (!cld.ok) {
    return res.status(500).json({
      ok: false,
      error: 'Cloudinary no configurado (CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET).',
    });
  }

  const { resourceType = 'auto' } = parseBody(req);

  // Carpeta por usuario para mantener orden y poder limpiar después.
  const folder = `victor-ia-tracker/${auth.userId}`;
  const timestamp = Math.floor(Date.now() / 1000);

  // Solo se firman los params que viajan en el POST a Cloudinary (sin file/api_key).
  const signature = cloudinarySign({ folder, timestamp });

  // resource_type=auto detecta imagen/video/raw automáticamente.
  const rt = ['image', 'video', 'raw', 'auto'].includes(resourceType) ? resourceType : 'auto';

  return res.status(200).json({
    ok: true,
    cloudName: cld.cloudName,
    apiKey:    cld.apiKey,
    timestamp,
    signature,
    folder,
    uploadUrl: `https://api.cloudinary.com/v1_1/${cld.cloudName}/${rt}/upload`,
  });
}
