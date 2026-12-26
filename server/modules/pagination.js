// ============================================
// 📄 PAGINATION MODULE - Load older messages
// Archivo: server/modules/pagination.js
// ============================================

import { db } from "./database.js";

const PAGE_SIZE = 20;

// Admin por ADMINS o marcado como admin en la sala de admins
async function esAdminDeSala(usuario) {
    if (!usuario) return false;
    const admins = (process.env.ADMINS || "").split(",").map(a => a.trim().toLowerCase()).filter(Boolean);
    if (admins.includes(usuario.nombre.toLowerCase())) return true;
    const { rows } = await db.execute({
        sql: "SELECT esAdmin FROM MiembrosSala WHERE salaId = ? AND usuario = ?",
        args: ["sala-admins-global", usuario.nombre]
    });
    return Number(rows[0]?.esAdmin) === 1;
}

export async function setupPagination(io, socket, connectedUsers) {
    // ---- CARGAR MENSAJES ANTERIORES ----
    socket.on("Cargar mensajes anteriores", async ({ beforeTimestamp, room } = {}, cb) => {
        if (!beforeTimestamp) { cb?.({ status: "error" }); return; }
        const user = connectedUsers.get(socket.id);
        const queryRoom = room || user?.sala || "sala-global";

        try {
            // Mismo control que "Cargar Mensajes Sala": antes se podía paginar el historial de admins sin serlo
            if (queryRoom === "sala-admins-global" && !(await esAdminDeSala(user))) return cb?.({ status: "error" });

            const results = await db.execute({
                sql: `SELECT * FROM Mensajes WHERE timestamp < ? AND room = ? ORDER BY timestamp DESC LIMIT ${PAGE_SIZE}`,
                args: [beforeTimestamp, queryRoom]
            });

            const rows = [...results.rows].reverse();

            // Los avatares y apodos ya no viajan en cada mensaje: el cliente pide el perfil de cada autor una vez
            const messagePayloads = rows.map(row => ({
                id: row.id,
                type: row.type || "text",
                content: row.content,
                timestamp: row.timestamp,
                user: row.user || "Invitado",
                replyToId: row.replyToId || null,
                replyToUser: row.replyToUser || null,
                edited: Number(row.edited) === 1,
                destructSeconds: row.destructSeconds || 0,
                room: row.room || null
            }));

            let hasMore = false;
            if (rows.length > 0) {
                const older = await db.execute({
                    sql: "SELECT 1 FROM Mensajes WHERE timestamp < ? AND room = ? LIMIT 1",
                    args: [rows[0].timestamp, queryRoom]
                });
                const countResult = await db.execute({
                    sql: "SELECT COUNT(*) as count FROM Mensajes WHERE room = ?",
                    args: [queryRoom]
                });
                const totalMessages = countResult.rows[0]?.count || 0;
                hasMore = older.rows.length > 0 && totalMessages > rows.length;
            }

            cb?.({ status: "ok", messages: messagePayloads, hasMore });
        } catch (e) {
            console.error("❌ ERROR PAGINACIÓN:", e);
            cb?.({ status: "error" });
        }
    });

    // ---- CARGAR MENSAJES POR SALA ----
    socket.on("Cargar Mensajes Sala", async ({ room }, _cb) => {
        const currentUser = connectedUsers.get(socket.id);
        const sala = room || "sala-global";

        try {
            if (sala === "sala-admins-global" && !(await esAdminDeSala(currentUser))) {
                console.log(`🚫 [SECURITY] Acceso denegado a historial admin para: ${currentUser?.nombre}`);
                return _cb?.({ status: "error", message: "Acceso denegado" });
            }
            if (!socket.rooms.has(sala)) socket.join(sala);

            const results = await db.execute({
                sql: `SELECT * FROM Mensajes WHERE room = ? ORDER BY timestamp DESC LIMIT ${PAGE_SIZE}`,
                args: [sala]
            });
            const rows = [...results.rows].reverse();

            const olderCheck = rows.length > 0
                ? await db.execute({ sql: "SELECT 1 FROM Mensajes WHERE timestamp < ? AND room = ? LIMIT 1", args: [rows[0].timestamp, sala] })
                : { rows: [] };

            const messages = rows.map(row => ({
                id: row.id,
                type: row.type || "text",
                content: row.content,
                timestamp: row.timestamp,
                user: row.user || "Invitado",
                replyToId: row.replyToId || null,
                replyToUser: row.replyToUser || null,
                replyToContent: row.replyToContent || null,
                edited: Number(row.edited) === 1,
                destructSeconds: row.destructSeconds || 0,
                room: row.room || null
            }));

            const hasMore = olderCheck.rows.length > 0;

            // 4. EMISIÓN EN LOTE (Single emit instead of N emits)
            socket.emit("historial total", { 
                room,
                messages, 
                hasMore, 
                pageSize: PAGE_SIZE 
            });

            // Callback de confirmación
            _cb?.({ status: "ok", count: messages.length });

        } catch (e) {
            console.error("❌ Error al cargar mensajes:", e);
            _cb?.({ status: "error" });
        }
    });
}

export default { setupPagination };