// ============================================
// 📞 INCOMING CALL MODAL - Popup de llamada entrante
// Muestra el usuario que llama con opciones de aceptar/rechazar
// Archivo: src/components/call/IncomingCallModal.jsx
// ============================================

import { useChat } from "../../hooks/useChat";
import { Phone, PhoneOff } from "lucide-react";

/**
 * Modal de llamada entrante
 * @param {Object} incomingCall - { from: string, type: "audio"|"video" }
 * @param {function} onAccept - Aceptar llamada
 * @param {function} onReject - Rechazar llamada
 * @param {React.ref} ringtoneRef - Referencia al audio del ringtone
 */
export default function IncomingCallModal({ incomingCall, onAccept, onReject, ringtoneRef }) {
    const { connectedUsers } = useChat();

    if (!incomingCall) return null;

    const remote = connectedUsers.find(u => {
        const nombre = typeof u === "string" ? u : u?.nombre;
        return nombre === incomingCall.from;
    });
    
    const avatar = remote?.avatar;
    const isImage = avatar && avatar.startsWith("data:image");

    return (
        <div className="entrar-fondo fixed inset-0 z-9999 flex items-center justify-center bg-black/60 p-4" role="alertdialog" aria-label={`Llamada de ${incomingCall.from}`}>
            <div className="superficie-fuerte entrar-modal w-full max-w-xs p-8 text-center text-texto">
                {isImage ? (
                    <span className="relative mx-auto mb-5 block size-24"><span className="absolute inset-0 animate-ping rounded-full bg-acento/40" /><img src={avatar} alt="" className="relative size-24 rounded-full object-cover" /></span>
                ) : (
                    <span className="relative mx-auto mb-5 flex size-24 items-center justify-center"><span className="absolute inset-0 animate-ping rounded-full bg-acento/40" /><span className="relative flex size-24 items-center justify-center rounded-full bg-campo text-5xl">{avatar || "👤"}</span></span>
                )}
                
                <div className="mb-1 text-xl font-semibold">{incomingCall.from}</div>
                <p className="text-suave text-sm mb-6">
                    {incomingCall.type === "video" ? "Te está llamando por video" : "Te está llamando"}
                </p>
                
                <div className="flex gap-4 justify-center">
                    <button 
                        onClick={onAccept} 
                        aria-label="Atender"
                        className="flex size-14 items-center justify-center rounded-full bg-green-500 text-white transition-transform hover:scale-105 hover:bg-green-600"
                    >
                        <Phone size={22} />
                    </button>
                    <button 
                        onClick={onReject} 
                        aria-label="Rechazar"
                        className="flex size-14 items-center justify-center rounded-full bg-red-500 text-white transition-transform hover:scale-105 hover:bg-red-600"
                    >
                        <PhoneOff size={22} />
                    </button>
                </div>
            </div>
            <audio ref={ringtoneRef} loop />
        </div>
    );
}