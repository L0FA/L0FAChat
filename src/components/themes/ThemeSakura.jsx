// ============================================
// 🌸 TEMA SAKURA — pétalos de cerezo en un atardecer violeta
// ============================================
// El cielo se pinta una vez en un canvas aparte; en cada cuadro solo se mueven los pétalos,
// que caen con viento, se balancean y giran sobre sí mismos (el "flip" los achata como si rotaran en 3D).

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
