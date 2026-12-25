// ============================================
// 🎨 THEME BACKGROUND - Canvas animado por tema
// ============================================
// Muestra el tema activo o, mientras se pasa el mouse por el selector, el que se está previsualizando.

import { useEffect, useRef } from "react";
import { useChat } from "../hooks/useChat";
import { temaPorId } from "./themes/registry";

export default function ThemeBackground() {
    const { theme, previewTheme, estilo } = useChat();
    const id = previewTheme ?? theme;
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        const crear = temaPorId(id).crear;
        let anim = null;

        const iniciar = () => {
            anim?.stop();
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            anim = crear(ctx, canvas);
        };
        iniciar();
        window.addEventListener("resize", iniciar);

        return () => {
            window.removeEventListener("resize", iniciar);
            anim?.stop();
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        };
    }, [id]);

    return (
        <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="fixed inset-0 pointer-events-none transition-opacity duration-500"
            style={{ zIndex: -10, opacity: estilo === "minimal" ? 0.35 : 1 }}
        />
    );
}
