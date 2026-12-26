// ============================================
// 🎵 MUSIC MODULE - Songs sync and management
// Archivo: server/modules/music.js
// ============================================

import { db } from "./database.js";

const generateId = () => `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

export async function setupMusic(io, socket, connectedUsers) {
    // Inicialización: Enviar lista actual al conectar
    try {
        const result = await db.execute("SELECT * FROM Canciones ORDER BY timestamp ASC");
        socket.emit("Lista Música Actualizada", result.rows);
    } catch (e) {
        console.error("❌ Error enviando lista inicial:", e);
    }

    // ---- OBTENER COLA COMPLETA ----
    socket.on("Cargar Cola Música", async (cb) => {
        try {
            const result = await db.execute("SELECT * FROM Canciones ORDER BY timestamp ASC");
            cb?.({ status: "ok", canciones: result.rows });
        } catch {
            cb?.({ status: "error" });
        }
    });

    // ---- SUBIR CANCIÓN ----
    socket.on("Subir Canción", async (payload, cb) => {
        const user = connectedUsers.get(socket.id);
        if (!user) return;

        const { titulo, artista, tipo, contenido, portada } = payload || {};
        // Spotify solo como link de open.spotify.com: el cliente lo carga en el reproductor embebido de Spotify
        if (!["youtube", "audio", "url", "spotify"].includes(tipo) || typeof contenido !== "string" || !titulo) return cb?.({ status: "error" });
        if (tipo === "spotify" && !/^https:\/\/open\.spotify\.com\//.test(contenido)) return cb?.({ status: "error" });
        const id = generateId();
        const timestamp = Date.now();

        try {
            await db.execute({
                sql: "INSERT INTO Canciones (id, titulo, artista, tipo, contenido, portada, usuario, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                args: [id, titulo, artista || "Desconocido", tipo, contenido, portada || null, user.nombre, timestamp]
            });

            const cancion = { id, titulo, artista, tipo, contenido, portada, usuario: user.nombre, timestamp };
            io.emit("Canción Agregada", cancion);
            cb?.({ status: "ok" });
        } catch {
            cb?.({ status: "error" });
        }
    });

    // ---- ELIMINAR CANCIÓN ----
    socket.on("Eliminar Canción", async ({ cancionId }, cb) => {
        try {
            await db.execute({
                sql: "DELETE FROM Canciones WHERE id = ?",
                args: [cancionId]
            });

            io.emit("Canción Eliminada", { cancionId });
            cb?.({ status: "ok" });
        } catch {
            cb?.({ status: "error" });
        }
    });

    // ---- SYNC MÚSICA APP ----
    socket.on("Sync Música App", (payload) => {
        socket.broadcast.emit("Sync Música App", payload);
    });

    // ---- MÚSICA COMPARTIDA ----
    socket.on("Música Compartida", (payload) => {
        socket.broadcast.emit("Música Compartida", payload);
    });

    // ---- SINCRONIZAR MÚSICA ----
    socket.on("Sincronizar Música", (payload) => {
        socket.broadcast.emit("Sincronizar Música", payload);
    });
}

export default { setupMusic };