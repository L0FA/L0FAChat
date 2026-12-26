import { useEffect } from "react";
import Avatar from "./Avatar";

// Ficha de un usuario: solo muestra lo que esa persona dejó visible (lo oculto ni llega del server)
export default function UserInfoModal({ user, onClose }) {
    useEffect(() => {
        const esc = (e) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", esc);
        return () => window.removeEventListener("keydown", esc);
    }, [onClose]);

    if (!user) return null;

    const desde = user.creado
        ? new Date(Number(user.creado)).toLocaleDateString("es-AR", { day: "2-digit", month: "long", year: "numeric" })
        : null;
    const titulo = user.apodo || user.nombre;

    return (
        <div className="entrar-fondo fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
            <div
                role="dialog" aria-modal="true" aria-label={`Perfil de ${titulo}`} className="superficie-fuerte entrar-modal w-full max-w-sm p-6 text-texto"
                onClick={e => e.stopPropagation()}
            >
                <div className="escalonar flex flex-col items-center gap-4">
                    <Avatar valor={user.avatar} tamaño="size-24 text-5xl" className="ring-2 ring-acento ring-offset-4 ring-offset-transparent" />

                    <div className="text-center">
                        <h3 className="text-2xl font-semibold">{titulo}</h3>
                        {user.apodo && user.apodo !== user.nombre && <p className="text-sm text-suave">@{user.nombre}</p>}
                        {user.isAdmin && (
                            <span className="mt-2 inline-block rounded-full bg-acento px-3 py-0.5 text-xs font-semibold text-sobre-acento">
                                Administrador
                            </span>
                        )}
                        {user.estado && <p className="mt-3 text-sm">{user.estado}</p>}
                    </div>

                    {user.bio && <p className="w-full whitespace-pre-line text-center text-sm text-suave">{user.bio}</p>}

                    <dl className="mt-1 w-full border-t border-linea pt-3">
                        {desde && (
                            <div className="flex items-center justify-between py-2">
                                <dt className="text-sm text-suave">En L0FAChat desde</dt>
                                <dd className="text-sm">{desde}</dd>
                            </div>
                        )}
                        <div className="flex items-center justify-between py-2">
                            <dt className="text-sm text-suave">Ahora</dt>
                            <dd className="flex items-center gap-1.5 text-sm">
                                <span className={`size-2 rounded-full ${user.conectado ? "bg-green-400" : "bg-suave/50"}`} aria-hidden="true" />
                                {user.conectado ? "Conectado" : "Desconectado"}
                            </dd>
                        </div>
                    </dl>

                    <button
                        onClick={onClose}
                        className="mt-1 w-full rounded-ui bg-campo py-2 text-sm font-medium transition-colors hover:bg-acento hover:text-sobre-acento"
                    >
                        Cerrar
                    </button>
                </div>
            </div>
        </div>
    );
}
