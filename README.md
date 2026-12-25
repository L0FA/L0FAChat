# 💬 L0FAChat

¡Bienvenido a **L0FAChat**! Una aplicación de chat full-stack, en tiempo real y rica en funcionalidades construida sobre **React**, **Vite** y **Node.js**.

Este proyecto se concibió inicialmente como *chat-en-vivo*, pero fue refactorizado y migrado por completo hacia una arquitectura de frontend web moderna y unificada en un solo repositorio (Monorepo), acoplándose perfectamente a un backend ligero y ridículamente rápido potenciado por WebSockets.

## 🚀 Características Principales

- **Velocidad en Tiempo Real:** Chat instantáneo impulsado por **Socket.IO** (utilizando túneles `websocket` dedicados sin *polling* molesto).
- **Audio y Música Sincronizada 🎵:**
  - Envía y reproduce archivos de audio pesado (Hasta 50MB por canción).
  - Integración nativa del reproductor de **YouTube** para buscar y encolar videos que se reproducirán de forma sincronizada con el resto de conectados.
  - Efectos visuales de Ecualizador.
- **Integración de GIFs:** Búsqueda inmediata en Giphy para dar contexto a cualquier conversación.
- **Temas Dinámicos:** Personalización de fondos asombrosa gracias a simulaciones en *Canvas* (Lluvia Matrix, Pétalos Sakura, Fuego, Cyberpunk, Neón y muchos más).
- **Backend Moderno con libSQL:** Motor de base de datos integrado mediante Turso.
- **Totalmente Responsive:** Orientado 100% al diseño Mobile-First y adaptable al teclado del SO (`100dvh`).
- **Sistema de Llamadas en Vivo:** Estilo Discord, podes hablar por llamada, prender camara, compartir pantalla en tiempo real!

## 🛠️ Stack Tecnológico

- **Frontend:** React 19, Vite, TailwindCSS v4, Canvas API.
- **Backend:** Node.js, Express, Socket.IO v4.
- **Base de Datos:** SQLite / [libSQL](https://turso.tech) (Turso).
- **Librerías Extra:** `emoji-picker-element` para stickers/reacciones.

## 📦 Desarrollo local

Requiere Node 22+.

```bash
npm install
cp .env.example .env   # y completá lo que necesites (ver abajo)
npm start              # server + sockets en http://localhost:3000
npm run dev            # frontend con hot-reload en http://localhost:8080 (proxy a :3000)
```

Sin Turso, usá una base SQLite local: `DB_URL=file:local.db` (se crea sola al arrancar).

### Variables de entorno

| Variable | Para qué |
| --- | --- |
| `DB_URL` / `DB_TOKEN` | Turso en producción, o `file:local.db` en local (sin token) |
| `ADMINS` | Nombres de admin, separados por coma |
| `ADMIN_CLAIM_KEY` | Clave (8+ caracteres) que pide el registro de un nombre de `ADMINS`. Sin ella nadie puede reclamar un nombre de admin |
| `CORS_ORIGINS` | Dominios extra que pueden abrir el chat (además de lofachat.portfolioslf.com), separados por coma |
| `GIPHY_API_KEY` / `TENOR_API_KEY` | Búsqueda de GIFs (con cualquiera alcanza; sin ninguna, el panel queda vacío) |
| `PORT` | Puerto del server (por defecto 3000) |

Las claves van solo en `.env` o en el panel del hosting: el repo es público.

## 🔑 Cuentas

Cada persona entra con nombre y contraseña (scrypt). El navegador guarda solo un token de sesión (30 días con "Recordar sesión"), nunca la contraseña. Los nombres de antes de las cuentas quedan libres hasta que alguien los reclama desde "Crear cuenta"; los de `ADMINS` piden además `ADMIN_CLAIM_KEY`. Cinco intentos fallidos bloquean ese nombre desde esa conexión por 10 minutos.

## ✅ Pruebas

```bash
npm run lint
npm run test:smoke   # levanta el server contra una SQLite temporal y verifica las reglas de mensajes
```

## ☁️ Producción

En producción: https://lofachat.portfolioslf.com. El server sirve el frontend compilado y los sockets en un solo puerto:

- **Build:** `npm install && npm run build`
- **Start:** `npm start`

El límite por mensaje de socket es de **50 MB** (audios largos).
