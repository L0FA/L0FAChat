// ============================================
// 🌌 TEMA OSCURO — cielo profundo
// ============================================
// Tres capas de estrellas a distinta distancia que se desplazan a distinta velocidad (paralaje),
// titilan, y cada tanto una estrella fugaz. Una nebulosa azul muy tenue le da profundidad.
import { quieto } from "./shader";

export function createDarkAnimation(canvas) {
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    let id = null, t = 0;

    const fondo = document.createElement("canvas");
    fondo.width = W;
    fondo.height = H;
    const f = fondo.getContext("2d");
    const cielo = f.createLinearGradient(0, 0, 0, H);
    cielo.addColorStop(0, "#070a14");
    cielo.addColorStop(1, "#0e1322");
    f.fillStyle = cielo;
    f.fillRect(0, 0, W, H);
    for (const [x, y, r, color] of [[0.22, 0.3, 0.55, "56, 120, 220"], [0.78, 0.72, 0.5, "90, 70, 200"]]) {
        const g = f.createRadialGradient(W * x, H * y, 0, W * x, H * y, Math.max(W, H) * r);
        g.addColorStop(0, `rgba(${color}, 0.09)`);
        g.addColorStop(1, `rgba(${color}, 0)`);
        f.fillStyle = g;
        f.fillRect(0, 0, W, H);
    }

    const densidad = (W * H) / 9000;
    const capas = [0.25, 0.55, 1].map((z) => ({
        z,
        estrellas: Array.from({ length: Math.round(densidad * (1.4 - z)) + 8 }, () => ({
            x: Math.random() * W,
            y: Math.random() * H,
            fase: Math.random() * Math.PI * 2,
            tono: Math.random() < 0.2 ? "200, 220, 255" : Math.random() < 0.1 ? "255, 230, 200" : "235, 240, 255",
        })),
    }));
    let fugaz = null;
    let proximaFugaz = 300 + Math.random() * 400;

    const cuadro = () => {
        t += 1;
        ctx.drawImage(fondo, 0, 0);
        for (const { z, estrellas } of capas) {
            for (const s of estrellas) {
                s.x -= 0.04 + z * 0.12;
                if (s.x < -2) s.x = W + 2;
                const brillo = 0.35 + z * 0.4 + Math.sin(t * 0.03 + s.fase) * 0.25;
                ctx.fillStyle = `rgba(${s.tono}, ${Math.max(0.05, brillo)})`;
                const r = 0.5 + z * 1.1;
                ctx.fillRect(s.x, s.y, r, r);
            }
        }
        if (!fugaz && --proximaFugaz <= 0) {
            fugaz = { x: Math.random() * W * 0.7 + W * 0.3, y: Math.random() * H * 0.4, vida: 1 };
            proximaFugaz = 500 + Math.random() * 600;
        }
        if (fugaz) {
            const largo = 90;
            const g = ctx.createLinearGradient(fugaz.x, fugaz.y, fugaz.x + largo, fugaz.y - largo * 0.45);
            g.addColorStop(0, `rgba(220, 235, 255, ${0.8 * fugaz.vida})`);
            g.addColorStop(1, "rgba(220, 235, 255, 0)");
            ctx.strokeStyle = g;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(fugaz.x, fugaz.y);
            ctx.lineTo(fugaz.x + largo, fugaz.y - largo * 0.45);
            ctx.stroke();
            fugaz.x -= 9;
            fugaz.y += 4;
            fugaz.vida -= 0.02;
            if (fugaz.vida <= 0) fugaz = null;
        }
        if (!quieto()) id = requestAnimationFrame(cuadro);
    };
    cuadro();

    return { stop: () => cancelAnimationFrame(id) };
}
