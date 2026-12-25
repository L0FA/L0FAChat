import React from "react";

export default function UserInfoModal({ user, onClose }) {
    if (!user) return null;

    const isImageAvatar = user.avatar && user.avatar.startsWith("data:image");
    
    const formatDate = (dateStr) => {
        if (!dateStr) return "No disponible";
        try {
            const date = new Date(dateStr);
            return date.toLocaleDateString("es-AR", { day: "2-digit", month: "long", year: "numeric" });
        } catch {
            return "No disponible";
        }
    };

    return (
        <div className="entrar-fondo fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
            <div 
                role="dialog" aria-modal="true" aria-label={`Perfil de ${user.nombre}`} className="superficie-fuerte entrar-modal w-full max-w-sm p-6 text-texto"
                onClick={e => e.stopPropagation()}
            >
                <div className="flex flex-col items-center gap-4">
                    {isImageAvatar ? (
                        <img src={user.avatar} alt="" className="size-24 rounded-full object-cover ring-2 ring-acento ring-offset-4 ring-offset-transparent" />
                    ) : (
                        <div className="flex size-24 items-center justify-center rounded-full bg-campo text-5xl ring-2 ring-acento ring-offset-4 ring-offset-transparent">
                            {user.avatar || "😀"}
                        </div>
                    )}
                    
                    <div className="text-center">
                        <h3 className="text-2xl font-semibold">{user.nombre}</h3>
                        {user.isAdmin && (
                            <span className="mt-2 inline-block rounded-full bg-acento px-3 py-0.5 text-xs font-semibold text-sobre-acento">
                                Administrador
                            </span>
                        )}
                    </div>

                    <div className="w-full border-t border-linea pt-4 mt-2">
                        <div className="flex justify-between items-center py-2">
                            <span className="text-sm text-suave">En L0FAChat desde</span>
                            <span className="text-sm">{formatDate(user.creado)}</span>
                        </div>
                        <div className="flex justify-between items-center py-2">
                            <span className="text-suave text-sm">Estado</span>
                            <span className="flex items-center gap-1.5 text-sm"><span className="size-2 rounded-full bg-green-400" aria-hidden="true" /> Conectado</span>
                        </div>
                    </div>

                    <button 
                        onClick={onClose}
                        className="mt-2 w-full rounded-ui bg-campo py-2 text-sm font-medium transition-colors hover:bg-acento hover:text-sobre-acento"
                    >
                        Cerrar
                    </button>
                </div>
            </div>
        </div>
    );
}