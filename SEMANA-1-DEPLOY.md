# 🚀 SEMANA 1 — Deploy Multi-tenancy (org_id)

**Fecha:** 2026-06-15  
**Duración:** ~15 minutos  
**Status:** Listo para ejecutar

---

## ✅ Paso 1: Ejecutar SQL en Supabase (5 min)

1. Abre https://supabase.com → tu proyecto **victor-ia-tracker**
2. Ve a **SQL Editor** → Click **New query**
3. Abre el archivo: `supabase-migration-org_id.sql` (en esta carpeta)
4. Copia TODO el contenido
5. Pega en el editor de Supabase
6. Click **Run** (espera confirmación ✅)
7. Verificar: al final debe decir **"0"** (cero usuarios sin org_id)

**Si hay error "table auth_orgs already exists":** Es normal, significa que ya corrió. Continúa.

---

## ✅ Paso 2: Verificar cambios en código (ya hechos)

Los siguientes archivos YA FUERON MODIFICADOS:
- ✅ `api/_lib.js` — `requireAuth()` ahora devuelve `orgId`
- ✅ `api/auth-register.js` — crea `org` antes del usuario
- ✅ `api/library.js` — filtra por `org_id` en lugar de `user_id`
- ✅ `api/library-delete.js` — filtra por `org_id`
- ✅ `api/library-upload.js` — guarda `org_id`

---

## ✅ Paso 3: Commit y Push (2 min)

```bash
# Desde C:\Users\inbou\victor-ia-tracker-v2\

git add .
git commit -m "feat: add multi-tenancy with org_id

- Create auth_orgs table (id, nombre, plan, stripe_customer_id, created_at)
- Add org_id column to auth_usuarios and library_assets
- Backfill existing users with auto-generated orgs
- requireAuth() now returns { userId, orgId, token }
- auth-register creates org before user
- library.js filters by org_id instead of user_id
- library-delete.js filters by org_id
- library-upload.js saves org_id with asset"

git push origin main
```

Vercel **redeploy automático** (~30 segundos).

---

## ✅ Paso 4: Verificar Deploy (3 min)

**En Vercel:**
1. Abre https://vercel.com → `victor-ia-tracker-v2`
2. Espera status **✅ READY**
3. Si hay ❌ Build failed:
   - Click en el deployment
   - Mira el log de error
   - Reporta el error (probablemente es un typo en código)

**En el sitio:**
1. Abre https://victor-ia-tracker-v2.vercel.app/login.html
2. **Crear cuenta nueva** (email: `test@semana1.com`, password: `Test123456!`)
3. Debe redirigir a `/biblioteca.html` ✅
4. Ve a https://victor-ia-tracker-v2.vercel.app/api/library
   - Debe devolver un JSON con `ok: true` y `assets: []` ✅

---

## ✅ Paso 5: Verificar en Supabase (2 min)

**En Supabase SQL Editor, ejecuta:**
```sql
-- Ver todas las orgs creadas
SELECT id, nombre, plan FROM auth_orgs;

-- Ver usuarios con su org asignada
SELECT id, email, org_id FROM auth_usuarios;

-- Ver activos con org_id
SELECT id, original_name, org_id FROM library_assets LIMIT 5;
```

Todos los `org_id` deben estar poblados (no NULL). ✅

---

## 🎯 Resultado Final

✅ **Multi-tenancy activo**
- Cada usuario pertenece a 1 org
- Cada org puede tener múltiples usuarios (en Semana 2)
- Los activos están filtrados por org, no por user
- Base lista para Stripe + quotas (Semana 2)

---

## ⚠️ Si algo sale mal

### Error: "SUPABASE_URL not found"
→ Las env vars en Vercel no se aplicaron
→ Solución: Settings → Environment Variables → verifica están ahí

### Error: "column org_id does not exist"
→ El SQL en Supabase no corrió
→ Solución: ejecuta el SQL de nuevo, completo

### Login funciona pero biblioteca no carga
→ Token tiene userId pero no orgId
→ Solución: Verificar que `auth_usuarios.org_id` NO es NULL en Supabase

### Usuarios nuevos no crean org
→ Auth-register no guardó org_id
→ Solución: Verifica que _lib.js tenga el import correcto de `sb`

---

## ✨ Próximo: Semana 2 (Stripe + Quotas)

Una vez que SEMANA 1 esté ✅ LISTO, diremos:
- Agregar `npm i stripe` a package.json
- Crear `/api/stripe-checkout.js` y `/api/stripe-webhook.js`
- Agregar quota-check en `/api/create.js`
- Crear tabla `api_keys`

**Estimado: martes 2026-06-16**

---

**Status:** 🟢 LISTA PARA EJECUTAR AHORA
