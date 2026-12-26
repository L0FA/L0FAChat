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
    env: { ...process.env, PORT, DB_URL, DB_TOKEN: "", GIPHY_API_KEY: "", TENOR_API_KEY: "", ADMINS: "jefa", ADMIN_CLAIM_KEY: "clave-de-prueba-123" },
    stdio: ["ignore", "pipe", "inherit"],
});
await new Promise((ok, mal) => {
    server.stdout.on("data", (d) => d.toString().includes("Server corriendo") && ok());
    server.on("exit", (c) => mal(new Error(`el server terminó con código ${c}`)));
});

// Conecta con las credenciales dadas: resuelve { socket, login } si entra, o { motivo } si el server lo rechaza
const conectarCon = (auth) =>
    new Promise((ok) => {
        const s = conectar(URL, { auth, transports: ["websocket"], reconnection: false });
        s.on("Login Exitoso", (login) => ok({ socket: s, login }));
        s.on("connect_error", (e) => { s.close(); ok({ motivo: e.data?.motivo ?? e.message }); });
    });
const PASS = "contraseña-segura";
const usuario = async (nombre) => {
    const r = await conectarCon({ nombre, password: PASS, modo: "registro" });
    assert.ok(r.socket, `no pudo registrar a ${nombre}: ${r.motivo}`);
    return r.socket;
};const enviar = (s, payload) => new Promise((ok) => s.emit("Mensaje en Chat", { room: "sala-global", ...payload }, ok));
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

    // 5. Cuentas: el registro devuelve un token que sirve para volver a entrar sin contraseña
    const reg = await conectarCon({ nombre: "cami", password: PASS, modo: "registro" });
    assert.ok(reg.login?.token, "el registro debe devolver un token de sesión");
    const porToken = await conectarCon({ token: reg.login.token });
    assert.equal(porToken.login?.user, "cami", "el token debe identificar a la cuenta");
    assert.equal(porToken.login?.token, undefined, "con token no se emite uno nuevo");
    reg.socket.close(); porToken.socket.close();
    assert.equal((await conectarCon({ nombre: "CAMI", password: PASS, modo: "registro" })).motivo, "nombre-en-uso", "mayúsculas no hacen otra cuenta");
    assert.equal((await conectarCon({ nombre: "cami", password: "otra-cosa-123", modo: "entrar" })).motivo, "credenciales");
    assert.equal((await conectarCon({ nombre: "nadie", password: PASS, modo: "entrar" })).motivo, "sin-cuenta");
    assert.equal((await conectarCon({})).motivo, "nombre-invalido", "sin credenciales no se conecta");
    assert.equal((await conectarCon({ token: "x".repeat(43) })).motivo, "sesion-vencida");
    for (let i = 0; i < 4; i++) await conectarCon({ nombre: "cami", password: "mal-" + i + "-xxxx", modo: "entrar" });
    assert.equal((await conectarCon({ nombre: "cami", password: PASS, modo: "entrar" })).motivo, "demasiados-intentos", "5 fallos bloquean");
    // Nombre de admin: solo con ADMIN_CLAIM_KEY
    assert.equal((await conectarCon({ nombre: "Jefa", password: PASS, modo: "registro" })).motivo, "requiere-clave-admin");
    const jefa = await conectarCon({ nombre: "Jefa", password: PASS, modo: "registro", claveAdmin: "clave-de-prueba-123" });
    assert.equal(jefa.login?.isAdmin, true, "con la clave se crea la cuenta admin");
    jefa.socket.close();

    // 7. Perfil: apodo y estado se guardan; lo oculto no les llega a los demás; los límites se respetan
    const pedir = (s, evento, datos) => new Promise((ok) => (datos === undefined ? s.emit(evento, ok) : s.emit(evento, datos, ok)));
    const cambioVisto = new Promise((ok) => beto.on("Perfil Actualizado", (p) => p.nombre === "ana" && ok(p)));
    const guardado = await pedir(ana, "Actualizar Perfil", { apodo: "  Anita  ", estado: "🎧 Escuchando", bio: "secreta", avatar: "🦊", privacidad: { bio: false } });
    assert.equal(guardado.status, "ok");
    assert.equal(guardado.perfil.apodo, "Anita", "el apodo se guarda sin espacios de más");
    assert.equal(guardado.perfil.bio, null, "la bio oculta no sale del server");
    assert.equal((await cambioVisto).estado, "🎧 Escuchando", "los demás reciben el cambio en vivo");
    const [vista] = (await pedir(beto, "Perfiles", { nombres: ["ana"] })).perfiles;
    assert.equal(vista.bio, null);
    assert.equal(vista.avatar, "🦊");
    const propio = await pedir(ana, "Mi Perfil");
    assert.equal(propio.perfil.bio, "secreta", "el dueño sí ve lo que ocultó");
    assert.equal(propio.perfil.privacidad.bio, false);
    assert.equal((await pedir(ana, "Actualizar Perfil", { apodo: "x".repeat(33) })).motivo, "muy-largo");
    assert.equal((await pedir(ana, "Actualizar Perfil", { avatar: "<script>" })).motivo, "avatar-invalido");
    // 8. El historial de la sala de admins no se puede paginar sin ser admin
    const admins = await pedir(beto, "Cargar mensajes anteriores", { beforeTimestamp: Date.now(), room: "sala-admins-global" });
    assert.equal(admins.status, "error", "un no-admin no lee la sala de admins");

    // 4. Sin claves de GIFs, el endpoint responde vacío en vez de fallar
    const gifs = await (await fetch(`${URL}/api/giphy/trending`)).json();
    assert.deepEqual(gifs, { data: [] });

    ana.close();
    beto.close();
    console.log("smoke: ok (8 grupos de verificaciones)");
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
