// ============================================
// 🌌 TEMA AURORA BOREAL — cortinas de luz que ondulan sobre un cielo estrellado
// ============================================
// Cada cortina es una curva hecha de franjas verticales. Las franjas usan una tira de degradé pre-dibujada
// (drawImage estirado es mucho más barato que crear un degradé por franja) y se suman con "lighter".

function tira(colores) {
    const c = document.createElement("canvas");
    c.width = 1;
    c.height = 256;
    const g = c.getContext("2d").createLinearGradient(0, 0, 0, 256);
    colores.forEach(([pos, col]) => g.addColorStop(pos, col));
    const x = c.getContext("2d");
    x.fillStyle = g;
    x.fillRect(0, 0, 1, 256);
    return c;
}

export function createAuroraAnimation(ctx, canvas) {
    const W = canvas.width, H = canvas.height;
    let animId = null, stopped = false, t = 0;

    const fondo = document.createElement("canvas");
    fondo.width = W;
    fondo.height = H;
    const f = fondo.getContext("2d");
    const cielo = f.createLinearGradient(0, 0, 0, H);
    cielo.addColorStop(0, "#030712");
    cielo.addColorStop(0.6, "#071a2b");
    cielo.addColorStop(1, "#0c2a33");
    f.fillStyle = cielo;
    f.fillRect(0, 0, W, H);
    // Horizonte con montañas en silueta
    f.fillStyle = "#02060d";
    f.beginPath();
    f.moveTo(0, H);
    for (let x = 0; x <= W; x += W / 12) f.lineTo(x, H * (0.86 + Math.sin(x * 0.013) * 0.04 + Math.random() * 0.03));
    f.lineTo(W, H);
    f.fill();

    const estrellas = Array.from({ length: Math.round((W * H) / 2500) }, () => ({
        x: Math.random() * W, y: Math.random() * H * 0.8, r: Math.random() * 1.2 + 0.2, fase: Math.random() * Math.PI * 2,
    }));

    const cortinas = [
        { img: tira([[0, "rgba(80,255,170,0)"], [0.55, "rgba(80,255,170,0.55)"], [1, "rgba(40,200,140,0)"]]), base: 0.38, amp: 0.07, frec: 0.0042, vel: 0.35, alto: 0.32, fase: 0 },
        { img: tira([[0, "rgba(160,110,255,0)"], [0.5, "rgba(160,110,255,0.45)"], [1, "rgba(90,200,255,0)"]]), base: 0.3, amp: 0.06, frec: 0.0031, vel: -0.25, alto: 0.26, fase: 2 },
        { img: tira([[0, "rgba(90,230,255,0)"], [0.6, "rgba(90,230,255,0.35)"], [1, "rgba(80,255,170,0)"]]), base: 0.46, amp: 0.05, frec: 0.0055, vel: 0.5, alto: 0.2, fase: 4 },
    ];
    const paso = Math.max(3, Math.round(W / 320));

    const animate = () => {
        if (stopped) return;
        t += 0.008;
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;
        ctx.drawImage(fondo, 0, 0);

        for (const e of estrellas) {
            ctx.globalAlpha = 0.35 + Math.sin(t * 3 + e.fase) * 0.3;
            ctx.fillStyle = "#e6f0ff";
            ctx.fillRect(e.x, e.y, e.r, e.r);
        }

        ctx.globalCompositeOperation = "lighter";
        for (const c of cortinas) {
            for (let x = 0; x < W; x += paso) {
                const y = H * c.base + Math.sin(x * c.frec + t * c.vel + c.fase) * H * c.amp + Math.sin(x * c.frec * 2.3 - t * 0.6) * H * c.amp * 0.4;
                // La intensidad varía a lo largo de la cortina: pliegues que se iluminan y apagan
                const brillo = 0.35 + 0.65 * Math.max(0, Math.sin(x * 0.012 + t * 1.3 + c.fase) * 0.5 + 0.5);
                const alto = H * c.alto * (0.7 + brillo * 0.5);
                // Cada franja es 4 veces más ancha que el paso: se superponen y se funden (sin efecto "código de barras")
                ctx.globalAlpha = brillo * 0.3;
                ctx.drawImage(c.img, x - paso * 1.5, y - alto * 0.7, paso * 4, alto);
            }
        }
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;
        animId = requestAnimationFrame(animate);
    };
    animate();

    return {
        stop: () => {
            stopped = true;
            if (animId) cancelAnimationFrame(animId);
            ctx.globalCompositeOperation = "source-over";
            ctx.globalAlpha = 1;
            ctx.clearRect(0, 0, W, H);
        },
    };
}
