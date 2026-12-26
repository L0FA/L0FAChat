// ============================================
// 🌆 TEMA CYBERPUNK — ciudad bajo la lluvia
// ============================================
// Dos líneas de edificios a contraluz de un horizonte magenta, con ventanas encendidas que parpadean,
// letreros de neón que laten y lluvia que cae en diagonal. La ciudad se dibuja una vez; por cuadro
// solo cambian la lluvia, los letreros y algunas ventanas.
import { quieto } from "./shader";

const azar = (min, max) => min + Math.random() * (max - min);

export function createCyberpunkAnimation(canvas) {
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    let id = null, t = 0;

    // Cielo y edificios del fondo, fijos
    const fondo = document.createElement("canvas");
    fondo.width = W;
    fondo.height = H;
    const f = fondo.getContext("2d");
    const cielo = f.createLinearGradient(0, 0, 0, H);
    cielo.addColorStop(0, "#0b0518");
    cielo.addColorStop(0.62, "#2a0c3f");
    cielo.addColorStop(0.8, "#5c1650");
    cielo.addColorStop(1, "#14061f");
    f.fillStyle = cielo;
    f.fillRect(0, 0, W, H);

    const edificios = (base, altoMax, color, conAntenas) => {
        const lista = [];
        for (let x = -20; x < W + 20; ) {
            const ancho = azar(40, 110);
            const alto = azar(altoMax * 0.35, altoMax);
            lista.push({ x, ancho, alto, top: base - alto });
            f.fillStyle = color;
            f.fillRect(x, base - alto, ancho, alto + H);
            if (conAntenas && Math.random() < 0.35) f.fillRect(x + ancho * 0.5, base - alto - azar(15, 45), 2, 45);
            x += ancho + azar(-6, 10);
        }
        return lista;
    };
    edificios(H * 0.82, H * 0.45, "#1d0b2e", true);
    const cercanos = edificios(H * 0.95, H * 0.55, "#0c0614", false);

    // Ventanas de los edificios cercanos (las que parpadean se eligen al azar en cada cuadro)
    const colores = ["255, 92, 190", "64, 230, 255", "255, 200, 90"];
    const ventanas = [];
    for (const e of cercanos) {
        for (let y = e.top + 12; y < H * 0.95 - 10; y += 14) {
            for (let x = e.x + 8; x < e.x + e.ancho - 10; x += 12) {
                if (Math.random() < 0.18) ventanas.push({ x, y, color: colores[Math.floor(Math.random() * 3)], on: Math.random() < 0.8 });
            }
        }
    }
    const letreros = cercanos.filter(() => Math.random() < 0.25).map((e) => ({
        x: e.x + azar(6, Math.max(8, e.ancho - 40)),
        y: e.top + azar(20, 60),
        ancho: azar(24, 40),
        color: colores[Math.floor(Math.random() * 2)],
        fase: Math.random() * 10,
    }));
    const gotas = Array.from({ length: Math.round((W * H) / 9000) + 60 }, () => ({ x: Math.random() * W, y: Math.random() * H, v: azar(9, 16), largo: azar(10, 22) }));

    const cuadro = () => {
        t += 1;
        ctx.drawImage(fondo, 0, 0);
        for (const v of ventanas) {
            if (Math.random() < 0.0008) v.on = !v.on;
            if (!v.on) continue;
            ctx.fillStyle = `rgba(${v.color}, 0.55)`;
            ctx.fillRect(v.x, v.y, 5, 7);
        }
        for (const l of letreros) {
            const pulso = 0.55 + Math.sin(t * 0.05 + l.fase) * 0.25 + (Math.random() < 0.01 ? -0.4 : 0);
            ctx.shadowColor = `rgba(${l.color}, 0.9)`;
            ctx.shadowBlur = 14;
            ctx.fillStyle = `rgba(${l.color}, ${pulso})`;
            ctx.fillRect(l.x, l.y, l.ancho, 4);
        }
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "rgba(170, 200, 255, 0.22)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (const g of gotas) {
            g.y += g.v;
            g.x -= g.v * 0.25;
            if (g.y > H) {
                g.y = -g.largo;
                g.x = Math.random() * W * 1.2;
            }
            ctx.moveTo(g.x, g.y);
            ctx.lineTo(g.x + g.largo * 0.25, g.y - g.largo);
        }
        ctx.stroke();
        if (!quieto()) id = requestAnimationFrame(cuadro);
    };
    cuadro();

    return { stop: () => cancelAnimationFrame(id) };
}
