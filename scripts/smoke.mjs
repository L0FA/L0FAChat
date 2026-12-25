// Prueba de humo del servidor: lo levanta contra una SQLite temporal, conecta dos usuarios y verifica
// las reglas de seguridad de mensajes. Uso: npm run test:smoke (no toca la base de producción).
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createClient } from "@libsql/client";
import { io as conectar } from "socket.io-client";
import { formatearMensaje } from "../src/utils/formatearMensaje.js";

// 0. El texto de un mensaje no puede inyectar HTML (antes un <img onerror> corría en toda la sala)
{
    const ataque = formatearMensaje('<img src=x onerror="alert(1)"> "hola"', "ana");
    assert.ok(!ataque.includes("<img"), "debe escapar etiquetas");
    assert.ok(ataque.includes("&lt;img") && ataque.includes("&quot;"), "debe mostrarlas como texto");
    const link = formatearMensaje("mirá https://x.com/@beto?a=1&b=2 @ana", "ana");
    assert.ok(link.includes('href="https://x.com/@beto?a=1&amp;b=2"'), "la @ de la URL no debe romper el link");
    assert.ok(link.includes("<mark") && link.includes("@ana</mark>"), "debe resaltar la mención propia");
    assert.ok(!formatearMensaje("javascript:alert(1)", "ana").includes("<a"), "solo linkea http(s)");
}

const dir = mkdtempSync(join(tmpdir(), "l0fachat-"));
const DB_URL = `file:${join(dir, "test.db").replaceAll("\\", "/")}`;
const PORT = 3999;
const URL = `http://localhost:${PORT}`;
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

const server = spawn(process.execPath, ["server/index.js"], {
    env: { ...process.env, PORT, DB_URL, DB_TOKEN: "", GIPHY_API_KEY: "", TENOR_API_KEY: "", ADMINS: "" },
    stdio: ["ignore", "pipe", "inherit"],
});
await new Promise((ok, mal) => {
    server.stdout.on("data", (d) => d.toString().includes("Server corriendo") && ok());
    server.on("exit", (c) => mal(new Error(`el server terminó con código ${c}`)));
});

const usuario = (nombre) =>
    new Promise((ok) => {
        const s = conectar(URL, { auth: { NombreUsuario: nombre }, transports: ["websocket"] });
        s.on("Login Exitoso", () => ok(s));
    });
const enviar = (s, payload) => new Promise((ok) => s.emit("Mensaje en Chat", { room: "sala-global", ...payload }, ok));
const db = createClient({ url: DB_URL });
const existe = async (id) => (await db.execute({ sql: "SELECT 1 FROM Mensajes WHERE id = ?", args: [id] })).rows.length > 0;

try {
    const ana = await usuario("ana");
    const beto = await usuario("beto");
    await enviar(beto, { content: "hola" }); // beto entra a la sala

    // 1. "Mensaje Visto" no borra mensajes sin autodestrucción, aunque el cliente mande segundos
    const { id: normal } = await enviar(ana, { content: "mensaje normal" });
    await esperar(300);
    beto.emit("Mensaje Visto", { messageId: normal, seconds: 1 });
    await esperar(1500);
    assert.equal(await existe(normal), true, "un mensaje normal no debe autodestruirse");

    // 2. Un mensaje con destructSeconds sí se borra y la sala recibe el aviso
    const { id: efimero } = await enviar(ana, { content: "efímero", destructSeconds: 1 });
    await esperar(300);
    const aviso = new Promise((ok) => beto.on("Mensaje Autodestruido", ({ messageId }) => messageId === efimero && ok()));
    beto.emit("Mensaje Visto", { messageId: efimero });
    await Promise.race([aviso, esperar(3000).then(() => assert.fail("no llegó 'Mensaje Autodestruido'"))]);
    assert.equal(await existe(efimero), false, "el mensaje efímero debe borrarse");

    // 3. Borrar un mensaje ajeno falla y no se avisa a la sala
    let avisoFalso = false;
    ana.on("Mensaje Eliminado", ({ messageId }) => messageId === normal && (avisoFalso = true));
    const res = await new Promise((ok) => beto.emit("Eliminar Mensaje", { messageId: normal, room: "sala-global" }, ok));
    await esperar(300);
    assert.equal(res.status, "error");
    assert.equal(avisoFalso, false, "no debe avisar un borrado que no ocurrió");
    assert.equal(await existe(normal), true);

    // 4. Sin claves de GIFs, el endpoint responde vacío en vez de fallar
    const gifs = await (await fetch(`${URL}/api/giphy/trending`)).json();
    assert.deepEqual(gifs, { data: [] });

    ana.close();
    beto.close();
    console.log("smoke: ok (5 verificaciones)");
} finally {
    db.close();
    const cerrado = new Promise((ok) => server.once("exit", ok));
    server.kill();
    await cerrado; // en Windows el archivo de la base queda tomado hasta que el proceso termina
    try {
        rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    } catch {
        // shortcut: en Windows el .db puede seguir bloqueado un instante; es un directorio temporal del sistema
    }
}
