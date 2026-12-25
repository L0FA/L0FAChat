// ============================================
// 🎨 APARIENCIA — selector de tema y de estilo con previsualización
// ============================================
// Panel lateral (abajo en mobile) para que el chat siga a la vista: al pasar el mouse o enfocar un tema,
// toda la app lo previsualiza detrás; al hacer clic se aplica. Las miniaturas usan la animación real del tema.

import { useEffect, useRef, useState } from "react";
import { useTheme } from "../hooks/useTheme";
import { usePresencia } from "../hooks/usePresencia";

// Miniatura: muestra un cuadro de la animación y la anima en vivo solo mientras está activa (hover/foco),
// así no corren 17 canvas a la vez.
function MiniaturaTema({ tema, viva }) {
    const canvasRef = useRef(null);
    const [foto, setFoto] = useState(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d");
        canvas.width = 320;
        canvas.height = 200;
        const anim = tema.crear(ctx, canvas);
        if (viva) return () => anim?.stop();
        // Deja correr la animación un instante para que el cuadro tenga contenido y guarda la foto
        const t = setTimeout(() => {
            setFoto(canvas.toDataURL("image/webp", 0.7));
            anim?.stop();
        }, 900); // algunas animaciones (Rosa, Dark Pink) tardan en llenar el cuadro
        return () => {
            clearTimeout(t);
            anim?.stop();
        };
    }, [tema, viva]);

    return (
        <div className="relative aspect-[16/10] overflow-hidden rounded-[calc(var(--radio)-4px)] bg-black/40">
            <canvas ref={canvasRef} className={`absolute inset-0 h-full w-full ${viva || !foto ? "" : "invisible"}`} />
            {foto && !viva && <img src={foto} alt="" className="absolute inset-0 h-full w-full object-cover" />}
            {/* Muestra de la paleta: una burbuja ajena y una propia con el acento del tema */}
            <div className="absolute inset-x-2 bottom-2 flex flex-col gap-1">
                <span className="h-2.5 w-3/5 rounded-full" style={{ background: `rgb(${tema.tinte} / 0.85)` }} />
                <span className="h-2.5 w-2/5 self-end rounded-full" style={{ background: tema.acento }} />
            </div>
        </div>
    );
}

function MiniaturaEstilo({ id }) {
    return (
        <div data-estilo={id} className="flex flex-col gap-1.5 rounded-[calc(var(--radio)-4px)] bg-black/30 p-3">
            <span className="message-bubble message-other !max-w-[75%] !px-3 !py-1.5 text-xs">¿Arrancamos?</span>
            <span className="message-bubble message-mine !max-w-[75%] !px-3 !py-1.5 text-xs">Dale, pongo música</span>
            <span className="superficie mt-1 px-3 py-1.5 text-[11px] text-suave">Escribí un mensaje…</span>
        </div>
    );
}

export default function ThemeSelector() {
    const { theme, changeTheme, estilo, changeEstilo, previewTheme, setPreviewTheme, TEMAS, ESTILOS } = useTheme();
    const [open, setOpen] = useState(false);
    const { montado, saliendo } = usePresencia(open);
    const [pestaña, setPestaña] = useState("tema");
    const panelRef = useRef(null);

    const cerrar = () => {
        setPreviewTheme(null);
        setOpen(false);
    };

    useEffect(() => {
        if (!open) return;
        panelRef.current?.querySelector("[aria-selected=true], button")?.focus();
        const onKey = (e) => e.key === "Escape" && cerrar();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

    return (
        <>
            <button
                onClick={() => setOpen(true)}
                aria-haspopup="dialog"
                className="superficie flex items-center gap-2 px-3 py-2 text-sm font-medium text-texto transition-colors hover:border-acento"
            >
                <span className="size-3 rounded-full" style={{ background: "var(--acento)" }} aria-hidden="true" />
                <span className="hidden sm:inline">Apariencia</span>
            </button>

            {montado && (
                <div className="fixed inset-0 z-50 flex items-end justify-end sm:items-stretch" onClick={cerrar}>
                    <div
                        ref={panelRef}
                        role="dialog"
                        aria-modal="true"
                        aria-label="Apariencia"
                        onClick={(e) => e.stopPropagation()}
                        className={`superficie-fuerte ${saliendo ? "salir" : "entrar-lateral"} m-0 flex max-h-[85dvh] w-full flex-col overflow-hidden text-texto sm:m-3 sm:max-h-none sm:w-[26rem]`}
                    >
                        <header className="flex items-center justify-between gap-4 border-b border-linea px-5 py-4">
                            <h2 className="text-lg font-semibold">Apariencia</h2>
                            <button onClick={cerrar} aria-label="Cerrar" className="rounded-ui px-2 py-1 text-suave hover:bg-campo hover:text-texto">
                                ✕
                            </button>
                        </header>

                        <div role="tablist" className="mx-5 mt-4 grid grid-cols-2 gap-1 rounded-ui bg-campo p-1">
                            {[["tema", "Tema"], ["estilo", "Estilo"]].map(([id, label]) => (
                                <button
                                    key={id}
                                    role="tab"
                                    aria-selected={pestaña === id}
                                    onClick={() => {
                                        setPreviewTheme(null);
                                        setPestaña(id);
                                    }}
                                    className={`rounded-[calc(var(--radio)-4px)] py-1.5 text-sm font-medium transition-colors ${
                                        pestaña === id ? "bg-acento text-sobre-acento" : "text-suave hover:text-texto"
                                    }`}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>

                        <div className="flex-1 overflow-y-auto p-5">
                            {pestaña === "tema" ? (
                                <>
                                    <p className="mb-4 text-sm text-suave">Pasá el mouse por un tema para verlo en todo el chat. Tocalo para quedártelo.</p>
                                    <ul className="grid grid-cols-2 gap-3" onMouseLeave={() => setPreviewTheme(null)}>
                                        {TEMAS.map((t) => {
                                            const activo = theme === t.id;
                                            const viendo = previewTheme === t.id;
                                            return (
                                                <li key={t.id}>
                                                    <button
                                                        aria-pressed={activo}
                                                        onMouseEnter={() => setPreviewTheme(t.id)}
                                                        onFocus={() => setPreviewTheme(t.id)}
                                                        onBlur={() => setPreviewTheme(null)}
                                                        onClick={() => {
                                                            changeTheme(t.id);
                                                            setPreviewTheme(null);
                                                        }}
                                                        className={`w-full rounded-ui border p-1.5 text-left transition-colors ${
                                                            activo ? "border-acento bg-campo" : "border-transparent hover:bg-campo"
                                                        }`}
                                                    >
                                                        <MiniaturaTema tema={t} viva={viendo} />
                                                        <span className="mt-1.5 flex items-center justify-between px-1 text-sm">
                                                            {t.nombre}
                                                            {activo && <span className="text-xs text-acento">En uso</span>}
                                                        </span>
                                                    </button>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                </>
                            ) : (
                                <>
                                    <p className="mb-4 text-sm text-suave">La forma de la interfaz. Se combina con cualquier tema.</p>
                                    <ul className="flex flex-col gap-3">
                                        {ESTILOS.map((s) => {
                                            const activo = estilo === s.id;
                                            return (
                                                <li key={s.id}>
                                                    <button
                                                        aria-pressed={activo}
                                                        onClick={() => changeEstilo(s.id)}
                                                        className={`grid w-full grid-cols-[7.5rem_1fr] items-center gap-4 rounded-ui border p-2 text-left transition-colors ${
                                                            activo ? "border-acento bg-campo" : "border-transparent hover:bg-campo"
                                                        }`}
                                                    >
                                                        <MiniaturaEstilo id={s.id} />
                                                        <span>
                                                            <span className="flex items-center gap-2 font-medium">
                                                                {s.nombre}
                                                                {activo && <span className="text-xs text-acento">En uso</span>}
                                                            </span>
                                                            <span className="mt-0.5 block text-sm text-suave">{s.descripcion}</span>
                                                        </span>
                                                    </button>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
