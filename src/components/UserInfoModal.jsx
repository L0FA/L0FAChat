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
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={onClose}>
            <div 
                className="bg-panel-fuerte border border-linea rounded-2xl p-6 shadow-2xl max-w-sm w-full mx-4"
                onClick={e => e.stopPropagation()}
            >
                <div className="flex flex-col items-center gap-4">
                    {isImageAvatar ? (
                        <img src={user.avatar} alt="" className="w-24 h-24 rounded-full object-cover border-2 border-linea" />
                    ) : (
                        <div className="w-24 h-24 rounded-full bg-acento flex items-center justify-center text-5xl border-2 border-linea">
                            😀
                        </div>
                    )}
                    
                    <div className="text-center">
                        <h3 className="text-2xl font-bold text-texto">{user.nombre}</h3>
                        {user.isAdmin && (
                            <span className="inline-block mt-2 px-3 py-1 bg-indigo-500/30 text-acento text-xs rounded-full font-medium">
                                👑 Administrador
                            </span>
                        )}
                    </div>

                    <div className="w-full border-t border-linea pt-4 mt-2">
                        <div className="flex justify-between items-center py-2">
                            <span className="text-suave text-sm">Fecha de creación</span>
                            <span className="text-suave text-sm">{formatDate(user.creado)}</span>
                        </div>
                        <div className="flex justify-between items-center py-2">
                            <span className="text-suave text-sm">Estado</span>
                            <span className="text-green-400 text-sm">🟢 Conectado</span>
                        </div>
                    </div>

                    <button 
                        onClick={onClose}
                        className="mt-4 px-6 py-2 bg-campo hover:bg-campo text-texto rounded-full transition"
                    >
                        Cerrar
                    </button>
                </div>
            </div>
        </div>
    );
}