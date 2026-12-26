// ============================================
// 🌲 TEMA BOSQUE — bosque de noche
// ============================================
// Tres filas de pinos recortados contra un cielo verde azulado con luna, bancos de niebla que se
// deslizan entre las filas y luciérnagas que deambulan y laten. Pinos y cielo se dibujan una vez.
import { quieto } from "./shader";

const azar = (min, max) => min + Math.random() * (max - min);

function pino(f, x, base, alto, color) {
    const ancho = alto * 0.42;
    f.fillStyle = color;
    f.beginPath();
    // Tres pisos de ramas, cada uno un poco más angosto que el de abajo
    for (let i = 0; i < 3; i++) {
        const arriba = base - alto * (0.38 + i * 0.27);
        const abajo = base - alto * (i * 0.27);
        const a = ancho * (1 - i * 0.24);
        f.moveTo(x, arriba - alto * 0.12);
        f.lineTo(x + a / 2, abajo);
        f.lineTo(x - a / 2, abajo);
        f.closePath();
    }
    f.fill();
    f.fillRect(x - alto * 0.02, base - alto * 0.05, alto * 0.04, alto * 0.08);
}

export function createForestAnimation(canvas) {
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    let id = null, t = 0;

    const capa = () => {
        const c = document.createElement("canvas");
        c.width = W;
        c.height = H;
        return c;
    };
    const cielo = capa();
    const f = cielo.getContext("2d");
    const g = f.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#04100d");
    g.addColorStop(0.6, "#0a2420");
    g.addColorStop(1, "#06140f");
    f.fillStyle = g;
    f.fillRect(0, 0, W, H);
    const halo = f.createRadialGradient(W * 0.74, H * 0.18, 0, W * 0.74, H * 0.18, Math.min(W, H) * 0.35);
    halo.addColorStop(0, "rgba(210, 240, 225, 0.22)");
    halo.addColorStop(1, "rgba(210, 240, 225, 0)");
    f.fillStyle = halo;
    f.fillRect(0, 0, W, H);
    f.fillStyle = "rgba(225, 245, 235, 0.85)";
    f.beginPath();
    f.arc(W * 0.74, H * 0.18, Math.min(W, H) * 0.035, 0, Math.PI * 2);
    f.fill();

    // Filas de pinos: lejana (más clara, chica) a cercana (casi negra, grande)
    const filas = [
        { base: H * 0.78, alto: [H * 0.18, H * 0.3], color: "#0b2721", paso: [18, 34] },
        { base: H * 0.9, alto: [H * 0.26, H * 0.42], color: "#09221b", paso: [26, 48] },
        { base: H * 1.02, alto: [H * 0.38, H * 0.6], color: "#030c09", paso: [40, 80] },
    ].map((fila) => {
        const c = capa();
        const fc = c.getContext("2d");
        for (let x = -30; x < W + 30; x += azar(...fila.paso)) pino(fc, x, fila.base + azar(-8, 8), azar(...fila.alto), fila.color);
        fc.fillStyle = fila.color;
        fc.fillRect(0, fila.base, W, H);
        return c;
    });

    // Luciérnaga: un brillo pre-dibujado que se estampa con distinta opacidad
    const brillo = document.createElement("canvas");
    brillo.width = brillo.height = 24;
    const b = brillo.getContext("2d");
    const gb = b.createRadialGradient(12, 12, 0, 12, 12, 12);
    gb.addColorStop(0, "rgba(220, 255, 150, 1)");
    gb.addColorStop(0.25, "rgba(170, 255, 120, 0.55)");
    gb.addColorStop(1, "rgba(120, 255, 100, 0)");
    b.fillStyle = gb;
    b.fillRect(0, 0, 24, 24);
    const luciernagas = Array.from({ length: Math.round((W * H) / 40000) + 14 }, () => ({
        x: Math.random() * W,
        y: azar(H * 0.45, H),
        fase: Math.random() * 10,
        vel: azar(0.2, 0.5),
    }));

    const niebla = (y, alfa, velocidad) => {
        const desplazar = (t * velocidad) % (W * 2);
        for (let i = -1; i < 2; i++) {
            const x = i * W * 2 - desplazar + W;
            const gn = ctx.createRadialGradient(x, y, 0, x, y, W * 0.9);
            gn.addColorStop(0, `rgba(170, 210, 195, ${alfa})`);
            gn.addColorStop(1, "rgba(170, 210, 195, 0)");
            ctx.fillStyle = gn;
            ctx.fillRect(0, y - H * 0.2, W, H * 0.4);
        }
    };

    const cuadro = () => {
        t += 1;
        ctx.drawImage(cielo, 0, 0);
        ctx.drawImage(filas[0], 0, 0);
        niebla(H * 0.78, 0.07, 0.25);
        ctx.drawImage(filas[1], 0, 0);
        niebla(H * 0.9, 0.08, 0.4);
        for (const l of luciernagas) {
            l.x += Math.sin(t * 0.01 * l.vel + l.fase) * 0.6;
            l.y += Math.cos(t * 0.013 * l.vel + l.fase * 1.3) * 0.4;
            const pulso = Math.max(0, Math.sin(t * 0.04 + l.fase));
            ctx.globalAlpha = 0.15 + pulso * 0.85;
            ctx.drawImage(brillo, l.x - 12, l.y - 12);
        }
        ctx.globalAlpha = 1;
        ctx.drawImage(filas[2], 0, 0);
        if (!quieto()) id = requestAnimationFrame(cuadro);
    };
    cuadro();

    return { stop: () => cancelAnimationFrame(id) };
}
