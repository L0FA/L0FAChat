// ============================================
// 🌅 TEMA VAPORWAVE — atardecer synthwave
// ============================================
// Cielo del violeta al rosa, estrellas, un sol con degradé cuyas franjas bajan despacio, dos filas de
// montañas con la cresta en neón, palmeras a contraluz y un piso cuadriculado que avanza hacia vos,
// con el reflejo del sol. Lo fijo (cielo, montañas, palmeras) se dibuja una vez.
import { quieto } from "./shader";

const azar = (min, max) => min + Math.random() * (max - min);

function palmera(f, x, base, alto, lado) {
    const topX = x + lado * alto * 0.22, topY = base - alto;
    f.strokeStyle = f.fillStyle = "#14031f";
    f.lineCap = "round";
    f.lineWidth = alto * 0.045;
    f.beginPath();
    f.moveTo(x, base);
    f.quadraticCurveTo(x + lado * alto * 0.02, base - alto * 0.6, topX, topY);
    f.stroke();
    // Hojas: una nervadura curva y, a lo largo, hojitas que caen
    for (const grados of [-172, -148, -122, -96, -70, -44, -16, 8, -190]) {
        const ang = (grados * Math.PI) / 180;
        const largo = alto * azar(0.36, 0.46);
        const ex = topX + Math.cos(ang) * largo, ey = topY + Math.sin(ang) * largo * 0.5 + largo * 0.42;
        const cx = topX + Math.cos(ang) * largo * 0.55, cy = topY + Math.sin(ang) * largo * 0.6 - largo * 0.08;
        // La hoja es una figura rellena que se afina en la punta, con el borde de abajo dentado
        const arriba = [], abajo = [];
        for (let i = 0; i <= 16; i++) {
            const s = i / 16, u = 1 - s;
            const px = u * u * topX + 2 * u * s * cx + s * s * ex, py = u * u * topY + 2 * u * s * cy + s * s * ey;
            const tx = 2 * u * (cx - topX) + 2 * s * (ex - cx), ty = 2 * u * (cy - topY) + 2 * s * (ey - cy);
            const n = Math.hypot(tx, ty) || 1;
            const ancho = alto * 0.05 * Math.pow(Math.sin(Math.PI * Math.min(s * 1.15, 1)), 0.7);
            const diente = i % 2 ? 1.9 : 0.6;
            arriba.push([px - (ty / n) * ancho * 0.45, py + (tx / n) * ancho * 0.45]);
            abajo.push([px + (ty / n) * ancho * diente, py - (tx / n) * ancho * diente]);
        }
        f.beginPath();
        [...arriba, ...abajo.reverse()].forEach(([x, y], i) => (i ? f.lineTo(x, y) : f.moveTo(x, y)));
        f.fill();
    }
}

export function createVaporwaveAnimation(ctx, canvas) {
    const W = canvas.width, H = canvas.height;
    const horizonte = H * 0.62;
    const escala = Math.min(W, H) / 900;
    let id = null, t = 0;
    const capa = () => Object.assign(document.createElement("canvas"), { width: W, height: H });

    const cielo = ctx.createLinearGradient(0, 0, 0, horizonte);
    cielo.addColorStop(0, "#0b0322");
    cielo.addColorStop(0.5, "#3a0d5c");
    cielo.addColorStop(0.85, "#a3237a");
    cielo.addColorStop(1, "#ff5fa2");

    const fondo = capa();
    const fc = fondo.getContext("2d");
    fc.fillStyle = cielo;
    fc.fillRect(0, 0, W, horizonte);
    const sol = { x: W / 2, r: Math.min(W, H) * 0.2 };
    sol.y = horizonte - sol.r * 0.45;
    const halo = fc.createRadialGradient(sol.x, sol.y, sol.r * 0.6, sol.x, sol.y, sol.r * 2.6);
    halo.addColorStop(0, "rgba(255, 110, 170, 0.35)");
    halo.addColorStop(1, "rgba(255, 110, 170, 0)");
    fc.fillStyle = halo;
    fc.fillRect(0, 0, W, horizonte);
    const piso = fc.createLinearGradient(0, horizonte, 0, H);
    piso.addColorStop(0, "#2b0640");
    piso.addColorStop(1, "#0d0118");
    fc.fillStyle = piso;
    fc.fillRect(0, horizonte, W, H - horizonte);

    const montanas = capa();
    const mc = montanas.getContext("2d");
    for (const [alto, relleno, cresta, puntos] of [[H * 0.2, "#2a0b45", "61, 242, 255", 9], [H * 0.12, "#170428", "255, 79, 196", 13]]) {
        const cima = [];
        // Valle en el centro: el sol se asienta entre las montañas en lugar de quedar cortado por una cresta
        for (let i = 0; i <= puntos; i++) {
            const x = i / puntos;
            const lejos = Math.min(1, Math.abs(x - 0.5) * 2.4);
            cima.push([x * W, horizonte - alto * (0.06 + 0.94 * Math.pow(lejos, 1.3)) * azar(0.65, 1)]);
        }
        mc.fillStyle = relleno;
        mc.beginPath();
        mc.moveTo(0, horizonte);
        for (const [x, y] of cima) mc.lineTo(x, y);
        mc.lineTo(W, horizonte);
        mc.fill();
        for (const [ancho, alfa] of [[6, 0.15], [1.5, 0.85]]) {
            mc.strokeStyle = `rgba(${cresta}, ${alfa})`;
            mc.lineWidth = ancho * escala + 0.5;
            mc.beginPath();
            cima.forEach(([x, y], i) => (i ? mc.lineTo(x, y) : mc.moveTo(x, y)));
            mc.stroke();
        }
    }

    const palmeras = capa();
    const pc = palmeras.getContext("2d");
    palmera(pc, W * 0.06, H * 1.02, H * 0.5, 1);
    palmera(pc, W * 0.15, H * 1.02, H * 0.36, 1);
    palmera(pc, W * 0.93, H * 1.02, H * 0.46, -1);

    const estrellas = Array.from({ length: Math.round((W * H) / 12000) + 20 }, () => ({ x: Math.random() * W, y: Math.random() * horizonte * 0.7, fase: Math.random() * 6 }));

    const dibujarSol = () => {
        // Resplandor propio del sol, que late apenas
        ctx.save();
        ctx.shadowColor = "rgba(255, 90, 160, 0.85)";
        ctx.shadowBlur = sol.r * (0.35 + 0.05 * Math.sin(t * 0.03));
        ctx.fillStyle = "#ff8a5b";
        ctx.beginPath();
        ctx.arc(sol.x, sol.y, sol.r * 0.98, Math.PI, 0);
        ctx.fill();
        ctx.restore();
        ctx.save();
        ctx.beginPath();
        ctx.arc(sol.x, sol.y, sol.r, 0, Math.PI * 2);
        ctx.clip();
        const g = ctx.createLinearGradient(0, sol.y - sol.r, 0, sol.y + sol.r);
        g.addColorStop(0, "#ffe27a");
        g.addColorStop(0.55, "#ff8a5b");
        g.addColorStop(1, "#ff2f8e");
        ctx.fillStyle = g;
        ctx.fillRect(sol.x - sol.r, sol.y - sol.r, sol.r * 2, horizonte - (sol.y - sol.r)); // nada debajo del horizonte
        // Franjas que bajan y se ensanchan hacia abajo, del color del cielo
        ctx.fillStyle = cielo;
        // Franjas en la mitad de abajo: nacen sin grosor y se ensanchan al bajar, así ninguna aparece de golpe
        const inicio = sol.y - sol.r * 0.3, tramo = horizonte - inicio, paso = tramo / 6;
        for (let k = -1; k < 7; k++) {
            const y = inicio + (k + ((t * 0.006) % 1)) * paso;
            const avance = (y - inicio) / tramo;
            if (avance <= 0 || y >= horizonte) continue;
            ctx.fillRect(sol.x - sol.r, y, sol.r * 2, Math.min(horizonte - y, paso * 0.78 * Math.pow(avance, 1.25)));
        }
        ctx.restore();
    };

    const dibujarPiso = () => {
        const alto = H - horizonte;
        // Reflejo del sol: un brillo vertical cortado en líneas
        for (let y = horizonte + 4; y < H; y += 5) {
            const k = (y - horizonte) / alto;
            const ancho = sol.r * (1.1 - k * 0.6) * (0.8 + 0.2 * Math.sin(t * 0.05 + y * 0.08));
            ctx.fillStyle = `rgba(255, 120, 170, ${0.14 * (1 - k)})`;
            ctx.fillRect(sol.x - ancho, y, ancho * 2, 2);
        }
        ctx.lineWidth = 1;
        // Líneas horizontales que avanzan (perspectiva: más juntas cerca del horizonte)
        const fase = (t * 0.012) % 1;
        for (let i = 0; i < 18; i++) {
            const z = (i + 1 - fase) / 18;
            const y = horizonte + alto * z * z;
            ctx.strokeStyle = `rgba(255, 61, 242, ${0.15 + z * 0.55})`;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(W, y);
            ctx.stroke();
        }
        // Líneas que fugan al centro del horizonte
        for (let i = -16; i <= 16; i++) {
            const xBase = W / 2 + i * W * 0.11;
            const g = ctx.createLinearGradient(0, horizonte, 0, H);
            g.addColorStop(0, "rgba(255, 61, 242, 0.05)");
            g.addColorStop(1, "rgba(255, 61, 242, 0.6)");
            ctx.strokeStyle = g;
            ctx.beginPath();
            ctx.moveTo(W / 2 + i * W * 0.012, horizonte);
            ctx.lineTo(xBase, H);
            ctx.stroke();
        }
        const brillo = ctx.createLinearGradient(0, horizonte - 6, 0, horizonte + 10);
        brillo.addColorStop(0, "rgba(255, 140, 200, 0)");
        brillo.addColorStop(0.5, "rgba(255, 140, 200, 0.55)");
        brillo.addColorStop(1, "rgba(255, 140, 200, 0)");
        ctx.fillStyle = brillo;
        ctx.fillRect(0, horizonte - 6, W, 16);
    };

    const cuadro = () => {
        t += 1;
        ctx.drawImage(fondo, 0, 0);
        for (const s of estrellas) {
            ctx.fillStyle = `rgba(255, 230, 255, ${0.35 + Math.sin(t * 0.04 + s.fase) * 0.3})`;
            ctx.fillRect(s.x, s.y, 1.5, 1.5);
        }
        dibujarSol();
        ctx.drawImage(montanas, 0, 0);
        dibujarPiso();
        ctx.drawImage(palmeras, 0, 0);
        if (!quieto()) id = requestAnimationFrame(cuadro);
    };
    cuadro();

    return { stop: () => cancelAnimationFrame(id) };
}
