# Entre sitios

Aplicación estática para GitHub Pages. Los datos compartidos se guardan en Supabase; no requiere un servidor propio ni base de datos local.

## Preparar Supabase

1. Crea un proyecto en [Supabase](https://supabase.com/).
2. En **Project Settings → API**, copia el Project URL y la clave pública `anon`/publishable en [supabase-config.js](./supabase-config.js).
   - Esta clave pública está diseñada para usarse en el navegador; nunca pongas aquí una clave `service_role` o `secret`.
3. Abre **SQL Editor** y ejecuta el contenido de [supabase/schema.sql](./supabase/schema.sql). Configura acceso anónimo de lectura y escritura y la función que evita sobrescribir cambios simultáneos.

## Acceso público

No hay inicio de sesión. Cualquier persona que encuentre la web puede ver, añadir, editar o eliminar lugares. No guardes en la lista información privada ni datos que no quieras hacer públicos. La clave `anon`/publishable es pública por diseño; nunca incluyas una clave `service_role` o `secret`.

## Organización del proyecto

- [index.html](./index.html): estructura y contenido de la página.
- [css/app.css](./css/app.css): estilos y diseño responsive.
- [js/app.js](./js/app.js): interfaz, formularios, cálculos y eventos.
- [js/defaults.js](./js/defaults.js): lugares de ejemplo.
- [js/supabase-store.js](./js/supabase-store.js): lectura y guardado remoto.
- [supabase-config.js](./supabase-config.js): configuración pública del proyecto.
- [supabase/schema.sql](./supabase/schema.sql): tabla, permisos y función SQL.

## Publicar en GitHub Pages

Sube el repositorio a GitHub y activa **Settings → Pages**, eligiendo la rama y la carpeta raíz (`/`). La aplicación se abrirá en la URL de Pages del repositorio. Usa siempre HTTPS.

## Migrar datos existentes

La aplicación intenta cargar la copia local del mismo navegador si la fila de Supabase todavía está vacía. Para mover los datos guardados bajo el antiguo origen `file://` u otro dominio, expórtalos desde la versión anterior como JSON y usa **Importar** en la versión publicada. Las funciones **Exportar JSON** e **Importar** se mantienen como copia de seguridad.
