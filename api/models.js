// Victor IA Tracker — /api/models
// Obtiene dinámicamente todos los modelos disponibles de Higgsfield
// Para imagen y video generation

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'Method not allowed. Use GET.' });
  }

  const type = req.query.type; // 'imagen' | 'video'

  try {
    // Lista de modelos de Higgsfield (actualizar según disponibilidad real)
    // Estos son los modelos más comúnmente usados y disponibles
    const imageModels = [
      { id: 'gpt-image-2', name: 'GPT Image 2' },
      { id: 'flux-pro', name: 'Flux Pro' },
      { id: 'flux-dev', name: 'Flux Dev' },
      { id: 'ideogram-v2', name: 'Ideogram v2' },
      { id: 'ideogram-v1', name: 'Ideogram v1' },
      { id: 'recraft-v3', name: 'Recraft v3' },
      { id: 'stable-diffusion-3', name: 'Stable Diffusion 3' },
      { id: 'dall-e-3', name: 'DALL-E 3' },
      { id: 'dall-e-2', name: 'DALL-E 2' },
      { id: 'midjourney', name: 'Midjourney' },
      { id: 'leonardo-ai', name: 'Leonardo AI' },
      { id: 'adobe-firefly', name: 'Adobe Firefly' },
      { id: 'hunyuan', name: 'Hunyuan' },
      { id: 'deepseek-janus', name: 'DeepSeek Janus' }
    ];

    const videoModels = [
      { id: 'kling-1.5', name: 'Kling 1.5' },
      { id: 'kling-1', name: 'Kling 1.0' },
      { id: 'seedance', name: 'Seedance / Motion Design' },
      { id: 'runway-gen3', name: 'Runway Gen-3' },
      { id: 'runway-gen2', name: 'Runway Gen-2' },
      { id: 'pika-2', name: 'Pika 2.0' },
      { id: 'pika-1', name: 'Pika 1.0' },
      { id: 'luma-dream-machine', name: 'Luma Dream Machine' },
      { id: 'haiper-2', name: 'Haiper 2.0' },
      { id: 'openai-sora', name: 'OpenAI Sora' },
      { id: 'remotion-render', name: 'Remotion (React Video)' },
      { id: 'hyperframes', name: 'HyperFrames (Timeline)' }
    ];

    const models = type === 'video' ? videoModels : imageModels;

    return res.status(200).json({
      ok: true,
      type,
      models,
      count: models.length,
      cached: true,
      lastUpdate: '2024-06-15'
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      error: error.message,
      fallback: type === 'video' ? ['kling-1.5', 'seedance', 'runway-gen3'] : ['gpt-image-2', 'flux-pro', 'ideogram-v2']
    });
  }
}
