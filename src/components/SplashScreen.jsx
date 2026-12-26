// ============================================
// 🚀 PANTALLA DE CARGA
// ============================================
// El logo se dibuja (la burbuja) y empieza a latir (las barras, como música) mientras la app termina de
// cargar. Se va cuando las fuentes están listas y pasó lo justo para ver la animación, no un tiempo fijo.

import { useEffect, useState } from "react";
import { LogoMarca } from "./Logo";

const MINIMO_MS = 1300; // lo que tarda en dibujarse la burbuja y en entrar el nombre
const MAXIMO_MS = 4000; // si algo tarda de más, la carga no bloquea la app

export default function SplashScreen() {
    const [fase, setFase] = useState("visible"); // visible → saliendo → fuera

    useEffect(() => {
        let salir;
        const minimo = new Promise((r) => setTimeout(r, MINIMO_MS));
        const listo = Promise.all([minimo, document.fonts?.ready ?? Promise.resolve()]);
        const tope = new Promise((r) => setTimeout(r, MAXIMO_MS));
        Promise.race([listo, tope]).then(() => {
            setFase("saliendo");
            salir = setTimeout(() => setFase("fuera"), 500);
        });
        return () => clearTimeout(salir);
    }, []);

    if (fase === "fuera") return null;

    return (
        <div
            role="status"
            aria-label="Cargando L0FAChat"
            className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[var(--fondo)] transition-[opacity,transform] duration-500 ${
                fase === "saliendo" ? "scale-[1.03] opacity-0" : "opacity-100"
            }`}
            style={{ height: "100dvh" }}
        >
            {/* Resplandor del acento detrás del logo */}
            <div
                aria-hidden="true"
                className="entrar-fondo pointer-events-none absolute size-[28rem] rounded-full opacity-40 blur-3xl"
                style={{ background: "radial-gradient(circle, var(--acento), transparent 65%)" }}
            />

            <div className="relative flex flex-col items-center gap-5">
                <LogoMarca animado className="size-24 text-texto" />
                <div className="entrar-subir flex flex-col items-center gap-2" style={{ animationDelay: "550ms" }}>
                    <h1 className="text-4xl leading-none tracking-tight text-texto">
                        <span className="font-extrabold [font-feature-settings:'zero']">L0FA</span>
                        <span className="font-light">Chat</span>
                    </h1>
                    <p className="text-sm text-suave">Preparando tu sala…</p>
                </div>
            </div>

            <p className="entrar-fondo absolute bottom-6 flex gap-3 text-[11px] text-suave" style={{ animationDelay: "800ms" }}>
                <span>© {new Date().getFullYear()} L0FAChat</span>
                <span>Versión 1.0.0</span>
            </p>
        </div>
    );
}
