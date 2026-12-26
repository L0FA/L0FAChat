# 💬 L0FAChat

Chat en tiempo real para grupos: salas, música sincronizada, GIFs, mensajes de voz y llamadas con cámara y pantalla compartida. Frontend en **React + Vite** y backend en **Node.js + Socket.IO**, en un solo repositorio y un solo servidor.

En producción: **https://lofachat.portfolioslf.com**

## 🚀 Qué tiene

- **Mensajes en vivo** por WebSocket, con menciones, links, mensajes que se autodestruyen y borrado.
- **Cuentas con contraseña**: cada nombre es de quien lo registró; las sesiones duran 30 días si marcás "Recordar sesión".
- **Música en grupo** 🎵: buscá en YouTube o subí audios (hasta 50 MB) y la cola suena igual para toda la sala.
- **Mensajes de voz**, fotos desde la cámara, GIFs de Giphy, emojis y stickers.
- **Llamadas** estilo Discord: voz, cámara y pantalla compartida.
- **Apariencia**: 17 temas animados en Canvas (Sakura, Lluvia lo-fi, Aurora boreal, Claro, Matrix, Cyberpunk…) con vista previa en vivo, y tres estilos de interfaz: Glass, Lo-fi y Minimal.
- **Mobile-first**, adaptado al teclado del sistema (`100dvh`).

## 🛠️ Stack

- **Frontend:** React 19, Vite 8, Tailwind CSS 4, Canvas API, lucide-react.
- **Backend:** Node.js 22, Express 5, Socket.IO 4.
- **Base de datos:** [libSQL](https://turso.tech) (Turso) en producción, SQLite local en desarrollo.

## 📦 Desarrollo local

```bash
npm install
cp .env.example .env   # completá lo que necesites (ver abajo)
npm start              # server + sockets en http://localhost:3000
npm run dev            # frontend con hot-reload en http://localhost:8080 (proxy a :3000)
```

Sin Turso, usá una base SQLite local: `DB_URL=file:local.db` (se crea sola al arrancar).

### Variables de entorno

| Variable | Para qué |
| --- | --- |
| `DB_URL` / `DB_TOKEN` | Turso en producción, o `file:local.db` en local (sin token). Sin `DB_URL` el server no arranca |
| `ADMINS` | Nombres de admin, separados por coma |
| `ADMIN_CLAIM_KEY` | Clave (8+ caracteres) que pide el registro de un nombre de `ADMINS`. Sin ella nadie puede reclamar un nombre de admin |
| `GIPHY_API_KEY` / `TENOR_API_KEY` | Búsqueda de GIFs (con cualquiera alcanza; sin ninguna, el panel queda vacío) |
| `CORS_ORIGINS` | Solo si el frontend se sirve desde otro dominio: orígenes extra separados por coma |
| `PORT` | Puerto del server (por defecto 3000; en Hostinger lo asigna el hosting) |

Las claves van solo en `.env` o en el panel del hosting: el repo es público.

## 🔑 Cuentas

Cada persona entra con nombre y contraseña (guardada con scrypt). El navegador guarda solo un token de sesión, nunca la contraseña; "Salir" lo invalida en el servidor y cambiar la contraseña cierra las demás sesiones. Los nombres de antes de las cuentas quedan libres hasta que alguien los reclama desde "Crear cuenta"; los de `ADMINS` piden además `ADMIN_CLAIM_KEY`. Cinco intentos fallidos bloquean ese nombre desde esa conexión por 10 minutos.

## ✅ Pruebas

```bash
npm run lint
npm run test:smoke   # levanta el server contra una SQLite temporal y verifica mensajes, cuentas y GIFs
```

## ☁️ Producción

Corre en **Hostinger** como app Node.js: el mismo server entrega el frontend compilado (`dist/`) y los sockets, así que no hace falta configurar la URL del backend ni CORS.

Cada push a `main` se despliega solo:

| Ajuste | Valor |
| --- | --- |
| Node | 22 |
| Tipo de app | Express |
| Build | `npm run build` |
| Archivo de entrada | `server/index.js` |

Las variables de entorno se cargan en hPanel, en la sección Node.js del sitio. El límite por mensaje de socket es de **50 MB** (audios largos).
