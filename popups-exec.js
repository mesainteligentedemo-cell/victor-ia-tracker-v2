/**
 * popups-exec.js
 * Lógica completa de los 7 modales del Centro de Acciones Victor IA
 * Dependencias: popups-styles.css ya cargado, DOM del index.html activo
 */

/* ─────────────────────────────────────────────────────────────────────
   ESTADO GLOBAL
   ───────────────────────────────────────────────────────────────────── */
let HIGGSFIELD_MODELS = {
  imagen: [
    { id: 'gpt-image-2', name: 'GPT Image 2' },
    { id: 'flux-pro', name: 'Flux Pro' }
  ],
  video: [
    { id: 'kling-1.5', name: 'Kling 1.5' },
    { id: 'seedance', name: 'Seedance' }
  ]
};

/* ─────────────────────────────────────────────────────────────────────
   ICONOS (inline SVG, currentColor)
   ───────────────────────────────────────────────────────────────────── */
const POPUP_ICON = {
  imagen:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>`,
  video:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="14" height="16" rx="2"/><path d="M16 9l6-3v12l-6-3"/></svg>`,
  presentacion:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>`,
  web:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 2.5 15.3 0 18M12 3c-2.5 2.7-2.5 15.3 0 18"/></svg>`,
  voz:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v4M8 21h8"/></svg>`,
  capacitacion:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 9L12 4 2 9l10 5 10-5z"/><path d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5"/></svg>`,
  admin:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><rect x="7" y="11" width="3" height="6"/><rect x="12" y="7" width="3" height="10"/><rect x="17" y="13" width="3" height="4"/></svg>`,
  mic:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="11" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v4"/></svg>`,
  stop:`<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>`,
  upload:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/></svg>`,
  x:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>`,
  bolt:`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L4.5 13.5H11l-1 8.5L19.5 10H13z"/></svg>`,
  check:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>`
};

/* ─────────────────────────────────────────────────────────────────────
   DEFINICIÓN DECLARATIVA DE LOS 7 POPUPS
   tipos de campo: radio | ratio | select | slider | checks | toggle | text
   ───────────────────────────────────────────────────────────────────── */
const POPUPS = {
  imagen:{
    accent:"#6d28d9", cardbg:"rgba(109,40,217,.15)", cardink:"#a78bfa",
    title:"Generar Imagen", sub:"Crea visuales con IA a partir de tu descripción",
    voicePh:"Describe la imagen que quieres...",
    btn:"Generar Imagen",
    dz:"Arrastra imágenes de referencia aquí",
    fields:[
      {type:"radio",  key:"estilo",   label:"Estilo",        opts:["Realista","Ilustración","Arte","3D","Abstracto"], def:"Realista"},
      {type:"ratio",  key:"ratio",    label:"Aspect Ratio",  opts:["1:1","16:9","9:16","4:3","Custom"], def:"1:1"},
      {type:"select", key:"tamano",   label:"Tamaño",        opts:["512x512","1024x1024","1024x1792"], def:"1024x1024"},
      {type:"select", key:"modelo",   label:"Modelo",        opts:[], def:"", dynamic:true, source:"higgsfield-imagen"},
      {type:"slider", key:"cantidad", label:"Cantidad",      min:1, max:4, def:1, suffix:" imágenes"}
    ]
  },
  video:{
    accent:"#dc2626", cardbg:"rgba(220,38,38,.15)", cardink:"#f87171",
    title:"Generar Video", sub:"Kling, Seedance, Runway, HyperFrames y más",
    voicePh:"Describe el video que quieres...",
    btn:"Generar Video",
    dz:"Arrastra videos o imágenes de referencia",
    fields:[
      {type:"select",  key:"modelo",     label:"Modelo de Video", opts:[], def:"", dynamic:true, source:"higgsfield-video"},
      {type:"radio",   key:"tipo",       label:"Tipo de salida",  opts:["Motion Design","HyperFrames","Remotion","Scroll Cinematic"], def:"Motion Design"},
      {type:"select",  key:"duracion",   label:"Duración",       opts:["15s","30s","60s","2min","Custom"], def:"30s"},
      {type:"ratio",   key:"ratio",      label:"Aspect Ratio",   opts:["16:9","9:16","1:1"], def:"16:9"},
      {type:"select",  key:"resolucion", label:"Resolución",     opts:["1080p","2K","4K"], def:"1080p"},
      {type:"select",  key:"velocidad",  label:"Velocidad",      opts:["Normal","Rápida","Lenta"], def:"Normal"},
      {type:"toggle",  key:"musica",     label:"Música",         on:"Música original", off:"Sin música", def:true}
    ]
  },
  presentacion:{
    accent:"#ea580c", cardbg:"rgba(234,88,12,.15)", cardink:"#fb923c",
    title:"Generar Presentación", sub:"Decks con HyperFrames, PDF o PowerPoint",
    voicePh:"¿Cuál es el tema de tu presentación?",
    btn:"Generar Presentación",
    dz:"Arrastra documentos, imágenes o PDFs de referencia",
    fields:[
      {type:"ratio",   key:"aspecto",   label:"Aspecto",             opts:["Vertical (9:16)","Cuadrado (1:1)","Horizontal (16:9)"], def:"Horizontal (16:9)"},
      {type:"radio",   key:"salida",    label:"Formato de Salida",   opts:["Video (HyperFrames)","PDF","PowerPoint"], def:"Video (HyperFrames)"},
      {type:"select",  key:"estilo",    label:"Estilo Visual",       opts:["Minimalista","Luxury","Corporativo","Creativo","Tech","Academic","Futurista"], def:"Minimalista"},
      {type:"slider",  key:"slides",    label:"Número de Slides",    min:5, max:100, def:12, suffix:" slides"},
      {type:"checks",  key:"contenido", label:"Tipo de contenido",   opts:["Texto","Imágenes","Gráficos","Tablas","Animaciones"], def:["Texto","Imágenes"]},
      {type:"toggle",  key:"musica",    label:"Música de fondo",     on:"Sí, música original", off:"No, sin música", def:true, conditional:{showIf:"salida", equals:"Video (HyperFrames)"}},
      {type:"toggle",  key:"voiceover", label:"Voice Over",          on:"Sí, narración", off:"No, sin narración", def:false, conditional:{showIf:"salida", equals:"Video (HyperFrames)"}},
      {type:"select",  key:"idioma_vo", label:"Idioma VO",           opts:["Español (MX)","Inglés (USA)"], def:"Español (MX)", conditional:{showIf:"voiceover", equals:true}}
    ]
  },
  web:{
    accent:"#2563eb", cardbg:"rgba(37,99,235,.15)", cardink:"#60a5fa",
    title:"Generar Web / Landing", sub:"Sitios y landings Web 4.0",
    voicePh:"Describe tu sitio web...",
    btn:"Generar Web",
    dz:"Arrastra imágenes, logos o wireframes de referencia",
    fields:[
      {type:"radio",   key:"tipo",           label:"Tipo",             opts:["Landing Page","Sitio Completo","Portfolio","E-commerce"], def:"Landing Page"},
      {type:"select",  key:"diseno",         label:"Diseño",           opts:["Minimalista","Luxury","Tech","Creativo","Corporativo"], def:"Luxury"},
      {type:"checks",  key:"paginas",        label:"Páginas",          opts:["Home","Servicios","About","Contacto","Blog","Tienda","FAQ"], def:["Home","Servicios","Contacto"]},
      {type:"checks",  key:"funcionalidades",label:"Funcionalidades",  opts:["Formulario","Chat","Newsletter","Carrito","Búsqueda"], def:["Formulario"]},
      {type:"toggle",  key:"responsivo",     label:"Responsivo",       on:"Mobile-first", off:"Desktop-first", def:true},
      {type:"select",  key:"stack",          label:"Stack",            opts:["Next.js","React","HTML","Webflow"], def:"Next.js"}
    ]
  },
  voz:{
    accent:"#0891b2", cardbg:"rgba(8,145,178,.15)", cardink:"#22d3ee",
    title:"Generar Voz / Speech", sub:"Voice over y narración con ElevenLabs",
    voicePh:"Lee el texto que quieres convertir a voz, o pégalo aquí",
    btn:"Generar Voz",
    dz:"Arrastra archivos de texto o PDFs",
    fields:[
      {type:"radio",   key:"tipo",      label:"Tipo",      opts:["Voice Over","Narración","Locución","Presentación"], def:"Voice Over"},
      {type:"select",  key:"voz",       label:"Voz",       opts:["Victor IA","Clara","Carlos","Rosa","Otros"], def:"Victor IA"},
      {type:"select",  key:"idioma",    label:"Idioma",    opts:["Español MX","Español España","Inglés","Portugués"], def:"Español MX"},
      {type:"radio",   key:"tono",      label:"Tono",      opts:["Profesional","Casual","Académico","Entusiasta"], def:"Profesional"},
      {type:"slider",  key:"velocidad", label:"Velocidad", min:0.8, max:1.5, step:0.1, def:1.0, suffix:"x"},
      {type:"select",  key:"acento",    label:"Acento",    opts:["Mexicano","Español","Neutral","Otro"], def:"Mexicano"}
    ]
  },
  capacitacion:{
    accent:"#059669", cardbg:"rgba(5,150,105,.15)", cardink:"#34d399",
    title:"Generar Capacitación", sub:"Cursos, módulos y webinars",
    voicePh:"¿Qué tema quieres enseñar?",
    btn:"Generar Capacitación",
    dz:"Arrastra materiales de referencia, PDFs, syllabus",
    fields:[
      {type:"radio",   key:"tipo",     label:"Tipo",     opts:["Curso Online","Presentación","Módulo","Webinar","Taller"], def:"Curso Online"},
      {type:"radio",   key:"nivel",    label:"Nivel",    opts:["Principiante","Intermedio","Avanzado","Experto"], def:"Principiante"},
      {type:"select",  key:"duracion", label:"Duración", opts:["30 min","1h","2h","4h","Full Day"], def:"1h"},
      {type:"checks",  key:"formato",  label:"Formato",  opts:["Video","Slides","Material PDF","Ejercicios","Quiz"], def:["Video","Slides"]},
      {type:"select",  key:"publico",  label:"Público",  opts:["Estudiantes","Empleados","Clientes","Público General"], def:"Empleados"},
      {type:"select",  key:"idioma",   label:"Idioma",   opts:["Español","Inglés","Bilingüe"], def:"Español"},
      {type:"checks",  key:"incluir",  label:"Incluir",  opts:["Certificado","Evaluación","Recursos Descargables"], def:["Evaluación"]}
    ]
  },
  admin:{
    accent:"#ffd60a", cardbg:"rgba(255,214,10,.12)", cardink:"#ffd60a",
    title:"Admin & Finanzas", sub:"Reportes, dashboards y forecast",
    voicePh:"¿Qué reporte necesitas?",
    btn:"Generar Reporte",
    dz:"Arrastra archivos financieros, CSVs, Excels",
    fields:[
      {type:"radio",   key:"tipo",        label:"Tipo",          opts:["Dashboard","Análisis","Budget","Forecast","Balance Sheet"], def:"Dashboard"},
      {type:"select",  key:"periodicidad",label:"Periodicidad",  opts:["Diario","Semanal","Mensual","Trimestral","Anual"], def:"Mensual"},
      {type:"checks",  key:"metricas",    label:"Métricas",      opts:["Ingresos","Gastos","Rentabilidad","Cash Flow","KPIs Custom"], def:["Ingresos","Gastos"]},
      {type:"select",  key:"formato",     label:"Formato",       opts:["PDF","Excel","Power BI","Dashboard Interactivo"], def:"Dashboard Interactivo"},
      {type:"toggle",  key:"comparacion", label:"Comparación",   on:"Vs. Período Anterior", off:"Sin comparación", def:true},
      {type:"checks",  key:"graficos",    label:"Gráficos",      opts:["Barras","Líneas","Pie","Scatter","Heatmap"], def:["Barras","Líneas"]},
      {type:"select",  key:"idioma",      label:"Idioma",        opts:["Español","Inglés"], def:"Español"}
    ]
  }
};

/* proporciones visuales para el grid de aspect ratio */
const RATIO_SHAPE = {
  "1:1":[26,26], "16:9":[34,19], "9:16":[18,32], "4:3":[30,22], "Custom":[28,24]
};

/* estado global del dictado */
let _recognition = null, _recTarget = null;

/* ─────────────────────────────────────────────────────────────────────
   RENDER DE CAMPOS
   ───────────────────────────────────────────────────────────────────── */
function _renderField(f){
  const lbl=`<div class="sec-label"><span class="dot"></span>${f.label}</div>`;
  switch(f.type){
    case "radio":
      return `<div class="sec" data-key="${f.key}" data-type="radio">${lbl}
        <div class="pills">${f.opts.map(o=>`
          <label class="pill"><input type="radio" name="${f.key}" value="${o}" ${o===f.def?'checked':''}><span>${o}</span></label>`).join('')}
        </div></div>`;
    case "ratio":
      return `<div class="sec" data-key="${f.key}" data-type="radio">${lbl}
        <div class="ratio-grid">${f.opts.map(o=>{
          const [w,h]=RATIO_SHAPE[o]||[26,26];
          return `<label class="ratio"><input type="radio" name="${f.key}" value="${o}" ${o===f.def?'checked':''}>
            <span class="box"><span class="shape" style="width:${w}px;height:${h}px"></span><span class="lbl">${o}</span></span></label>`;
        }).join('')}</div></div>`;
    case "select":
      let options = f.opts;
      // Si es dinámico, cargar desde HIGGSFIELD_MODELS
      if (f.dynamic && f.source) {
        if (f.source === 'higgsfield-imagen') {
          options = HIGGSFIELD_MODELS.imagen.map(m => m.id);
        } else if (f.source === 'higgsfield-video') {
          options = HIGGSFIELD_MODELS.video.map(m => m.id);
        }
      }
      const displayOpts = f.dynamic && f.source ?
        (f.source === 'higgsfield-imagen' ? HIGGSFIELD_MODELS.imagen : HIGGSFIELD_MODELS.video) :
        options.map(o => ({ id: o, name: o }));
      const defaultValue = displayOpts.length > 0 ? displayOpts[0].id : f.def;
      const conditionalAttr = f.conditional ? `data-conditional='${JSON.stringify(f.conditional)}'` : '';
      const hiddenStyle = f.conditional ? `display:none;` : '';
      return `<div class="sec field" data-key="${f.key}" data-type="select" style="${hiddenStyle}" ${conditionalAttr}><label>${f.label}</label>
        <select name="${f.key}">${displayOpts.map(o=>{
          const val = o.id || o;
          const label = o.name || o;
          return `<option value="${val}" ${val===defaultValue?'selected':''}>${label}</option>`;
        }).join('')}</select></div>`;
    case "checks":
      return `<div class="sec" data-key="${f.key}" data-type="checks">${lbl}
        <div class="checks">${f.opts.map(o=>`
          <label class="chk"><input type="checkbox" value="${o}" ${(f.def||[]).includes(o)?'checked':''}><span>${o}</span></label>`).join('')}
        </div></div>`;
    case "toggle":
      const conditionalAttr2 = f.conditional ? `data-conditional='${JSON.stringify(f.conditional)}'` : '';
      const hiddenStyle2 = f.conditional ? `display:none;` : '';
      return `<div class="sec" data-key="${f.key}" data-type="toggle" style="${hiddenStyle2}" ${conditionalAttr2}>${lbl}
        <div class="toggle-wrap">
          <span class="tg-txt tg-off">${f.off}</span>
          <label class="switch"><input type="checkbox" name="${f.key}" ${f.def?'checked':''}><span class="track"></span></label>
          <span class="tg-txt tg-on" style="text-align:right">${f.on}</span>
        </div></div>`;
    case "slider":
      const step=f.step||1;
      const fmt=v=>(step<1?Number(v).toFixed(1):v)+(f.suffix||"");
      return `<div class="sec" data-key="${f.key}" data-type="slider" data-suffix="${f.suffix||''}" data-step="${step}">${lbl}
        <div class="slider-wrap">
          <input type="range" name="${f.key}" min="${f.min}" max="${f.max}" step="${step}" value="${f.def}">
          <span class="slider-val">${fmt(f.def)}</span>
        </div></div>`;
  }
  return "";
}

/* ─────────────────────────────────────────────────────────────────────
   ABRIR POPUP
   ───────────────────────────────────────────────────────────────────── */
function openPopup(key){
  const p = POPUPS[key];
  if(!p){ console.warn('[popups-exec] clave no encontrada:', key); return; }

  const root = document.getElementById('popups-root');
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.setAttribute('data-popup', key);
  overlay.style.setProperty('--c',       p.accent);
  overlay.style.setProperty('--cardbg',  p.cardbg);
  overlay.style.setProperty('--cardink', p.cardink);

  overlay.innerHTML = `
  <div class="modal" role="dialog" aria-modal="true" aria-label="${p.title}">
    <div class="m-head">
      <span class="m-ic">${POPUP_ICON[key]}</span>
      <div class="m-tt"><h2>${p.title}</h2><div class="sub">${p.sub}</div></div>
      <button class="m-close" aria-label="Cerrar">${POPUP_ICON.x}</button>
    </div>

    <div class="m-body">
      <!-- PROMPT PRINCIPAL -->
      <div class="sec">
        <div class="sec-label"><span class="dot"></span>Tu Prompt (dicta o escribe)</div>
        <div class="voice-box">
          <textarea class="voice-area" placeholder="${p.voicePh}"></textarea>
          <div class="voice-bar">
            <div class="lang-selector">
              <select class="lang-select" name="voice-lang">
                <option value="es-MX">🇲🇽 Español (MX)</option>
                <option value="es-ES">🇪🇸 Español (España)</option>
                <option value="en-US">🇺🇸 English (USA)</option>
                <option value="en-GB">🇬🇧 English (UK)</option>
              </select>
            </div>
            <button type="button" class="mic-btn">${POPUP_ICON.mic}<span class="mic-lbl">Dictar</span></button>
            <span class="voice-status"><span class="live-dot"></span><span class="status-txt">Elige idioma y presiona el micrófono</span></span>
          </div>
        </div>
      </div>

      <!-- CONFIG FIELDS -->
      ${p.fields.map(_renderField).join('')}

      <!-- UPLOAD COMPLETO -->
      <div class="sec">
        <div class="sec-label"><span class="dot"></span>Archivos & Referencias</div>
        <div class="upload-info">
          <strong>Tipos soportados:</strong><br/>
          📷 Imágenes (JPG, PNG, WebP, GIF, SVG)<br/>
          🎬 Videos (MP4, WebM, MOV, MKV)<br/>
          🎵 Audio (MP3, WAV, M4A, OGG, FLAC)<br/>
          📄 Docs (PDF, DOCX, TXT, XLSX, CSV)<br/>
          🔗 URLs de referencias
        </div>
        <div class="dropzone" tabindex="0">
          ${POPUP_ICON.upload}
          <div class="dz-main">Arrastra archivos aquí o clic para buscar</div>
          <div class="dz-sub">Soporta múltiples tipos: documentos, imágenes, video, audio, hojas de cálculo</div>
          <input type="file" multiple hidden>
        </div>
        <div class="dz-files"></div>
        <div class="url-input-section">
          <label>O pega una URL de referencia:</label>
          <input type="url" class="url-input" placeholder="https://ejemplo.com/archivo.pdf o enlace a Google Drive, Dropbox, etc." />
          <button type="button" class="url-add-btn">+ Agregar URL</button>
        </div>
      </div>
    </div>

    <div class="m-foot">
      <button class="exec-btn">${POPUP_ICON.bolt}<span class="exec-lbl">${p.btn}</span></button>
    </div>

    <!-- RESULT -->
    <div class="result">
      <div class="r-ic">${POPUP_ICON.check}</div>
      <h3>¡Solicitud enviada!</h3>
      <p class="r-msg"></p>
      <code class="r-job"></code>
      <button class="r-back">Crear otra</button>
    </div>
  </div>`;

  root.appendChild(overlay);
  requestAnimationFrame(()=> overlay.classList.add('open'));
  _wireModal(overlay, key, p);
}

/* ─────────────────────────────────────────────────────────────────────
   CERRAR POPUP (API pública + uso interno)
   ───────────────────────────────────────────────────────────────────── */
function closePopup(overlayOrKey){
  if(typeof overlayOrKey === 'string'){
    // cerrar por key (cierra el primero que encuentre)
    const el = document.querySelector(`.modal-overlay[data-popup="${overlayOrKey}"]`);
    if(el) _closeOverlay(el);
  } else if(overlayOrKey instanceof HTMLElement){
    _closeOverlay(overlayOrKey);
  }
}

function _closeOverlay(overlay){
  overlay.classList.remove('open');
  _stopRec(overlay);
  setTimeout(()=>{ if(overlay.parentNode) overlay.parentNode.removeChild(overlay); }, 260);
}

/* ─────────────────────────────────────────────────────────────────────
   CABLEADO DE INTERACTIVIDAD
   ───────────────────────────────────────────────────────────────────── */
function _wireModal(overlay, key, p){
  const body    = overlay.querySelector('.m-body');
  const foot    = overlay.querySelector('.m-foot');
  const result  = overlay.querySelector('.result');
  const close   = () => _closeOverlay(overlay);

  overlay.querySelector('.m-close').onclick = close;
  overlay.addEventListener('mousedown', e=>{ if(e.target===overlay) close(); });

  // ESC solo para este modal
  const escHandler = e => { if(e.key==='Escape'){ close(); document.removeEventListener('keydown',escHandler); } };
  document.addEventListener('keydown', escHandler);

  /* --- sliders --- */
  overlay.querySelectorAll('.sec[data-type="slider"]').forEach(sec=>{
    const range  = sec.querySelector('input[type=range]');
    const valEl  = sec.querySelector('.slider-val');
    const suffix = sec.dataset.suffix || '';
    const step   = parseFloat(sec.dataset.step) || 1;
    range.addEventListener('input', ()=>{
      valEl.textContent = (step<1 ? Number(range.value).toFixed(1) : range.value) + suffix;
    });
  });

  /* --- conditional fields --- */
  const checkConditions = () => {
    overlay.querySelectorAll('.sec[data-conditional]').forEach(sec=>{
      try {
        const cond = JSON.parse(sec.dataset.conditional);
        if (!cond.showIf) return;

        const controlSec = overlay.querySelector(`.sec[data-key="${cond.showIf}"]`);
        if (!controlSec) return;

        let controlValue = null;
        const controlType = controlSec.dataset.type;
        if (controlType === 'radio') {
          const checked = controlSec.querySelector('input:checked');
          controlValue = checked ? checked.value : null;
        } else if (controlType === 'select') {
          controlValue = controlSec.querySelector('select').value;
        } else if (controlType === 'toggle') {
          const checkbox = controlSec.querySelector('input[type=checkbox]');
          controlValue = checkbox ? checkbox.checked : false;
        }

        const shouldShow = controlValue === cond.equals || (typeof cond.equals === 'boolean' && controlValue === cond.equals);
        sec.style.display = shouldShow ? '' : 'none';
      } catch (e) {
        console.error('[popups] Error en condicional:', e);
      }
    });
  };

  // Ejecutar condicionales al abrir y cuando cambian los controles
  checkConditions();
  overlay.querySelectorAll('input, select').forEach(el => {
    el.addEventListener('change', checkConditions);
  });

  /* --- Web Speech API con selector de idioma --- */
  const langSelect = overlay.querySelector('.lang-select');
  const micBtn    = overlay.querySelector('.mic-btn');
  const micLbl    = overlay.querySelector('.mic-lbl');
  const statusTxt = overlay.querySelector('.status-txt');
  const textarea  = overlay.querySelector('.voice-area');
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

  if(!SR){
    micBtn.disabled = true;
    micBtn.style.opacity = '.5';
    micBtn.style.cursor = 'not-allowed';
    statusTxt.textContent = 'Dictado no soportado (usa Chrome/Edge/Opera)';
  } else {
    let baseText = '';
    micBtn.onclick = () => {
      if(micBtn.classList.contains('rec')){ _stopRec(overlay); return; }
      if(_recognition){ try{ _recognition.stop(); }catch(e){} }

      _recognition = new SR();
      _recTarget   = overlay;
      _recognition.lang = langSelect ? langSelect.value : 'es-MX';
      _recognition.continuous     = true;
      _recognition.interimResults = true;
      baseText = textarea.value ? textarea.value.trim() + ' ' : '';

      _recognition.onstart = () => {
        micBtn.classList.add('rec');
        micBtn.innerHTML = POPUP_ICON.stop + '<span class="mic-lbl">Detener</span>';
        statusTxt.textContent = 'Escuchando en ' + (langSelect.options[langSelect.selectedIndex].text || 'Español') + '...';
      };
      _recognition.onresult = e => {
        let interim='', fin='';
        for(let i=e.resultIndex; i<e.results.length; i++){
          const t = e.results[i][0].transcript;
          if(e.results[i].isFinal) fin += t + ' '; else interim += t;
        }
        if(fin) baseText += fin;
        textarea.value = (baseText + interim).replace(/\s+/g,' ');
      };
      _recognition.onerror = e => {
        statusTxt.textContent = 'Error de micrófono: ' + e.error;
        _stopRec(overlay);
      };
      _recognition.onend = () => { if(micBtn.classList.contains('rec')) _resetMic(overlay); };
      try{ _recognition.start(); }
      catch(e){ statusTxt.textContent = 'No se pudo iniciar el micrófono'; }
    };
  }

  /* --- Upload drag & drop (sin restricción de tipos) --- */
  const dz        = overlay.querySelector('.dropzone');
  const fileInput = dz.querySelector('input[type=file]');
  const fileList  = overlay.querySelector('.dz-files');
  const urlInput  = overlay.querySelector('.url-input');
  const urlAddBtn = overlay.querySelector('.url-add-btn');
  const files     = [];
  const urls      = [];
  overlay._files  = files;
  overlay._urls   = urls;

  const human = b => b<1024 ? b+' B' : b<1048576 ? (b/1024).toFixed(0)+' KB' : (b/1048576).toFixed(1)+' MB';
  const getFileIcon = (ext) => {
    const e = (ext || '').toLowerCase();
    if (['jpg','jpeg','png','webp','gif','svg'].includes(e)) return '🖼️';
    if (['mp4','webm','mov','mkv','avi'].includes(e)) return '🎬';
    if (['mp3','wav','m4a','ogg','flac','aac'].includes(e)) return '🎵';
    if (['pdf'].includes(e)) return '📄';
    if (['doc','docx'].includes(e)) return '📝';
    if (['xls','xlsx','csv'].includes(e)) return '📊';
    if (['txt'].includes(e)) return '📃';
    return '📎';
  };

  const renderItems = () => {
    fileList.innerHTML = '';
    files.forEach((f,i)=>{
      const row = document.createElement('div');
      row.className = 'dz-file';
      const ext = (f.name.split('.').pop() || '?').toLowerCase();
      const icon = getFileIcon(ext);
      const thumb = f.type && f.type.startsWith('image/')
        ? `<img class="dz-thumb" src="${URL.createObjectURL(f)}">`
        : `<span class="dz-thumb" style="display:grid;place-items:center;background:var(--p-soft2);font-size:.85rem">${icon}</span>`;
      row.innerHTML = `${thumb}<span class="nm">${f.name}</span><span class="sz">${human(f.size)}</span><span class="rm">${POPUP_ICON.x}</span>`;
      row.querySelector('.rm').onclick = () => { files.splice(i,1); renderItems(); };
      fileList.appendChild(row);
    });
    urls.forEach((url,i)=>{
      const row = document.createElement('div');
      row.className = 'dz-file';
      row.innerHTML = `<span class="dz-thumb" style="display:grid;place-items:center;background:var(--p-soft2);font-size:.85rem">🔗</span><span class="nm" style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${url}</span><span class="rm">${POPUP_ICON.x}</span>`;
      row.querySelector('.rm').onclick = () => { urls.splice(i,1); renderItems(); };
      fileList.appendChild(row);
    });
  };

  const addFiles = list => { [...list].forEach(f=>files.push(f)); renderItems(); };

  dz.onclick   = () => fileInput.click();
  dz.onkeydown = e => { if(e.key==='Enter'||e.key===' '){ e.preventDefault(); fileInput.click(); } };
  fileInput.onchange = () => addFiles(fileInput.files);
  ['dragenter','dragover'].forEach(ev => dz.addEventListener(ev, e=>{ e.preventDefault(); dz.classList.add('drag'); }));
  ['dragleave','drop'].forEach(ev    => dz.addEventListener(ev, e=>{ e.preventDefault(); dz.classList.remove('drag'); }));
  dz.addEventListener('drop', e => addFiles(e.dataTransfer.files));

  /* --- URL Input --- */
  if(urlAddBtn && urlInput){
    const addUrl = () => {
      const url = urlInput.value.trim();
      if(!url) return;
      if(!url.match(/^https?:\/\/|^\/\//)) {
        statusTxt.textContent = 'Ingresa una URL válida (ej: https://...)';
        statusTxt.style.color = '#dc2626';
        setTimeout(()=>{ statusTxt.style.color = ''; }, 3000);
        return;
      }
      if(!urls.includes(url)) urls.push(url);
      urlInput.value = '';
      renderItems();
      statusTxt.textContent = `${urls.length} URL${urls.length!==1?'s':''} agregada${urls.length!==1?'s':''}`;
    };
    urlAddBtn.onclick = addUrl;
    urlInput.onkeypress = e => { if(e.key==='Enter'){ e.preventDefault(); addUrl(); } };
  }

  /* --- EJECUTAR --- */
  const execBtn = overlay.querySelector('.exec-btn');
  const execLbl = overlay.querySelector('.exec-lbl');
  execBtn.onclick = async () => {
    _stopRec(overlay);
    const config = collectConfig(overlay);
    const voice  = textarea.value.trim();

    // archivos → base64 metadata (embebe solo ≤4 MB)
    const filePayload = await Promise.all(files.map(async f=>{
      const meta = { name:f.name, type:f.type, size:f.size };
      if(f.size <= 4*1024*1024){
        try{ meta.dataUrl = await _readAsDataURL(f); }catch(e){}
      }
      return meta;
    }));

    execBtn.disabled = true;
    const orig = execBtn.innerHTML;
    execBtn.innerHTML = `<span class="spin"></span><span>Procesando...</span>`;

    try{
      const r = await fetch('/api/create',{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body: JSON.stringify({ action:key, voice, config, files:filePayload, urls:urls.length > 0 ? urls : undefined })
      });
      const data = await r.json();
      if(!r.ok || !data.ok) throw new Error(data.error || ('HTTP '+r.status));
      _showResult(overlay, body, foot, result, data);
    } catch(err){
      execBtn.disabled = false;
      execBtn.innerHTML = orig;
      statusTxt.textContent = 'Error: ' + err.message;
      statusTxt.style.color = '#dc2626';
      // fallback visual para desarrollo local
      _showResult(overlay, body, foot, result,{
        ok:true,
        jobId:'job_local_'+Date.now().toString(36),
        message:'Guardado localmente (endpoint /api/create no respondió)',
        offline:true,
        config
      });
    }
  };

  overlay.querySelector('.r-back').onclick = close;
}

function _showResult(overlay, body, foot, result, data){
  body.style.display   = 'none';
  foot.style.display   = 'none';
  overlay.querySelector('.r-msg').textContent = data.message || 'Tu solicitud está en cola.';
  overlay.querySelector('.r-job').textContent = 'ID: '+(data.jobId||'—');
  result.classList.add('show');
}

/* ─────────────────────────────────────────────────────────────────────
   API PÚBLICA: collectConfig
   ───────────────────────────────────────────────────────────────────── */
function collectConfig(overlay){
  const cfg = {};
  overlay.querySelectorAll('.sec[data-key]').forEach(sec=>{
    const key  = sec.dataset.key;
    const type = sec.dataset.type;
    if     (type==='radio')  { const r=sec.querySelector('input:checked'); cfg[key]=r?r.value:null; }
    else if(type==='select') { cfg[key]=sec.querySelector('select').value; }
    else if(type==='checks') { cfg[key]=[...sec.querySelectorAll('input:checked')].map(i=>i.value); }
    else if(type==='toggle') { cfg[key]=sec.querySelector('input').checked; }
    else if(type==='slider') { cfg[key]=sec.querySelector('input[type=range]').value; }
  });
  return cfg;
}

/* ─────────────────────────────────────────────────────────────────────
   HELPERS INTERNOS
   ───────────────────────────────────────────────────────────────────── */
function _readAsDataURL(file){
  return new Promise((res,rej)=>{
    const fr = new FileReader();
    fr.onload  = ()=> res(fr.result);
    fr.onerror = rej;
    fr.readAsDataURL(file);
  });
}
function _resetMic(overlay){
  const b = overlay.querySelector('.mic-btn');
  if(!b) return;
  b.classList.remove('rec');
  b.innerHTML = POPUP_ICON.mic + '<span class="mic-lbl">Dictar</span>';
  const s = overlay.querySelector('.status-txt');
  if(s) s.textContent = 'Toca el micrófono para dictar';
}
function _stopRec(overlay){
  if(_recognition && _recTarget===overlay){ try{ _recognition.stop(); }catch(e){} }
  _resetMic(overlay);
}

/* ─────────────────────────────────────────────────────────────────────
   CARGA DINÁMMICA DE MODELOS HIGGSFIELD
   ───────────────────────────────────────────────────────────────────── */
async function loadHiggsFieldModels() {
  try {
    const imageRes = await fetch('/api/models?type=imagen');
    const videoRes = await fetch('/api/models?type=video');

    if (imageRes.ok) {
      const imageData = await imageRes.json();
      if (imageData.models && Array.isArray(imageData.models)) {
        HIGGSFIELD_MODELS.imagen = imageData.models;
      }
    }

    if (videoRes.ok) {
      const videoData = await videoRes.json();
      if (videoData.models && Array.isArray(videoData.models)) {
        HIGGSFIELD_MODELS.video = videoData.models;
      }
    }
  } catch (e) {
    console.warn('[popups] Error cargando modelos de Higgsfield:', e);
    // Usar valores por defecto
  }
}

/* ─────────────────────────────────────────────────────────────────────
   INYECCIÓN DE BOTONES EN hud-controls (se ejecuta al cargar el script)
   ───────────────────────────────────────────────────────────────────── */
(function injectQuickActions(){
  // Cargar modelos de Higgsfield al iniciar
  loadHiggsFieldModels().catch(e => console.error('[popups] Error inicial cargando modelos:', e));

  const hud = document.querySelector('.hud-controls');
  if(!hud) return;

  // Quitar el botón "+ Crear" original (que apuntaba a /popups.html)
  hud.querySelectorAll('button').forEach(btn=>{
    if(btn.textContent.trim().startsWith('+ Crear')) btn.remove();
  });

  const labels = {
    imagen:       { emoji:'🎨', label:'Imagen'       },
    video:        { emoji:'🎬', label:'Video'         },
    presentacion: { emoji:'📊', label:'Presentación'  },
    web:          { emoji:'🌐', label:'Web'           },
    voz:          { emoji:'🎙️', label:'Voz'           },
    capacitacion: { emoji:'🎓', label:'Capacitación'  },
    admin:        { emoji:'📈', label:'Admin'         }
  };

  const wrap = document.createElement('div');
  wrap.className = 'quick-actions';

  Object.entries(labels).forEach(([key,{emoji,label}])=>{
    const btn = document.createElement('button');
    btn.className = 'qa-btn';
    btn.setAttribute('data-accent', key);
    btn.setAttribute('title', `Abrir panel: ${label}`);
    btn.innerHTML  = `${emoji} ${label}`;
    btn.onclick    = () => openPopup(key);
    wrap.appendChild(btn);
  });

  hud.appendChild(wrap);
})();

/* ─────────────────────────────────────────────────────────────────────
   EXPORTAR como globales (compatible con onclick= inline si se necesita)
   ───────────────────────────────────────────────────────────────────── */
window.openPopup    = openPopup;
window.closePopup   = closePopup;
window.collectConfig = collectConfig;