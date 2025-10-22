# Grupo Capital Wallet

Pequeña app React + Vite que muestra clientes, préstamos y movimientos sincronizados con Supabase.

Setup rápido

1. Copia el archivo de ejemplo a `.env`:

   cp .env.example .env

2. Edita `.env` y pega tus credenciales de Supabase:

   VITE_SUPABASE_URL=https://<tu-proyecto>.supabase.co
   VITE_SUPABASE_ANON_KEY=<tu-anon-key>

3. Instala dependencias e inicia en modo desarrollo:

   npm install
   npm run dev

Nota de seguridad

- No subas tu `.env` al repositorio. Añade `.env` a `.gitignore` si aún no está.
- La `VITE_` prefix hará que estas variables estén disponibles en el cliente; asegúrate de usar las llaves públicas (anon) o un proxy si necesitas mayor seguridad.

Problemas comunes

- Si Vite falla por ESM, asegúrate de que `package.json` tenga `"type": "module"`.
- Ejecuta `npm audit` si ves vulnerabilidades reportadas.

Contacto

- Este README fue generado y actualizado automáticamente por el asistente de desarrollo.
