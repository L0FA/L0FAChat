// ============================================
// 🌊 TEMA OCÉANO — arrecife bajo el agua
// ============================================
// Rayos de sol que entran desde la superficie, rocas y corales en el fondo, algas que se mecen con la
// corriente en dos profundidades, un cardumen lejano que se mueve en grupo, algunos peces cerca y
// burbujas. Lo lejano se ve más chico, más azul y más tenue, como en el agua de verdad.
import { quieto } from "./shader";

const azar = (min, max) => min + Math.random() * (max - min);

// Pez de perfil mirando a +x: cuerpo con degradé (lomo oscuro, panza clara), aleta dorsal y cola que se mueve
function pez(ctx, x, y, largo, dir, fase, lomo, panza, alfa) {
    const L = largo, A = largo * 0.36, cola = Math.sin(fase) * L * 0.1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    ctx.globalAlpha = alfa;
    const g = ctx.createLinearGradient(0, -A / 2, 0, A / 2);
    g.addColorStop(0, lomo);
    g.addColorStop(1, panza);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(L * 0.5, 0);
    ctx.quadraticCurveTo(L * 0.22, -A * 0.78, -L * 0.22, -A * 0.22);
    ctx.lineTo(-L * 0.36, cola * 0.3);
    ctx.lineTo(-L * 0.56, -A * 0.55 + cola);
    ctx.quadraticCurveTo(-L * 0.46, cola, -L * 0.56, A * 0.55 + cola);
    ctx.lineTo(-L * 0.36, cola * 0.3);
    ctx.lineTo(-L * 0.22, A * 0.22);
    ctx.quadraticCurveTo(L * 0.22, A * 0.72, L * 0.5, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(L * 0.12, -A * 0.4);
    ctx.quadraticCurveTo(-L * 0.04, -A * 0.85, -L * 0.2, -A * 0.26);
    ctx.fill();
    ctx.fillStyle = "rgba(0, 10, 20, 0.6)";
    ctx.beginPath();
    ctx.arc(L * 0.32, -A * 0.08, Math.max(0.8, L * 0.028), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

// Coral ramificado (abanico), dibujado una vez en el fondo
function coral(f, x, y, ang, largo, grosor, nivel, color) {
    const x2 = x + Math.cos(ang) * largo, y2 = y + Math.sin(ang) * largo;
    f.strokeStyle = color;
    f.lineWidth = grosor;
    f.beginPath();
    f.moveTo(x, y);
    f.lineTo(x2, y2);
    f.stroke();
    if (nivel === 0) return;
    for (const abrir of [-0.45, 0.45]) coral(f, x2, y2, ang + abrir + azar(-0.15, 0.15), largo * 0.72, grosor * 0.7, nivel - 1, color);
}

export function createOceanAnimation(canvas) {
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    const escala = Math.min(W, H) / 900;
    let id = null, t = 0;

    // Agua, rocas y corales, fijos
    const fondo = Object.assign(document.createElement("canvas"), { width: W, height: H });
    const f = fondo.getContext("2d");
    const agua = f.createLinearGradient(0, 0, 0, H);
    agua.addColorStop(0, "#0b5576");
    agua.addColorStop(0.45, "#05304d");
    agua.addColorStop(1, "#020d1b");
    f.fillStyle = agua;
    f.fillRect(0, 0, W, H);
    f.lineCap = "round";
    for (let i = 0; i < 7; i++) {
        const x = azar(0, W);
        coral(f, x, H * azar(0.93, 1), -Math.PI / 2 + azar(-0.3, 0.3), H * azar(0.05, 0.09), 5 * escala + 1, 4, `rgba(${["176, 80, 106", "200, 120, 80", "120, 90, 160"][i % 3]}, 0.55)`);
    }
    f.fillStyle = "#03121f";
    f.beginPath();
    f.moveTo(0, H);
    for (let x = 0; x <= W; x += W / 14) f.lineTo(x, H - azar(0.02, 0.08) * H);
    f.lineTo(W, H);
    f.fill();

    // Algas: cada una es una tira de segmentos que ondula más cuanto más arriba
    const algas = (cantidad, alto, color, grosor) =>
        Array.from({ length: cantidad }, () => ({ x: azar(0, W), alto: H * azar(alto * 0.6, alto), fase: azar(0, 6), color, grosor: grosor * escala + 1 }));
    const algasAtras = algas(Math.round(W / 70) + 6, 0.38, "rgba(20, 80, 70, 0.55)", 4);
    const algasFrente = algas(Math.round(W / 150) + 4, 0.5, "rgba(30, 110, 70, 0.95)", 7);
    const dibujarAlga = (a) => {
        const tramos = 14;
        let x = a.x, y = H;
        ctx.strokeStyle = ctx.fillStyle = a.color;
        for (let i = 1; i <= tramos; i++) {
            const k = i / tramos;
            const nx = a.x + Math.sin(t * 0.018 + a.fase + i * 0.35) * 18 * escala * k * (1 + k);
            const ny = H - a.alto * k;
            ctx.lineWidth = a.grosor * (1 - k * 0.7);
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(nx, ny);
            ctx.stroke();
            // Hojas alternadas a los costados
            if (i % 2 === 0 && i < tramos) {
                const lado = i % 4 === 0 ? 1 : -1;
                ctx.beginPath();
                ctx.ellipse(nx + lado * a.grosor * 1.6, ny, a.grosor * 1.8, a.grosor * 0.55, lado * 0.6, 0, Math.PI * 2);
                ctx.fill();
            }
            x = nx;
            y = ny;
        }
    };

    // Cardumen lejano: muchos peces chicos alrededor de un centro que recorre la pantalla
    const cardumen = { x: -W * 0.2, y: H * 0.35, dir: 1, peces: Array.from({ length: 16 }, () => ({ dx: azar(-90, 90), dy: azar(-40, 40), fase: azar(0, 6) })) };
    const especies = [
        ["#f2c14e", "#fde9b0"],
        ["#3a7bd5", "#a8d0ff"],
        ["#e8eef5", "#ffffff"],
        ["#ff8f5a", "#ffd6b8"],
    ];
    const nuevoPez = (x) => {
        const z = azar(0.4, 1);
        const [lomo, panza] = especies[Math.floor(Math.random() * especies.length)];
        const dir = Math.random() < 0.5 ? 1 : -1;
        return { z, lomo, panza, dir, x: x ?? (dir > 0 ? -60 : W + 60), y: azar(H * 0.15, H * 0.75), fase: azar(0, 6), v: azar(0.4, 0.9) };
    };
    const peces = Array.from({ length: Math.round(W / 250) + 3 }, () => nuevoPez(azar(0, W)));
    const burbujas = Array.from({ length: 26 }, () => ({ x: azar(0, W), y: azar(0, H), r: azar(1, 3.5) * escala + 0.5, v: azar(0.3, 0.8) }));

    const cuadro = () => {
        t += 1;
        ctx.drawImage(fondo, 0, 0);

        // Rayos de sol desde la superficie
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < 5; i++) {
            const x = W * (0.12 + i * 0.2) + Math.sin(t * 0.004 + i) * W * 0.04;
            const alfa = 0.06 + 0.04 * Math.sin(t * 0.01 + i * 1.7);
            const g = ctx.createLinearGradient(0, 0, 0, H * 0.85);
            g.addColorStop(0, `rgba(150, 220, 255, ${alfa})`);
            g.addColorStop(1, "rgba(150, 220, 255, 0)");
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.moveTo(x - W * 0.02, 0);
            ctx.lineTo(x + W * 0.03, 0);
            ctx.lineTo(x + W * 0.12, H * 0.85);
            ctx.lineTo(x - W * 0.05, H * 0.85);
            ctx.fill();
        }
        ctx.globalCompositeOperation = "source-over";

        algasAtras.forEach(dibujarAlga);

        cardumen.x += 0.45 * cardumen.dir;
        cardumen.y += Math.sin(t * 0.006) * 0.2;
        if (cardumen.x > W + 200 || cardumen.x < -200) {
            cardumen.dir *= -1;
            cardumen.y = azar(H * 0.2, H * 0.5);
        }
        for (const p of cardumen.peces) {
            p.fase += 0.18;
            pez(ctx, cardumen.x + p.dx + Math.sin(t * 0.02 + p.fase) * 6, cardumen.y + p.dy + Math.cos(t * 0.017 + p.fase) * 4, 14 * escala + 5, cardumen.dir, p.fase, "#4f86a8", "#9cc4dc", 0.45);
        }

        for (const b of burbujas) {
            b.y -= b.v;
            b.x += Math.sin(t * 0.03 + b.y * 0.02) * 0.2;
            if (b.y < -10) Object.assign(b, { y: H + 10, x: azar(0, W) });
            ctx.strokeStyle = "rgba(200, 235, 255, 0.35)";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
            ctx.stroke();
        }

        for (let i = 0; i < peces.length; i++) {
            const p = peces[i];
            p.x += p.v * p.z * 1.4 * p.dir;
            p.fase += 0.12 + p.v * 0.1;
            if (p.x > W + 80 || p.x < -80) peces[i] = nuevoPez();
            pez(ctx, p.x, p.y + Math.sin(t * 0.015 + p.fase * 0.1) * 6, (34 + p.z * 36) * escala + 8, p.dir, p.fase, p.lomo, p.panza, 0.35 + p.z * 0.55);
        }

        algasFrente.forEach(dibujarAlga);
        if (!quieto()) id = requestAnimationFrame(cuadro);
    };
    cuadro();

    return { stop: () => cancelAnimationFrame(id) };
}
