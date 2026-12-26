// ============================================
// 🌸 TEMA SAKURA — pétalos de cerezo en un atardecer violeta
// ============================================
// El cielo y los cerezos se pintan una vez en un canvas aparte; en cada cuadro solo se mueven los pétalos,
// que caen con viento, se balancean y giran sobre sí mismos (el "flip" los achata como si rotaran en 3D).

const azar = (min, max) => min + Math.random() * (max - min);

// Rama que se bifurca hasta las puntas; donde termina (y en las ramas finas) se anota un racimo de flores
function rama(f, x, y, ang, largo, grosor, nivel, racimos) {
    const x2 = x + Math.cos(ang) * largo, y2 = y + Math.sin(ang) * largo;
    const curva = azar(-0.25, 0.25) * largo;
    f.lineWidth = grosor;
    f.beginPath();
    f.moveTo(x, y);
    f.quadraticCurveTo((x + x2) / 2 + curva, (y + y2) / 2 + curva * 0.4, x2, y2);
    f.stroke();
    if (nivel <= 2) racimos.push([x2, y2, largo]);
    if (nivel === 0) return;
    const hijas = Math.random() < 0.4 ? 3 : 2;
    for (let i = 0; i < hijas; i++) {
        const abrir = (i - (hijas - 1) / 2) * azar(0.45, 0.7);
        rama(f, x2, y2, ang + abrir + azar(-0.15, 0.15), largo * azar(0.68, 0.8), grosor * 0.66, nivel - 1, racimos);
    }
}

function cerezo(f, x, base, alto, inclinacion, alfa) {
    const racimos = [];
    f.globalAlpha = alfa;
    f.strokeStyle = "#2b1426";
    f.lineCap = "round";
    rama(f, x, base, -Math.PI / 2 + inclinacion, alto * 0.34, alto * 0.06, 5, racimos);
    // Copa: muchos círculos rosados superpuestos alrededor de cada racimo, con un halo suave
    for (const [rx, ry, largo] of racimos) {
        const r = Math.max(3, largo * 0.55);
        const halo = f.createRadialGradient(rx, ry, 0, rx, ry, r * 2.2);
        halo.addColorStop(0, "rgba(255, 190, 215, 0.18)");
        halo.addColorStop(1, "rgba(255, 190, 215, 0)");
        f.fillStyle = halo;
        f.fillRect(rx - r * 2.2, ry - r * 2.2, r * 4.4, r * 4.4);
        for (let i = 0; i < 6; i++) {
            f.fillStyle = `hsla(${azar(330, 350)}, 75%, ${azar(72, 86)}%, ${azar(0.45, 0.8)})`;
            f.beginPath();
            f.arc(rx + azar(-r, r), ry + azar(-r, r) * 0.8, r * azar(0.25, 0.55), 0, Math.PI * 2);
            f.fill();
        }
    }
    f.globalAlpha = 1;
}

export function createSakuraAnimation(ctx, canvas) {
    const W = canvas.width, H = canvas.height;
    let animId = null, stopped = false, t = 0;

    const fondo = document.createElement("canvas");
    fondo.width = W;
    fondo.height = H;
    const f = fondo.getContext("2d");
    const cielo = f.createLinearGradient(0, 0, 0, H);
    cielo.addColorStop(0, "#1a0f2e");
    cielo.addColorStop(0.55, "#3b1d4d");
    cielo.addColorStop(1, "#6b2f5c");
    f.fillStyle = cielo;
    f.fillRect(0, 0, W, H);
    // Resplandor de luna arriba a la derecha y bruma rosada abajo
    const luna = f.createRadialGradient(W * 0.82, H * 0.16, 0, W * 0.82, H * 0.16, Math.max(W, H) * 0.45);
    luna.addColorStop(0, "rgba(255, 214, 232, 0.35)");
    luna.addColorStop(1, "rgba(255, 214, 232, 0)");
    f.fillStyle = luna;
    f.fillRect(0, 0, W, H);
    const bruma = f.createLinearGradient(0, H * 0.7, 0, H);
    bruma.addColorStop(0, "rgba(255, 150, 190, 0)");
    bruma.addColorStop(1, "rgba(255, 150, 190, 0.18)");
    f.fillStyle = bruma;
    f.fillRect(0, H * 0.7, W, H * 0.3);

    // Cerezos: dos lejanos y tenues, y dos al frente que enmarcan el chat desde los costados
    cerezo(f, W * 0.3, H * 1.02, H * 0.42, 0.05, 0.3);
    cerezo(f, W * 0.72, H * 1.02, H * 0.38, -0.08, 0.3);
    cerezo(f, W * 0.02, H * 1.04, H * 0.62, 0.32, 0.9);
    cerezo(f, W * 0.99, H * 1.04, H * 0.54, -0.34, 0.9);

    const cantidad = Math.round((W * H) / 16000) + 18;
    const nuevo = (arriba) => ({
        x: Math.random() * W,
        y: arriba ? -20 - Math.random() * H * 0.3 : Math.random() * H,
        z: 0.45 + Math.random() * 0.9, // profundidad: tamaño, velocidad y opacidad
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.03,
        fase: Math.random() * Math.PI * 2,
        flip: Math.random() * Math.PI * 2,
        tono: Math.random() < 0.7 ? 340 : 350,
    });
    const petalos = Array.from({ length: cantidad }, () => nuevo(false));

    const dibujarPetalo = (p) => {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(p.z, p.z * (0.25 + Math.abs(Math.cos(p.flip)) * 0.75));
        ctx.globalAlpha = 0.45 + p.z * 0.45;
        ctx.fillStyle = `hsl(${p.tono}, 90%, ${82 + p.z * 6}%)`;
        ctx.beginPath();
        // Pétalo con la muesca típica del cerezo en la punta
        ctx.moveTo(0, 9);
        ctx.bezierCurveTo(8, 4, 8, -6, 2, -9);
        ctx.lineTo(0, -6.5);
        ctx.lineTo(-2, -9);
        ctx.bezierCurveTo(-8, -6, -8, 4, 0, 9);
        ctx.fill();
        ctx.restore();
    };

    const animate = () => {
        if (stopped) return;
        t += 0.01;
        ctx.globalAlpha = 1;
        ctx.drawImage(fondo, 0, 0);
        const viento = 0.35 + Math.sin(t * 0.4) * 0.25; // ráfagas suaves
        for (const p of petalos) {
            p.y += 0.35 + p.z * 0.55;
            p.x += viento * p.z + Math.sin(t * 1.6 + p.fase) * 0.5 * p.z;
            p.rot += p.vrot;
            p.flip += 0.025 + p.z * 0.01;
            if (p.y > H + 20 || p.x > W + 30) Object.assign(p, nuevo(true), { x: Math.random() * W * 1.1 - W * 0.1 });
            dibujarPetalo(p);
        }
        ctx.globalAlpha = 1;
        animId = requestAnimationFrame(animate);
    };
    animate();

    return {
        stop: () => {
            stopped = true;
            if (animId) cancelAnimationFrame(animId);
            ctx.clearRect(0, 0, W, H);
        },
    };
}
