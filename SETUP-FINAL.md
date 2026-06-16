# 🚀 SETUP FINAL — Supabase + Cloudinary

**Estado:** ✅ Código desplegado en Vercel  
**URL:** https://victor-ia-tracker-v2.vercel.app

---

## 📋 Checklist de Configuración

### ✅ 1. Crear Supabase Project

```bash
1. Ir a https://supabase.com
2. Click "New project"
3. Nombre: victor-ia-tracker
4. Password: (segura)
5. Region: us-east-1 (o tu región)
6. Crear proyecto (espera ~2 min)
```

### ✅ 2. Ejecutar SQL Migration en Supabase

```bash
1. En Supabase, ir a SQL Editor
2. Click "New query"
3. Copiar TODO el contenido de: supabase-library-migration.sql
4. Pegar en el editor
5. Click "Run"
6. ✅ Verificar que se crearon las 3 tablas sin errores
```

**Verifica que se crearon:**
```sql
SELECT tablename FROM pg_tables WHERE schemaname='public';
-- auth_usuarios
-- auth_sesiones
-- library_assets
```

### ✅ 3. Obtener credenciales Supabase

```bash
En Supabase Project → Settings → API:

1. Project URL
   → Copiar: https://xxxxx.supabase.co
   → Guardar como SUPABASE_URL

2. API keys → service_role (CUIDADO: secreto)
   → Copiar la llave
   → Guardar como SUPABASE_SERVICE_KEY
```

### ✅ 4. Crear Cloudinary Account

```bash
1. Ir a https://cloudinary.com
2. Sign up (gratuito)
3. Verificar email
4. Ir a Dashboard
```

### ✅ 5. Obtener credenciales Cloudinary

```bash
En Cloudinary Dashboard → Settings → API:

1. Cloud name
   → Copiar
   → Guardar como CLOUDINARY_CLOUD_NAME

2. API Key
   → Copiar
   → Guardar como CLOUDINARY_API_KEY

3. API Secret
   → Copiar
   → Guardar como CLOUDINARY_API_SECRET
```

### ✅ 6. Agregar env vars en Vercel

```bash
1. Ir a https://vercel.com
2. victor-ia-tracker-v2 project
3. Settings → Environment Variables
4. Agregar estas 5 variables (PRODUCTION + PREVIEW):

SUPABASE_URL                = https://xxxxx.supabase.co
SUPABASE_SERVICE_KEY        = eyJ...
CLOUDINARY_CLOUD_NAME       = xxxx
CLOUDINARY_API_KEY          = xxxx
CLOUDINARY_API_SECRET       = xxxx

(Opcional)
REGISTER_INVITE_CODE        = (código para registro)
N8N_CREATE_WEBHOOK          = (URL de webhook si existe)
```

### ✅ 7. Redeploy en Vercel

```bash
1. Ir a Vercel → victor-ia-tracker-v2
2. Deployments → Últimos deployment
3. Click en los 3 puntos (⋯) → Redeploy
4. Esperar ~30 segundos
5. ✅ Debería decir "READY"
```

---

## 🧪 Testing

### Test 1: Registro

```bash
1. Abrir https://victor-ia-tracker-v2.vercel.app/login.html
2. Pestaña "Crear cuenta"
3. Email: test@ejemplo.com
4. Password: Test123456!
5. Click "Crear cuenta"
6. ✅ Debe redirigir a /biblioteca.html con token en localStorage
```

### Test 2: Ver usuario

```bash
Abierto en /biblioteca.html:
1. Ver arriba a la derecha "Hola, test@ejemplo.com"
2. Click → Ver storage usado
3. Debe mostrar "0 bytes / 100 GB"
```

### Test 3: Subir archivo

```bash
En /biblioteca.html:
1. Click "+ Agregar archivo"
2. Arrastrar una imagen (JPG, PNG, etc)
3. Modal de upload → debería mostrar progreso
4. ✅ Cuando termine, debe aparecer en la grilla
5. Ir a Cloudinary Dashboard → Media Library
6. ✅ Debe aparecer en victor-ia-tracker/test@...
```

### Test 4: Búsqueda y filtros

```bash
En /biblioteca.html:
1. Searchbar → escribir nombre del archivo
2. Click en categorías (Imágenes, Videos, etc)
3. Filtro por fecha
4. ✅ Resultados deben actualizarse
```

### Test 5: Eliminar

```bash
En /biblioteca.html:
1. Click en un archivo → opción [Eliminar]
2. Confirmar
3. ✅ Debe desaparecer de la biblioteca
4. Ir a Cloudinary Dashboard
5. ✅ El archivo debe estar marcado como deleted
```

### Test 6: Logout

```bash
En /biblioteca.html:
1. Click en usuario → "Salir"
2. ✅ Debe redirigir a /login.html
3. localStorage debe estar limpio
4. Refrescar
5. ✅ Debe pedir login de nuevo
```

---

## 🎯 Integración con Popups

Los 7 popups del tracker ahora guardan automáticamente en la biblioteca:

```javascript
// Cuando /api/create genera una imagen:
{
  "action": "imagen",
  "voice": "Descripción del usuario",
  "config": { ... },
  "result_url": "https://cloudinary.com/...",  // ← CLAVE
  "user_id": "uuid-del-usuario"  // ← NUEVO
}

// api/create.js detecta result_url → llama /api/library-upload
// → Asset se registra automáticamente en biblioteca del usuario
```

---

## 📊 Arquitectura Final

```
Usuario en /tracker
        ↓
Clickea en popup (Imagen, Video, etc)
        ↓
Dicta prompt + adjunta files/URLs
        ↓
Click "Ejecutar"
        ↓
POST /api/create
        ↓
Higgsfield/ElevenLabs genera activo
        ↓
Retorna result_url
        ↓
POST /api/library-upload (auto)
        ↓
Sube a Cloudinary
        ↓
Registra en Supabase (user_id + metadata)
        ↓
Usuario ve en /biblioteca.html
        ↓
Puede descargar, compartir, eliminar
```

---

## 🔒 Seguridad

- ✅ Contraseñas en PBKDF2 (120k iteraciones)
- ✅ Tokens opacos de 256 bits, 30 días
- ✅ Cada usuario solo ve sus propios activos
- ✅ Uploads firmados a Cloudinary (API_SECRET nunca llega al navegador)
- ✅ Límite 100 MB por archivo
- ✅ Soft-delete + destrucción en Cloudinary

---

## 📞 Troubleshooting

### Error "SUPABASE_URL not found"

```bash
→ Las env vars no se aplicaron
→ Solución: Verificar que están en Vercel Settings
→ Redeploy después de agregarlas
```

### Error "Cloudinary upload failed"

```bash
→ API_KEY o API_SECRET incorrecto
→ Solución: Copiar de nuevo desde Cloudinary Dashboard
```

### Error "User not found" al login

```bash
→ Email no existe en la BD
→ Solución: Crear cuenta primero en /login.html
```

### Archivos no aparecen después de subir

```bash
→ localStorage token expirado (>30 días)
→ Solución: Logout y login de nuevo
```

---

## ✨ Características Habilitadas

- ✅ Login/Registro con autenticación real
- ✅ Biblioteca con almacenamiento ilimitado (Cloudinary)
- ✅ Búsqueda full-text en español
- ✅ Filtros por categoría y fecha
- ✅ Thumbnails automáticos
- ✅ Descarga de archivos
- ✅ Eliminación segura (soft-delete)
- ✅ Estadísticas de almacenamiento
- ✅ Subidas directas a Cloudinary (bypass Vercel)
- ✅ Integración automática con generación de activos
- ✅ Multi-usuario (cada uno ve solo sus activos)

---

## 🚀 Listo para Producción

Una vez completado este checklist:

1. ✅ Sistema de autenticación funcional
2. ✅ Base de datos persistente (Supabase)
3. ✅ Almacenamiento escalable (Cloudinary)
4. ✅ Todos los 7 popups guardando activos
5. ✅ Biblioteca organizada por categorías
6. ✅ Descarga y compartición de archivos
7. ✅ Multi-usuario con privacidad

---

**Fecha de setup:** 2024-06-15  
**Versión:** 1.0  
**Status:** ✅ LISTO PARA USAR
