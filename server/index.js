import dotenv from "dotenv";
dotenv.config();

import express from "express";
import process from "node:process";
import logger from "morgan";
import path from "path";
import { Server } from "socket.io";
import { createServer } from "node:http";

import { initDatabase, db } from "./modules/database.js";
import { autenticar, setupAuth } from "./modules/auth.js";
import { setupRooms } from "./modules/rooms.js";
import { setupMessages } from "./modules/messages.js";
import { setupMusic } from "./modules/music.js";
import { setupPagination } from "./modules/pagination.js";
import { setupCalls } from "./modules/calls.js";
import { setupPerfiles } from "./modules/perfiles.js";

const app = express();
const server = createServer(app);
const port = process.env.PORT ?? 3000;

const io = new Server(server, {
    cors: {
        // Dominios que pueden abrir el chat. Faltaba el actual (lofachat) y el navegador bloqueaba la conexión;
        // CORS_ORIGINS (separados por coma) suma otros sin tocar el código.
        origin: [
            "https://lofachat.portfolioslf.com",
            "http://localhost:5173", "http://localhost:8080", "http://localhost:3000",
            ...(process.env.CORS_ORIGINS || "").split(",").map((o) => o.trim()).filter(Boolean),
        ],
        methods: ["GET", "POST"],
        credentials: true
    },
    transports: ["websocket", "polling"],
    maxHttpBufferSize: 50e6 // 50 MB por mensaje (audios largos); 1 GB permitía tirar el server por memoria
});

const connectedUsers = new Map();

// Toda conexión pasa por la autenticación: sin cuenta válida el socket no llega a "connection"
io.use(autenticar);

io.on("connection", async (socket) => {
    console.log("🔌 Cliente conectado:", socket.id);

    try {
        // 1. Configurar Auth (Maneja handshake y login explícito)
        await setupAuth(io, socket, connectedUsers);

        // 2. Cargar módulos (Los módulos buscarán al usuario en connectedUsers dinámicamente)
        setupRooms(socket, connectedUsers);
        setupMessages(io, socket, connectedUsers);
        setupPagination(io, socket, connectedUsers);
        setupMusic(io, socket, connectedUsers);
        setupCalls(io, socket, connectedUsers);
        setupPerfiles(io, socket, connectedUsers);

        // 3. Handlers globales de socket
        socket.on("Escribiendo", ({ typing }) => {
            const user = connectedUsers.get(socket.id);
            if (user) {
                // Emitir a todas las salas del usuario o a la sala específica
                const userRoom = user.sala || "sala-global";
                socket.broadcast.to(userRoom).emit("Usuario Escribiendo", { user: user.nombre, typing, room: userRoom });
            }
        });

        socket.on("Mensaje Leído", ({ messageId }) => {
            const user = connectedUsers.get(socket.id);
            const userRoom = user?.sala || "sala-global";
            socket.broadcast.to(userRoom).emit("Estado Leído", { messageId });
        });

        // Solo se autodestruyen mensajes creados con destructSeconds > 0: los segundos y la sala salen de la base,
        // no del cliente (antes cualquiera podía borrar cualquier mensaje mandando su id).
        socket.on("Mensaje Visto", async ({ messageId } = {}) => {
            if (!messageId) return;
            try {
                const { rows } = await db.execute({
                    sql: "SELECT destructSeconds, room FROM Mensajes WHERE id = ? AND destructSeconds > 0",
                    args: [messageId],
                });
                if (!rows.length) return;
                const { destructSeconds: seconds, room } = rows[0];
                const sala = room || "sala-global";
                io.to(sala).emit("Countdown Iniciado", { messageId, seconds });
                setTimeout(async () => {
                    try {
                        await db.execute({ sql: "DELETE FROM Mensajes WHERE id = ? AND destructSeconds > 0", args: [messageId] });
                        io.to(sala).emit("Mensaje Autodestruido", { messageId });
                    } catch (e) {
                        console.error("❌ ERROR SELF DESTRUCT:", e);
                    }
                }, seconds * 1000);
            } catch (e) {
                console.error("❌ ERROR SELF DESTRUCT:", e);
            }
        });

    } catch (err) {
        console.error("❌ Error en handshake de socket:", err);
    }
});

// La raíz sirve la app (express.static, más abajo): así frontend y sockets pueden vivir en un mismo server
app.get("/health", (_, res) => res.json({ status: "ok", users: connectedUsers.size }));

const GIPHY_API_KEY = process.env.GIPHY_API_KEY;
const TENOR_API_KEY = process.env.TENOR_API_KEY; // nunca en el código: el repo es público
const GIPHY_BASE = "https://api.giphy.com/v1/gifs";
const TENOR_BASE = "https://tenor.googleapis.com/v2";

async function fetchWithTimeout(url, timeout = 5000) {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeout);
    try {
        const res = await fetch(url, { signal: controller.signal });
        clearTimeout(id);
        return res;
    } catch (e) {
        clearTimeout(id);
        throw e;
    }
}

// Título y portada de un link de Spotify para la cola de música (oEmbed público, sin clave)
const SPOTIFY_LINK = /^https:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(track|album|playlist|episode)\/[A-Za-z0-9]{22}/;
app.get("/api/spotify/oembed", async (req, res) => {
    const url = String(req.query.url || "");
    if (!SPOTIFY_LINK.test(url)) return res.status(400).json({ error: "link-invalido" });
    try {
        const r = await fetchWithTimeout(`https://open.spotify.com/oembed?url=${encodeURIComponent(url)}`);
        if (!r.ok) return res.status(404).json({ error: "no-encontrado" });
        const { title, thumbnail_url } = await r.json();
        res.json({ titulo: title || "Spotify", portada: thumbnail_url || null });
    } catch {
        res.status(502).json({ error: "spotify-no-responde" });
    }
});

app.get("/api/giphy/trending", async (_, res) => {
    try {
        if (GIPHY_API_KEY) {
            const response = await fetchWithTimeout(`${GIPHY_BASE}/trending?api_key=${GIPHY_API_KEY}&limit=20`);
            const data = await response.json();
            return res.json(data);
        }
        // Fallback a Tenor; sin ninguna de las dos claves, el panel de GIFs queda vacío en vez de fallar
        if (!TENOR_API_KEY) return res.json({ data: [] });
        const response = await fetchWithTimeout(`${TENOR_BASE}/featured?key=${TENOR_API_KEY}&limit=20`);
        const data = await response.json();
        const formatted = { data: (data.results || []).map(g => ({
            id: g.id,
            images: {
                fixed_height: { url: g.media_formats.gif.url },
                fixed_height_small: { url: g.media_formats.tinygif.url }
            }
        }))};
        res.json(formatted);
    } catch (e) {
        res.status(500).json({ error: e.message, data: [] });
    }
});

app.get("/api/giphy/search", async (req, res) => {
    try {
        const q = req.query.q || "";
        if (GIPHY_API_KEY) {
            const response = await fetchWithTimeout(`${GIPHY_BASE}/search?api_key=${GIPHY_API_KEY}&q=${encodeURIComponent(q)}&limit=20`);
            const data = await response.json();
            return res.json(data);
        }
        // Fallback a Tenor; sin ninguna de las dos claves, el panel de GIFs queda vacío en vez de fallar
        if (!TENOR_API_KEY) return res.json({ data: [] });
        const response = await fetchWithTimeout(`${TENOR_BASE}/search?key=${TENOR_API_KEY}&q=${encodeURIComponent(q)}&limit=20`);
        const data = await response.json();
        const formatted = { data: (data.results || []).map(g => ({
            id: g.id,
            images: {
                fixed_height: { url: g.media_formats.gif.url },
                fixed_height_small: { url: g.media_formats.tinygif.url }
            }
        }))};
        res.json(formatted);
    } catch (e) {
        res.status(500).json({ error: e.message, data: [] });
    }
});

app.get("/api/youtube/search", async (req, res) => {
    try {
        const q = req.query.q || "";
        if (!q) return res.json({ items: [] });
        
        console.log(`🔍 [YOUTUBE] Buscando: ${q}`);
        const response = await fetchWithTimeout(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&sp=EgIQAQ%253D%253D`, 8000);
        const html = await response.text();
        const match = html.match(/ytInitialData\s*=\s*({.+?});/);
        
        if (!match) return res.json({ items: [] });
        
        const data = JSON.parse(match[1]);
        const contents = data.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents;
        
        if (!contents) return res.json({ items: [] });

        const videos = [];
        for (const section of contents) {
            const items = section.itemSectionRenderer?.contents;
            if (!items) continue;
            for (const item of items) {
                const info = item.videoRenderer;
                if (!info) continue;
                videos.push({
                    id: { videoId: info.videoId },
                    snippet: {
                        title: info.title?.runs?.[0]?.text,
                        channelTitle: info.ownerText?.runs?.[0]?.text,
                        thumbnails: { default: { url: info.thumbnail?.thumbnails?.[0]?.url } }
                    }
                });
                if (videos.length >= 20) break;
            }
        }
        res.json({ items: videos });
    } catch (e) {
        console.error("❌ Error YouTube Search:", e);
        res.status(500).json({ items: [] });
    }
});

app.use(logger("dev"));
app.use((req, res, next) => {
    res.set("Cache-Control", "no-store, no-cache, must-revalidate");
    res.set("Pragma", "no-cache");
    res.set("Expires", "0");
    next();
});

app.use(express.static(path.join(process.cwd(), "dist")));
app.get(/.*/, (_, res) => {
    res.sendFile(path.join(process.cwd(), "dist", "index.html"));
});

initDatabase().then(() => {
    server.listen(port, () => console.log(`🚀 Server corriendo en puerto ${port}`));
}).catch(err => {
    console.error("❌ Falló la inicialización de la base de datos:", err);
    process.exit(1);
});
