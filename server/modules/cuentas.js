// ============================================
// 🔑 CUENTAS — contraseñas, sesiones y freno a la fuerza bruta
// ============================================
// Contraseñas con scrypt (node:crypto, sin dependencias) en formato "scrypt$N$sal$hash".
// Sesiones: token aleatorio para el navegador; en la base solo se guarda su SHA-256, así una filtración
// de la base no sirve para entrar. Vencen a los 30 días.

import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import process from "node:process";
import { db } from "./database.js";

const scrypt = promisify(scryptCb);
const N = 16384;
const DIAS_SESION = 30;

export async function hashear(password) {
    const sal = randomBytes(16);
    const hash = await scrypt(password, sal, 64, { N });
    return `scrypt$${N}$${sal.toString("base64")}$${hash.toString("base64")}`;
}

export async function verificar(password, guardado) {
    if (typeof guardado !== "string" || !guardado.startsWith("scrypt$")) return false;
    const [, n, sal, hash] = guardado.split("$");
    const esperado = Buffer.from(hash, "base64");
    const calculado = await scrypt(password, Buffer.from(sal, "base64"), esperado.length, { N: Number(n) });
    return timingSafeEqual(calculado, esperado);
}

// Comparación de textos sin filtrar por tiempo cuánto coinciden (para la clave de admin)
export function igualesSeguro(a, b) {
    const x = Buffer.from(String(a ?? "")), y = Buffer.from(String(b ?? ""));
    return x.length === y.length && timingSafeEqual(x, y);
}

const sha = (t) => createHash("sha256").update(t).digest("hex");

export async function crearSesion(nombre) {
    const token = randomBytes(32).toString("base64url");
    const ahora = Date.now();
    await db.execute({
        sql: "INSERT INTO Sesiones (tokenHash, nombre, creado, expira) VALUES (?, ?, ?, ?)",
        args: [sha(token), nombre, ahora, ahora + DIAS_SESION * 864e5],
    });
    return token;
}

export async function nombreDeSesion(token) {
    if (typeof token !== "string" || token.length < 20 || token.length > 100) return null;
    const { rows } = await db.execute({ sql: "SELECT nombre, expira FROM Sesiones WHERE tokenHash = ?", args: [sha(token)] });
    if (!rows.length) return null;
    if (Number(rows[0].expira) < Date.now()) {
        await revocarSesion(token);
        return null;
    }
    return rows[0].nombre;
}

export async function revocarSesion(token) {
    if (typeof token !== "string") return;
    await db.execute({ sql: "DELETE FROM Sesiones WHERE tokenHash = ?", args: [sha(token)] });
}

// Al cambiar la contraseña se cierran las otras sesiones abiertas de esa cuenta
export async function revocarOtras(nombre, tokenActual) {
    await db.execute({ sql: "DELETE FROM Sesiones WHERE nombre = ? AND tokenHash != ?", args: [nombre, sha(tokenActual ?? "")] });
}

export const esAdmin = (nombre) =>
    (process.env.ADMINS || "").split(",").map((a) => a.trim().toLowerCase()).filter(Boolean).includes(String(nombre).toLowerCase());

export const nombreValido = (n) => typeof n === "string" && /^[\p{L}\p{N} _.-]{2,24}$/u.test(n.trim());
export const passwordValida = (p) => typeof p === "string" && p.length >= 8 && p.length <= 200;

// 5 fallos por (conexión, nombre) bloquean ese par 10 minutos. Por par y no solo por nombre,
// para que nadie pueda dejar afuera a otra persona fallando a propósito con su nombre.
const fallos = new Map();
const VENTANA = 10 * 60e3;
export function bloqueado(clave) {
    const f = fallos.get(clave);
    if (f && Date.now() - f.desde > VENTANA) fallos.delete(clave);
    return (fallos.get(clave)?.n ?? 0) >= 5;
}
export function anotarFallo(clave) {
    if (fallos.size > 5000) for (const [k, v] of fallos) if (Date.now() - v.desde > VENTANA) fallos.delete(k); // tope de memoria
    const f = fallos.get(clave);
    if (!f || Date.now() - f.desde > VENTANA) fallos.set(clave, { n: 1, desde: Date.now() });
    else f.n++;
}
export const limpiarFallos = (clave) => fallos.delete(clave);
