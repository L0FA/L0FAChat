// ============================================
// 🎨 THEME BACKGROUND - Canvas animado por tema
// ============================================
// Muestra el tema activo o, mientras se pasa el mouse por el selector, el que se está previsualizando.
// También aplica la paleta del tema a la app: es un componente hoja, así la vista previa no re-renderiza el chat.

import { useEffect, useRef } from "react";
import { useTheme, useAplicarTema } from "../hooks/useTheme";

export default function ThemeBackground() {
    const { temaVisible, estilo } = useTheme();
    const canvasRef = useRef(null);
    useAplicarTema(temaVisible, estilo);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        let anim = null;

        const iniciar = () => {
            anim?.stop();
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            anim = temaVisible.crear(ctx, canvas);
        };
        iniciar();
        window.addEventListener("resize", iniciar);

        return () => {
            window.removeEventListener("resize", iniciar);
            anim?.stop();
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        };
    }, [temaVisible]);

    return (
        <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="fixed inset-0 pointer-events-none transition-opacity duration-500"
            style={{ zIndex: -10, opacity: estilo === "minimal" ? 0.35 : 1 }}
        />
    );
}
