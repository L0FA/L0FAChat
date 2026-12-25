// ============================================
// 🔐 AUTH MODULE - Cuentas con contraseña, sesiones, avatar
// Archivo: server/modules/auth.js
// ============================================
// autenticar() corre como middleware de Socket.io: si las credenciales no sirven, el socket ni se conecta
// (y el cliente no reintenta en bucle). Handshake aceptado:
//   { token }                                            → sesión guardada ("Recordar sesión")
//   { nombre, password, modo: "entrar" }                 → cuenta existente
//   { nombre, password, modo: "registro", claveAdmin? }  → cuenta nueva o reclamar un nombre de antes
// Los nombres de ADMINS solo se pueden registrar con ADMIN_CLAIM_KEY (variable del server).

import process from "node:process";
import { db } from "./database.js";
import {
    anotarFallo, bloqueado, crearSesion, esAdmin, hashear, igualesSeguro, limpiarFallos,
    nombreDeSesion, nombreValido, passwordValida, revocarOtras, revocarSesion, verificar,
} from "./cuentas.js";

const ADMIN_USERS = (process.env.ADMINS || "").split(",").map((a) => a.trim()).filter(Boolean);

const rechazar = (next, motivo) => {
    const error = new Error("acceso-rechazado");
    error.data = { motivo };
    next(error);
};

export async function autenticar(socket, next) {
    try {
        const a = socket.handshake.auth || {};

        if (a.token) {
            const nombre = await nombreDeSesion(a.token);
            if (!nombre) return rechazar(next, "sesion-vencida");
            socket.data.usuario = nombre;
            socket.data.token = a.token;
            return next();
        }

        const nombre = typeof a.nombre === "string" ? a.nombre.trim() : "";
        if (!nombreValido(nombre)) return rechazar(next, "nombre-invalido");
        if (!passwordValida(a.password)) return rechazar(next, "password-invalida");

        const ip = String(socket.handshake.headers["x-forwarded-for"] || "").split(",")[0].trim() || socket.handshake.address;
        const clave = `${ip}|${nombre.toLowerCase()}`;
        if (bloqueado(clave)) return rechazar(next, "demasiados-intentos");

        // "Santi" y "santi" son el mismo nombre: no se pueden tener dos cuentas que se confundan
        const { rows } = await db.execute({ sql: "SELECT nombre, hash FROM Usuarios WHERE lower(nombre) = lower(?)", args: [nombre] });
        const reclamado = rows.find((r) => r.hash);
        const existente = rows.find((r) => r.nombre === nombre) ?? rows[0];

        if (a.modo === "registro") {
            if (reclamado) return rechazar(next, "nombre-en-uso");
            if (esAdmin(nombre)) {
                const claveAdmin = process.env.ADMIN_CLAIM_KEY;
                if (!claveAdmin || claveAdmin.length < 8) return rechazar(next, "admin-sin-clave-configurada");
                if (!igualesSeguro(a.claveAdmin, claveAdmin)) {
                    anotarFallo(clave);
                    return rechazar(next, "requiere-clave-admin");
                }
            }
            const hash = await hashear(a.password);
            if (existente) {
                // Reclama un nombre de antes de las cuentas: conserva su historial de mensajes
                await db.execute({ sql: "UPDATE Usuarios SET hash = ? WHERE nombre = ?", args: [hash, existente.nombre] });
                socket.data.usuario = existente.nombre;
            } else {
                const avatar = typeof a.avatar === "string" && a.avatar.length < 300000 ? a.avatar : null;
                await db.execute({ sql: "INSERT INTO Usuarios (nombre, avatar, creado, hash) VALUES (?, ?, ?, ?)", args: [nombre, avatar, Date.now(), hash] });
                socket.data.usuario = nombre;
            }
        } else {
            if (!reclamado) return rechazar(next, existente ? "nombre-sin-reclamar" : "sin-cuenta");
            if (!(await verificar(a.password, reclamado.hash))) {
                anotarFallo(clave);
                return rechazar(next, "credenciales");
            }
            socket.data.usuario = reclamado.nombre;
        }

        limpiarFallos(clave);
        socket.data.token = await crearSesion(socket.data.usuario);
        socket.data.tokenNuevo = true;
        next();
    } catch (err) {
        console.error("❌ [AUTH] Error autenticando:", err);
        rechazar(next, "error-servidor");
    }
}

// Corre en "connection", con el nombre ya verificado por autenticar()
export async function setupAuth(io, socket, connectedUsers) {
    const user = socket.data.usuario;
    const { rows } = await db.execute({ sql: "SELECT avatar FROM Usuarios WHERE nombre = ?", args: [user] });
    connectedUsers.set(socket.id, { nombre: user, avatar: rows[0]?.avatar ?? null, sala: null });

    const isAdmin = ADMIN_USERS.some((a) => a.toLowerCase() === user.toLowerCase());
    console.log(`🔐 [AUTH] Login Exitoso: ${user} - Admin: ${isAdmin}`);
    // El token solo viaja cuando se acaba de crear (login con contraseña); el cliente lo guarda en lugar de la contraseña
    socket.emit("Login Exitoso", { user, avatar: rows[0]?.avatar ?? null, isAdmin, token: socket.data.tokenNuevo ? socket.data.token : undefined });

    const emitUserList = async () => {
        const nombres = [...connectedUsers.values()].map((u) => u.nombre);
        const avatarMap = {};
        if (nombres.length > 0) {
            const placeholders = nombres.map(() => "?").join(",");
            const results = await db.execute({ sql: `SELECT nombre, avatar FROM Usuarios WHERE nombre IN (${placeholders})`, args: nombres });
            results.rows.forEach((row) => { avatarMap[row.nombre] = row.avatar; });
        }
        const users = [...connectedUsers.values()].map((u) => ({ ...u, avatar: avatarMap[u.nombre] || u.avatar }));
        io.emit("Users Actualizados", { users, admins: ADMIN_USERS });
    };
    emitUserList();
    setTimeout(emitUserList, 500);

    socket.on("disconnect", () => {
        connectedUsers.delete(socket.id);
        emitUserList().catch(() => {});
    });

    socket.on("Actualizar Avatar", async ({ avatar } = {}, cb) => {
        const u = connectedUsers.get(socket.id);
        if (!u || typeof avatar !== "string" || avatar.length > 300000) return cb?.({ status: "error" });
        u.avatar = avatar;
        await db.execute({ sql: "UPDATE Usuarios SET avatar = ? WHERE nombre = ?", args: [avatar, u.nombre] });
        cb?.({ status: "ok", avatar });
    });

    // Cerrar sesión invalida el token en el server (no alcanza con borrarlo del navegador)
    socket.on("Cerrar Sesión", async (...args) => {
        const cb = args.find((x) => typeof x === "function");
        await revocarSesion(socket.data.token).catch(() => {});
        cb?.({ status: "ok" });
        socket.disconnect(true);
    });

    socket.on("Cambiar Contraseña", async ({ actual, nueva } = {}, cb) => {
        try {
            if (!passwordValida(nueva)) return cb?.({ status: "error", motivo: "password-invalida" });
            const { rows: r } = await db.execute({ sql: "SELECT hash FROM Usuarios WHERE nombre = ?", args: [user] });
            if (!(await verificar(String(actual ?? ""), r[0]?.hash))) return cb?.({ status: "error", motivo: "credenciales" });
            await db.execute({ sql: "UPDATE Usuarios SET hash = ? WHERE nombre = ?", args: [await hashear(nueva), user] });
            await revocarOtras(user, socket.data.token);
            cb?.({ status: "ok" });
        } catch {
            cb?.({ status: "error", motivo: "error-servidor" });
        }
    });
}

export default { setupAuth, autenticar };
