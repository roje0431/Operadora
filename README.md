# Movimiento de Agencia (Semana)

Crea la aplicación "Movimiento de Agencia (Semana)" exactamente según la especificación del archivo adjunto OPERADORA.TXT (PWA mobile-first en React + TypeScript + Tailwind, backend en endpoints /api/* conectados a PostgreSQL en Neon mediante DATABASE_URL, autenticación propia con tabla usuarios y JWT en cookie HttpOnly con JWT_SECRET, el esquema SQL incluido, selector de 9 sistemas, cabecera de captura, fórmulas en Bs y $, grilla de 14 columnas, barra de TOTALES fija, y acciones Agregar, Grabar, Modificar, Eliminar, Imprimir/PDF, Calculadora y Cancelar).

La base Neon existente se accede exclusivamente mediante la conexión vinculada de Lovable. El esquema de `database/schema.sql` se instala una sola vez, nunca al iniciar sesión. Las credenciales se guardan como secretos del servidor y no se exponen al navegador.

Construye una app real y funcional, no un prototipo clicable.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://operadora.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/d01f1c0f-300a-47ee-9684-87ca0ef39e3a).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

## Despliegue externo en Vercel

Este proyecto conserva TanStack Start y el acceso a Neon mediante el conector vinculado. **`DATABASE_URL` no es utilizada por este código**: configurarla junto con `JWT_SECRET` no basta para iniciar sesión. No se ha añadido un controlador directo de Postgres.

1. En Vercel → proyecto → Settings → Environment Variables, configura `JWT_SECRET`, `LOVABLE_API_KEY` y `NEON_API_KEY` para cada entorno que usarás (Production y Preview). No uses prefijos `VITE_`. `NEON_API_KEY` identifica la conexión de Lovable, no es una API key de la consola de Neon. Los secretos guardados en Lovable no pueden verse ni copiarse: si no dispones de estas credenciales para un despliegue externo, este paso queda bloqueado; no sustituyas `NEON_API_KEY` por una cadena de conexión. Para cambiar `JWT_SECRET`, establece el nuevo valor de forma segura en cada entorno necesario; el cambio invalida las sesiones anteriores.
2. Usa el proyecto completo, no solo la carpeta de archivos estáticos. El comando de compilación es `bun run build`; fuera de Lovable, `VERCEL=1` selecciona el preset `vercel` de Nitro. No añadas una reescritura de todas las solicitudes a un `index.html`: las rutas `/api/*` y las funciones de servidor necesitan ejecutarse. Deja a Nitro/Vercel consumir su salida de despliegue, en vez de publicar únicamente `dist/client`.
3. En Settings → Deployment Protection, revisa el alcance de Vercel Authentication. Para una PWA pública, utiliza el dominio de producción no protegido o cambia explícitamente la protección del despliegue que quieres hacer público. No desactives la autenticación de la aplicación. Una redirección del manifiesto a `vercel.com/sso-api` ocurre antes de llegar al código y no se arregla agregando CORS a la app. [Documentación de Vercel](https://vercel.com/docs/deployment-protection).
4. Realiza un nuevo despliegue después de configurar variables y guardar los cambios. Comprueba `/manifest.webmanifest`, `/icon-192.png`, `/icon-512.png` y `/sw.js`: deben devolver archivos, no HTML ni una redirección de autenticación. El service worker se genera en producción y su ausencia en desarrollo es intencionada. El registro se omite si el archivo no existe o no es JavaScript.
5. Prueba iniciar sesión con una cuenta existente, recargar, abrir las cuatro vistas de administración y cerrar sesión. Si falla, consulta el registro de ejecución de `POST /api/auth/login` en Vercel; comparte solo el mensaje de error y elimina claves, cookies, contraseñas y cadenas de conexión.

No se puede confirmar un despliegue Vercel desde una prueba local ni validar el acceso de una cuenta real sin sus credenciales. La aplicación no permite operaciones sin conexión: API, sesiones y navegación autenticada siempre requieren red.

## Desarrollo local

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
