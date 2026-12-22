# Movimiento de Agencia (Semana)

Crea la aplicación "Movimiento de Agencia (Semana)" exactamente según la especificación del archivo adjunto OPERADORA.TXT (PWA mobile-first en React + TypeScript + Tailwind, backend en endpoints /api/* conectados a PostgreSQL en Neon mediante DATABASE_URL, autenticación propia con tabla usuarios y JWT en cookie HttpOnly con JWT_SECRET, el esquema SQL incluido, selector de 9 sistemas, cabecera de captura, fórmulas en Bs y $, grilla de 14 columnas, barra de TOTALES fija, y acciones Agregar, Grabar, Modificar, Eliminar, Imprimir/PDF, Calculadora y Cancelar).

El usuario ya tiene una base de datos Neon y quiere conectarla. Pide DATABASE_URL (la cadena de conexión de Neon) y JWT_SECRET mediante el flujo seguro de secretos del proyecto. Nunca escribas, muestres ni devuelvas los valores de esas credenciales, y nunca los expongas en el frontend. Ejecuta el esquema SQL de la especificación contra la base Neon una vez configurado DATABASE_URL.

Construye una app real y funcional, no un prototipo clicable.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://operadora.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/d01f1c0f-300a-47ee-9684-87ca0ef39e3a).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
