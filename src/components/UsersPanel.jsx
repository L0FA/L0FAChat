import { useEffect, useRef, useState } from "react";
import { Users, X } from "lucide-react";
import { useChat } from "../hooks/useChat";
import { usePresencia } from "../hooks/usePresencia";

export default function UsersPanel({ onUserClick }) {
    const { connectedUsers, user } = useChat();
    const [open, setOpen] = useState(false);
    const { montado, saliendo } = usePresencia(open);
    const ref = useRef(null);

    // Cerrar al hacer clic afuera o con Escape
    useEffect(() => {
        if (!open) return;
        const fuera = (e) => !ref.current?.contains(e.target) && setOpen(false);
        const esc = (e) => e.key === "Escape" && setOpen(false);
        document.addEventListener("mousedown", fuera);
        window.addEventListener("keydown", esc);
        return () => {
            document.removeEventListener("mousedown", fuera);
            window.removeEventListener("keydown", esc);
        };
    }, [open]);

    return (
        <div className="relative" ref={ref}>
            <button
                onClick={() => setOpen((o) => !o)}
                aria-expanded={open}
                aria-label={`${connectedUsers.length} conectados`}
                className="superficie flex h-9 cursor-pointer items-center gap-2 px-3 text-sm font-semibold text-texto transition-colors hover:border-acento"
            >
                <span className="relative flex size-2" aria-hidden="true">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-green-400 opacity-60" />
                    <span className="relative inline-flex size-2 rounded-full bg-green-400" />
                </span>
                <Users size={15} aria-hidden="true" />
                {connectedUsers.length}
            </button>

            {montado && (
                <div className={`superficie-fuerte absolute top-11 right-0 z-50 w-60 overflow-hidden origin-top-right ${saliendo ? "salir" : "entrar-desplegar"}`}>
                    <div className="flex items-center justify-between border-b border-linea px-3 py-2.5">
                        <span className="text-sm font-semibold">Conectados ahora</span>
                        <button onClick={() => setOpen(false)} aria-label="Cerrar" className="rounded-ui p-1 text-suave transition-colors hover:bg-campo hover:text-texto">
                            <X size={14} />
                        </button>
                    </div>
                    <ul className="flex max-h-72 flex-col gap-0.5 overflow-y-auto p-1.5">
                        {connectedUsers.map((u, i) => {
                            const nombre = typeof u === "string" ? u : u?.nombre || "Usuario";
                            const avatar = typeof u === "string" ? null : u?.avatar;
                            const isMe = nombre === user;
                            const isImageAvatar = avatar && avatar.startsWith("data:image");
                            return (
                                <li key={`${nombre}-${i}`}>
                                    <button
                                        onClick={() => { onUserClick?.(nombre); setOpen(false); }}
                                        className={`flex w-full items-center gap-2.5 rounded-ui px-2 py-1.5 text-left text-sm transition-colors hover:bg-campo ${isMe ? "bg-campo" : ""}`}                                    >
                                        {isImageAvatar ? (
                                            <img src={avatar} alt="" className="size-6 rounded-full object-cover" />
                                        ) : (
                                            <span className="flex size-6 items-center justify-center rounded-full bg-campo text-xs">{avatar || "😀"}</span>
                                        )}
                                        <span className="flex-1 truncate">{nombre}</span>
                                        {isMe && <span className="rounded-full bg-acento px-1.5 text-[0.65rem] font-semibold text-sobre-acento">vos</span>}
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                </div>
            )}
        </div>
    );
}
