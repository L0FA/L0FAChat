// ============================================
// 🌧️ TEMA LLUVIA LO-FI — gotas sobre un vidrio con luces de ciudad desenfocadas
// ============================================
// Capa 1 (una vez): noche azul con bokeh cálido y gotitas quietas pegadas al vidrio.
// Capa 2 (cada cuadro): lluvia fina en diagonal y gotas grandes que resbalan dejando un rastro.

export function createLluviaAnimation(ctx, canvas) {
    const W = canvas.width, H = canvas.height;
    let animId = null, stopped = false;
    const escala = Math.max(0.5, Math.min(W, H) / 900);

    const fondo = document.createElement("canvas");
    fondo.width = W;
    fondo.height = H;
    const f = fondo.getContext("2d");
    const noche = f.createLinearGradient(0, 0, 0, H);
    noche.addColorStop(0, "#0a1020");
    noche.addColorStop(1, "#1b2338");
    f.fillStyle = noche;
    f.fillRect(0, 0, W, H);
    // Luces de ciudad fuera de foco (más concentradas en la mitad de abajo)
    const colores = ["255, 184, 108", "255, 120, 120", "120, 200, 255", "255, 220, 150", "190, 140, 255"];
    const luces = Math.round((W * H) / 26000) + 12;
    for (let i = 0; i < luces; i++) {
        const x = Math.random() * W;
        const y = H * (0.35 + Math.random() * 0.65);
        const r = (18 + Math.random() * 46) * escala;
        const c = colores[Math.floor(Math.random() * colores.length)];
        const g = f.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(${c}, ${0.18 + Math.random() * 0.2})`);
        g.addColorStop(0.7, `rgba(${c}, 0.06)`);
        g.addColorStop(1, `rgba(${c}, 0)`);
        f.fillStyle = g;
        f.beginPath();
        f.arc(x, y, r, 0, Math.PI * 2);
        f.fill();
    }
    // Gotitas quietas en el vidrio
    for (let i = 0; i < (W * H) / 5000; i++) {
        const x = Math.random() * W, y = Math.random() * H, r = (0.6 + Math.random() * 1.8) * escala;
        f.fillStyle = "rgba(200, 220, 255, 0.18)";
        f.beginPath();
        f.ellipse(x, y, r, r * 1.2, 0, 0, Math.PI * 2);
        f.fill();
    }

    const lineas = Array.from({ length: Math.round((W * H) / 9000) + 30 }, () => ({
        x: Math.random() * W, y: Math.random() * H, largo: 8 + Math.random() * 16, v: 7 + Math.random() * 6,
    }));
    const nuevaGota = () => ({
        x: Math.random() * W, y: -10 - Math.random() * H * 0.5, r: (2.5 + Math.random() * 3.5) * escala,
        v: 0.6 + Math.random() * 1.6, pausa: 0, rastro: [],
    });
    const gotas = Array.from({ length: Math.round((W * H) / 60000) + 8 }, () => ({ ...nuevaGota(), y: Math.random() * H }));

    const animate = () => {
        if (stopped) return;
        ctx.drawImage(fondo, 0, 0);

        // Lluvia fina, apenas inclinada
        ctx.strokeStyle = "rgba(170, 200, 255, 0.22)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (const l of lineas) {
            l.y += l.v;
            l.x += l.v * 0.18;
            if (l.y > H) { l.y = -l.largo; l.x = Math.random() * W; }
            ctx.moveTo(l.x, l.y);
            ctx.lineTo(l.x - l.largo * 0.18, l.y - l.largo);
        }
        ctx.stroke();

        // Gotas que resbalan: avanzan a tirones (se frenan y siguen), como en un vidrio real
        for (const g of gotas) {
            if (g.pausa > 0) g.pausa--;
            else {
                g.y += g.v;
                g.x += (Math.random() - 0.5) * 0.4;
                if (Math.random() < 0.01) g.pausa = 20 + Math.random() * 60;
            }
            g.rastro.push({ x: g.x, y: g.y });
            if (g.rastro.length > 40) g.rastro.shift();
            if (g.y > H + 20) Object.assign(g, nuevaGota());

            // Rastro húmedo que se desvanece
            for (let i = 0; i < g.rastro.length; i += 3) {
                const p = g.rastro[i];
                ctx.fillStyle = `rgba(200, 220, 255, ${(i / g.rastro.length) * 0.12})`;
                ctx.beginPath();
                ctx.arc(p.x, p.y, g.r * 0.35, 0, Math.PI * 2);
                ctx.fill();
            }
            // Gota con su brillo
            const grad = ctx.createRadialGradient(g.x - g.r * 0.3, g.y - g.r * 0.4, 0, g.x, g.y, g.r * 1.3);
            grad.addColorStop(0, "rgba(255, 255, 255, 0.55)");
            grad.addColorStop(0.5, "rgba(190, 215, 255, 0.25)");
            grad.addColorStop(1, "rgba(150, 180, 230, 0.05)");
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.ellipse(g.x, g.y, g.r, g.r * 1.25, 0, 0, Math.PI * 2);
            ctx.fill();
        }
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
