// ============================================
// 👾 TEMA RETRO — arcade de 8 bits
// ============================================
// Un espacio de videojuego viejo: estrellas pixeladas que bajan en tres velocidades, una luna
// pixelada con sombreado de tramado y líneas de barrido de monitor CRT. Todo alineado a una grilla
// de píxeles gruesos, sin suavizado. (Vaporwave queda con el sol y la grilla synthwave.)
import { quieto } from "./shader";

const PIXEL = 4;
const PALETA = ["255, 77, 125", "61, 242, 255", "255, 210, 63", "240, 240, 255"];

export function createRetroAnimation(canvas) {
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    let id = null, t = 0;
    const encajar = (v) => Math.round(v / PIXEL) * PIXEL;

    // Fondo, luna y barrido CRT, fijos
    const fondo = document.createElement("canvas");
    fondo.width = W;
    fondo.height = H;
    const f = fondo.getContext("2d");
    const cielo = f.createLinearGradient(0, 0, 0, H);
    cielo.addColorStop(0, "#0d0618");
    cielo.addColorStop(1, "#241031");
    f.fillStyle = cielo;
    f.fillRect(0, 0, W, H);

    const radio = Math.min(W, H) * 0.085;
    const cx = W * 0.8, cy = H * 0.2;
    for (let y = -radio; y <= radio; y += PIXEL) {
        for (let x = -radio; x <= radio; x += PIXEL) {
            const d = Math.hypot(x, y) / radio;
            if (d > 1) continue;
            // Sombra hacia abajo a la izquierda, con tramado (dithering) en el borde de luz
            const luz = (x + radio) / (2 * radio) * 0.6 + (radio - y) / (2 * radio) * 0.4;
            const tramado = ((x / PIXEL + y / PIXEL) & 1) === 0 ? 0.08 : -0.08;
            const v = luz + tramado;
            f.fillStyle = v > 0.62 ? "#ffd9e6" : v > 0.42 ? "#e07aa3" : "#7a2f62";
            f.fillRect(encajar(cx + x), encajar(cy + y), PIXEL, PIXEL);
        }
    }
    f.fillStyle = "rgba(0, 0, 0, 0.22)";
    for (let y = 0; y < H; y += 3) f.fillRect(0, y, W, 1);

    const estrellas = Array.from({ length: Math.round((W * H) / 7000) + 30 }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        capa: Math.floor(Math.random() * 3),
        color: PALETA[Math.floor(Math.random() * PALETA.length)],
        fase: Math.random() * 6,
    }));

    const cuadro = () => {
        t += 1;
        ctx.drawImage(fondo, 0, 0);
        for (const s of estrellas) {
            s.y += 0.25 + s.capa * 0.45;
            if (s.y > H) {
                s.y = -PIXEL;
                s.x = Math.random() * W;
            }
            const titila = Math.sin(t * 0.06 + s.fase) > 0.6 ? 0.35 : 0;
            ctx.fillStyle = `rgba(${s.color}, ${0.35 + s.capa * 0.22 - titila})`;
            const lado = s.capa === 2 ? PIXEL : PIXEL / 2;
            ctx.fillRect(encajar(s.x), encajar(s.y), lado, lado);
            // Las cercanas dejan una estela corta de dos píxeles
            if (s.capa === 2) {
                ctx.fillStyle = `rgba(${s.color}, 0.18)`;
                ctx.fillRect(encajar(s.x), encajar(s.y) - PIXEL * 2, lado, PIXEL * 2);
            }
        }
        if (!quieto()) id = requestAnimationFrame(cuadro);
    };
    cuadro();

    return { stop: () => cancelAnimationFrame(id) };
}
