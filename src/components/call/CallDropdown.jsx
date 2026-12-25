// ============================================
// 📞 CALL DROPDOWN - Dropdown para seleccionar usuario a llamar
// Muestra lista de usuarios conectados con botones de llamada audio/video
// Archivo: src/components/call/CallDropdown.jsx
// ============================================

import { useChat } from "../../hooks/useChat";
import { Phone, Video, X } from "lucide-react";

/**
 * Dropdown que aparece al presionar el botón de llamar
 * @param {boolean} show - Si está visible
 * @param {function} onClose - Cerrar dropdown
 * @param {function} onCall - Función para iniciar llamada (user, type)
 */
export default function CallDropdown({ show, onClose, onCall }) {
    const { user, connectedUsers } = useChat();

    if (!show) return null;

    const otherUsers = connectedUsers.filter(u => {
        const nombre = typeof u === "string" ? u : u?.nombre;
        return nombre !== user;
    });

    return (
        <div className="fixed inset-0 z-9998">
            <div 
                className="entrar-fondo absolute inset-0 bg-black/30" 
                onClick={onClose}
            />
            <div role="dialog" aria-label="Llamar" className="absolute bottom-24 left-1/2 w-[min(20rem,calc(100vw-2rem))] -translate-x-1/2"><div className="superficie-fuerte entrar-subir p-4 text-texto">
                <div className="flex justify-between items-center mb-3">
                    <span className="flex items-center gap-2 font-semibold"><Phone size={16} className="text-acento" aria-hidden="true" /> Llamar</span>
                    <button 
                        onClick={onClose}
                        aria-label="Cerrar" className="rounded-ui p-1 text-suave transition-colors hover:bg-campo hover:text-texto"
                    >
                        <X size={15} />
                    </button>
                </div>
                
                {otherUsers.length === 0 ? (
                    <p className="py-4 text-center text-sm text-suave">No hay nadie más conectado. Cuando entre alguien, lo vas a poder llamar desde acá.</p>
                ) : (
                    <div className="flex flex-col gap-2 max-h-60 overflow-y-auto">
                        {otherUsers.map(u => {
                            const nombre = typeof u === "string" ? u : u?.nombre;
                            const avatar = typeof u === "string" ? null : u?.avatar;
                            const isImage = avatar && avatar.startsWith("data:image");
                            
                            return (
                                <div key={nombre} className="flex items-center gap-3 p-2 rounded-xl hover:bg-campo transition">
                                    {isImage ? (
                                        <img src={avatar} alt="" className="w-10 h-10 rounded-full object-cover" />
                                    ) : (
                                        <div className="flex size-10 items-center justify-center rounded-full bg-campo text-xl">{avatar || "😀"}</div>
                                    )}
                                    <span className="flex-1 text-texto font-medium truncate">{nombre}</span>
                                    <div className="flex gap-1">
                                        <button
                                            onClick={() => onCall(nombre, "audio")}
                                            className="flex size-9 items-center justify-center rounded-full bg-green-600 text-white transition-transform hover:scale-105 hover:bg-green-500"
                                            aria-label={`Llamar por voz a ${nombre}`}
                                        >
                                            <Phone size={15} />
                                        </button>
                                        <button
                                            onClick={() => onCall(nombre, "video")}
                                            className="flex size-9 items-center justify-center rounded-full bg-acento text-sobre-acento transition-transform hover:scale-105"
                                            aria-label={`Videollamada con ${nombre}`}
                                        >
                                            <Video size={15} />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
            </div>
        </div>
    );
}