// ============================================
// ☀️ TEMA CLARO (DÍA) — cielo de mañana con nubes que pasan y motas de luz
// ============================================
// Único tema claro: las nubes se arman una vez como sprites (círculos con degradé radial superpuestos)
// y en cada cuadro solo se desplazan, con parallax según su profundidad.

function nube(ancho) {
    const alto = ancho * 0.5;
    const c = document.createElement("canvas");
    c.width = ancho;
    c.height = alto;
    const x = c.getContext("2d");
    const bolas = 7 + Math.floor(Math.random() * 5);
    for (let i = 0; i < bolas; i++) {
        const cx = ancho * (0.18 + Math.random() * 0.64);
        const cy = alto * (0.45 + Math.random() * 0.25);
        const r = alto * (0.22 + Math.random() * 0.22);
        const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
        g.addColorStop(0, "rgba(255,255,255,0.9)");
        g.addColorStop(0.6, "rgba(255,255,255,0.5)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        x.fillStyle = g;
        x.beginPath();
        x.arc(cx, cy, r, 0, Math.PI * 2);
        x.fill();
    }
    return c;
}

export function createClaroAnimation(ctx, canvas) {
    const W = canvas.width, H = canvas.height;
    let animId = null, stopped = false, t = 0;

    const fondo = document.createElement("canvas");
    fondo.width = W;
    fondo.height = H;
    const f = fondo.getContext("2d");
    const cielo = f.createLinearGradient(0, 0, W * 0.3, H);
    cielo.addColorStop(0, "#dbe8ff");
    cielo.addColorStop(0.55, "#eef3ff");
    cielo.addColorStop(1, "#fff4e6");
    f.fillStyle = cielo;
    f.fillRect(0, 0, W, H);
    const sol = f.createRadialGradient(W * 0.15, H * 0.1, 0, W * 0.15, H * 0.1, Math.max(W, H) * 0.55);
    sol.addColorStop(0, "rgba(255, 236, 190, 0.85)");
    sol.addColorStop(0.35, "rgba(255, 236, 190, 0.25)");
    sol.addColorStop(1, "rgba(255, 236, 190, 0)");
    f.fillStyle = sol;
    f.fillRect(0, 0, W, H);

    const base = Math.max(160, Math.min(W, H) * 0.45);
    const nubes = Array.from({ length: Math.round(W / 260) + 3 }, () => {
        const z = 0.4 + Math.random() * 0.8;
        return { img: nube(base * z), x: Math.random() * W, y: H * (0.04 + Math.random() * 0.6), z, a: 0.45 + z * 0.4 };
    }).sort((a, b) => a.z - b.z);

    const motas = Array.from({ length: Math.round((W * H) / 30000) + 10 }, () => ({
        x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 2.5, fase: Math.random() * Math.PI * 2, v: 0.1 + Math.random() * 0.25,
    }));

    const animate = () => {
        if (stopped) return;
        t += 0.01;
        ctx.globalAlpha = 1;
        ctx.drawImage(fondo, 0, 0);
        for (const n of nubes) {
            n.x += 0.12 + n.z * 0.22;
            if (n.x > W + 20) n.x = -n.img.width - 20;
            ctx.globalAlpha = n.a;
            ctx.drawImage(n.img, n.x, n.y + Math.sin(t * 0.5 + n.z * 5) * 4);
        }
        for (const m of motas) {
            m.y -= m.v;
            m.x += Math.sin(t + m.fase) * 0.2;
            if (m.y < -5) { m.y = H + 5; m.x = Math.random() * W; }
            ctx.globalAlpha = 0.25 + Math.sin(t * 2 + m.fase) * 0.2;
            ctx.fillStyle = "#ffd98a";
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
        animId = requestAnimationFrame(animate);
    };
    animate();

    return {
        stop: () => {
            stopped = true;
            if (animId) cancelAnimationFrame(animId);
            ctx.globalAlpha = 1;
            ctx.clearRect(0, 0, W, H);
        },
    };
}
