// ============================================
// 🪪 PERFILES - apodo, estado, bio, avatar y qué ve cada uno
// ============================================
// El nombre es la cuenta y no cambia; el apodo es lo que muestran los mensajes. Cada campo opcional
// tiene su interruptor de privacidad: lo oculto no sale del server.

import { db } from "./database.js";

const LIMITES = { apodo: 32, estado: 80, bio: 280 };
const PRIVACIDAD_DEFECTO = { apodo: true, estado: true, bio: true, creado: true };
const COLUMNAS = "nombre, avatar, creado, apodo, estado, bio, privacidad";
// Foto (data URL de imagen; el cliente la achica a 256 px) o un emoji (los compuestos ocupan varias unidades)
const AVATAR_VALIDO = /^(data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+|[^\s<>]{1,32})$/;

export const avatarValido = (v) => typeof v === "string" && v.length <= 300000 && AVATAR_VALIDO.test(v);

export function leerPrivacidad(texto) {
    try {
        return { ...PRIVACIDAD_DEFECTO, ...JSON.parse(texto || "{}") };
    } catch {
        return { ...PRIVACIDAD_DEFECTO };
    }
}

// Lo que ven los demás
export function perfilPublico(row) {
    const p = leerPrivacidad(row.privacidad);
    return {
        nombre: row.nombre,
        avatar: row.avatar ?? null,
        apodo: p.apodo ? row.apodo ?? null : null,
        estado: p.estado ? row.estado ?? null : null,
        bio: p.bio ? row.bio ?? null : null,
        creado: p.creado ? row.creado ?? null : null,
    };
}

export async function perfilesPublicos(nombres) {
    if (nombres.length === 0) return [];
    const { rows } = await db.execute({
        sql: `SELECT ${COLUMNAS} FROM Usuarios WHERE nombre IN (${nombres.map(() => "?").join(",")})`,
        args: nombres,
    });
    return rows.map(perfilPublico);
}

// Una línea (la bio admite saltos), sin caracteres de control; vacío = null
export function limpiarTexto(valor, max, multilinea = false) {
    if (valor == null) return null;
    if (typeof valor !== "string") throw new Error("invalido");
    const control = multilinea ? /[\u0000-\u0009\u000B-\u001F\u007F]/g : /[\u0000-\u001F\u007F]/g; // eslint-disable-line no-control-regex
    const texto = valor.replace(control, "").trim();
    if ([...texto].length > max) throw new Error("muy-largo");
    return texto || null;
}

// Valida y normaliza lo que manda el cliente; devuelve solo columnas conocidas
export function normalizarCambios(datos) {
    const cambios = {};
    for (const [campo, max] of Object.entries(LIMITES)) {
        if (campo in datos) cambios[campo] = limpiarTexto(datos[campo], max, campo === "bio");
    }
    if ("avatar" in datos) {
        if (!avatarValido(datos.avatar)) throw new Error("avatar-invalido");
        cambios.avatar = datos.avatar;
    }
    if ("privacidad" in datos) {
        const p = datos.privacidad;
        if (!p || typeof p !== "object") throw new Error("invalido");
        cambios.privacidad = JSON.stringify(Object.fromEntries(Object.keys(PRIVACIDAD_DEFECTO).map((k) => [k, p[k] !== false])));
    }
    return cambios;
}

export function setupPerfiles(io, socket, connectedUsers) {
    const yo = socket.data.usuario;

    // Perfiles públicos de varios usuarios (autores de mensajes, conectados)
    socket.on("Perfiles", async ({ nombres } = {}, cb) => {
        if (!Array.isArray(nombres)) return cb?.({ status: "error" });
        const lista = [...new Set(nombres.filter((n) => typeof n === "string" && n.length <= 64))].slice(0, 100);
        try {
            cb?.({ status: "ok", perfiles: await perfilesPublicos(lista) });
        } catch {
            cb?.({ status: "error" });
        }
    });

    // El propio perfil completo, con lo oculto y la privacidad, para editarlo
    socket.on("Mi Perfil", async (cb) => {
        try {
            const { rows } = await db.execute({ sql: `SELECT ${COLUMNAS} FROM Usuarios WHERE nombre = ?`, args: [yo] });
            const r = rows[0];
            if (!r) return cb?.({ status: "error" });
            cb?.({
                status: "ok",
                perfil: { nombre: r.nombre, avatar: r.avatar ?? null, apodo: r.apodo ?? null, estado: r.estado ?? null, bio: r.bio ?? null, creado: r.creado ?? null, privacidad: leerPrivacidad(r.privacidad) },
            });
        } catch {
            cb?.({ status: "error" });
        }
    });

    socket.on("Actualizar Perfil", async (datos, cb) => {
        try {
            const cambios = normalizarCambios(datos && typeof datos === "object" ? datos : {});
            const columnas = Object.keys(cambios);
            if (columnas.length > 0) {
                await db.execute({
                    sql: `UPDATE Usuarios SET ${columnas.map((c) => `${c} = ?`).join(", ")} WHERE nombre = ?`,
                    args: [...columnas.map((c) => cambios[c]), yo],
                });
            }
            if (cambios.avatar) for (const u of connectedUsers.values()) if (u.nombre === yo) u.avatar = cambios.avatar;
            const [publico] = await perfilesPublicos([yo]);
            io.emit("Perfil Actualizado", publico);
            cb?.({ status: "ok", perfil: publico });
        } catch (e) {
            cb?.({ status: "error", motivo: ["muy-largo", "avatar-invalido"].includes(e.message) ? e.message : "invalido" });
        }
    });
}
