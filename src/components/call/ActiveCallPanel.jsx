// ============================================
// 📞 ACTIVE CALL PANEL - Panel de llamada activa
// Muestra video remoto, preview local, controles de mute/video/end
// Incluye fullscreen, screen share y panel arrastrable
// Archivo: src/components/call/ActiveCallPanel.jsx
// ============================================

import { useChat } from "../../hooks/useChat";
import { Maximize2, Mic, MicOff, Minimize2, MonitorUp, PhoneOff, Video, VideoOff } from "lucide-react";

/**
 * Panel de llamada activa ( minimized o fullscreen )
 * @param {Object} props
 * @param {string} props.remoteUser - Usuario remoto
 * @param {string} props.callType - "audio" | "video"
 * @param {number} props.callDuration - Duración en segundos
 * @param {boolean} props.isFullscreen - Si está en fullscreen
 * @param {boolean} props.isMuted - Si el micrófono está muteado
 * @param {boolean} props.isVideoOff - Si el video está apagado
 * @param {boolean} props.isScreenSharing - Si está compartiendo pantalla
 * @param {boolean} props.isDragging - Si está arrastrando
 * @param {Object} props.position - { x, y } posición del panel
 * @param {React.ref} props.remoteVideoRef - Ref del video remoto
 * @param {React.ref} props.localVideoRef - Ref del video local
 * @param {function} props.onToggleMute - Toggle mute
 * @param {function} props.onToggleVideo - Toggle video
 * @param {function} props.onEndCall - Terminar llamada
 * @param {function} props.onToggleFullscreen - Toggle fullscreen
 * @param {function} props.onToggleScreenShare - Toggle screen share
 * @param {function} props.onDragStart - Iniciar drag
 * @param {function} props.onDrag - Drag
 * @param {function} props.onDragEnd - Fin drag
 */
export default function ActiveCallPanel({
    remoteUser,
    callType,
    callDuration,
    isFullscreen,
    isMuted,
    isVideoOff,
    isScreenSharing,
    isDragging,
    position,
    remoteVideoRef,
    localVideoRef,
    remoteHasVideo,
    onToggleMute,
    onToggleVideo,
    onEndCall,
    onToggleFullscreen,
    onToggleScreenShare,
    onDragStart,
    onDrag,
    onDragEnd
}) {
    const { connectedUsers } = useChat();

    // Formatear duración
    const fmt = (s) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;

    // Obtener avatar del usuario remoto
    const getRemoteAvatar = () => {
        const remote = connectedUsers.find(u => {
            const nombre = typeof u === "string" ? u : u?.nombre;
            return nombre === remoteUser;
        });
        const avatar = remote?.avatar;
        return avatar && avatar.startsWith("data:image") ? avatar : null;
    };

    const remoteAvatar = getRemoteAvatar();

    return (
        <div 
            className={`fixed z-40 transition-all ${isDragging ? 'transition-none' : ''} ${isFullscreen ? 'inset-0' : ''}`}
            style={!isFullscreen ? { 
                right: `${position.x}%`, 
                bottom: `${position.y}%`,
                transition: isDragging ? 'none' : 'all 0.3s ease'
            } : {}}
            onMouseDown={onDragStart}
            onMouseMove={onDrag}
            onMouseUp={onDragEnd}
            onMouseLeave={onDragEnd}
            onTouchStart={onDragStart}
            onTouchMove={onDrag}
            onTouchEnd={onDragEnd}
        >
            <div className={`superficie-fuerte entrar-subir p-3 ${isFullscreen ? 'h-full flex flex-col' : ''}`}>
                {/* Header */}
                <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                        <span className="w-3 h-3 bg-green-500 rounded-full animate-pulse"/>
                        <span className="text-texto text-sm">{remoteUser}</span>
                        <span className="text-suave text-xs">• {fmt(callDuration)}</span>
                    </div>
                    
                    {/* Botón screen share (solo video) */}
                    {callType === "video" && (
                        <button
                            onClick={onToggleScreenShare}
                            className={`flex size-7 items-center justify-center rounded-full transition-colors ${isScreenSharing ? "bg-acento text-sobre-acento" : "bg-campo hover:text-acento"}`}
                            aria-label={isScreenSharing ? "Dejar de compartir pantalla" : "Compartir pantalla"}
                            aria-pressed={isScreenSharing}
                        >
                            <MonitorUp size={14} />
                        </button>
                    )}

                    <button
                        onClick={onToggleFullscreen}
                        className="flex size-7 items-center justify-center rounded-full bg-campo transition-colors hover:text-acento"
                        aria-label={isFullscreen ? "Achicar" : "Pantalla completa"}
                    >
                        {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                    </button>
                </div>
                
                {/* Video area */}
                <div className={`bg-black rounded-lg overflow-hidden mb-2 relative ${isFullscreen ? 'flex-1' : 'w-48 h-36'}`}>
                    {/* Video/Avatar remoto */}
                    {remoteHasVideo ? (
                        <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full object-cover"/>
                    ) : (
                        <div className="flex h-full w-full items-center justify-center bg-campo">
                            {remoteAvatar ? (
                                <img src={remoteAvatar} alt="" className="w-20 h-20 rounded-full object-cover" />
                            ) : (
                                <div className="flex size-20 items-center justify-center rounded-full bg-black/30 text-4xl">👤</div>
                            )}
                        </div>
                    )}
                    
                    {/* Preview local (solo si video no está apagado) */}
                    {!isVideoOff && (
                        <div className="absolute bottom-1 right-1 w-12 h-9 bg-black rounded overflow-hidden">
                            <video ref={localVideoRef} autoPlay playsInline muted className="w-full h-full object-cover"/>
                        </div>
                    )}
                </div>
                
                {/* Controles */}
                <div className="flex gap-2 justify-center">
                    <button
                        onClick={onToggleMute}
                        aria-label={isMuted ? "Activar micrófono" : "Silenciar micrófono"}
                        aria-pressed={isMuted}
                        className={`flex size-10 items-center justify-center rounded-full transition-colors ${isMuted ? "bg-red-500 text-white" : "bg-campo text-texto hover:bg-acento hover:text-sobre-acento"}`}
                    >
                        {isMuted ? <MicOff size={17} /> : <Mic size={17} />}
                    </button>

                    <button
                        onClick={onToggleVideo}
                        aria-label={isVideoOff ? "Prender cámara" : "Apagar cámara"}
                        aria-pressed={isVideoOff}
                        className={`flex size-10 items-center justify-center rounded-full transition-colors ${isVideoOff ? "bg-red-500 text-white" : "bg-campo text-texto hover:bg-acento hover:text-sobre-acento"}`}
                    >
                        {isVideoOff ? <VideoOff size={17} /> : <Video size={17} />}
                    </button>

                    <button
                        onClick={onEndCall}
                        aria-label="Cortar llamada"
                        className="flex size-10 items-center justify-center rounded-full bg-red-500 text-white transition-colors hover:bg-red-600"
                    >
                        <PhoneOff size={17} />
                    </button>
                </div>
            </div>
        </div>
    );
}