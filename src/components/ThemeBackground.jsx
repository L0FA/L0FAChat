// ============================================
// 🎨 THEME BACKGROUND - Fondo animado por tema
// ============================================
// Muestra el tema activo o, mientras se pasa el mouse por el selector, el que se está previsualizando.
// También aplica la paleta del tema a la app: es un componente hoja, así la vista previa no re-renderiza el chat.
// Cada tema recibe un canvas nuevo (key): uno con shader (WebGL) no puede reutilizar el de un tema 2D.

import { useEffect, useRef } from "react";
import { useTheme, useAplicarTema } from "../hooks/useTheme";

function Lienzo({ tema, estilo }) {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        let anim = null;
        const iniciar = () => {
            anim?.stop();
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            anim = tema.crear(canvas);
        };
        iniciar();
        window.addEventListener("resize", iniciar);
        return () => {
            window.removeEventListener("resize", iniciar);
            anim?.stop();
        };
    }, [tema]);

    return (
        <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 h-full w-full transition-opacity duration-500"
            style={{ zIndex: -10, opacity: estilo === "minimal" ? 0.35 : 1 }}
        />
    );
}

export default function ThemeBackground() {
    const { temaVisible, estilo } = useTheme();
    useAplicarTema(temaVisible, estilo);
    return <Lienzo key={temaVisible.id} tema={temaVisible} estilo={estilo} />;
}
