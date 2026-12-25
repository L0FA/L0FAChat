// ============================================
// 📎 MEDIA DROPDOWN - Menú de subir media
// Opciones: Subir archivo, cámara, mensaje de voz
// Archivo: src/components/MediaDropdown.jsx
// ============================================

import { useState, useRef, useCallback } from "react";
import { VoiceRecorder, AudioPreview, Camera, MediaPreview } from "./media";
import { Camera as CameraIcon, Image as ImageIcon, Mic, Paperclip } from "lucide-react";
import { usePresencia } from "../hooks/usePresencia";

/**
 * Componente dropdown para seleccionar tipo de media
 * @param {Object} props
 * @param {Object} props.socket - Socket de conexión
 * @param {string} props.currentRoom - Sala actual
 */
export default function MediaDropdown({ socket, currentRoom }) {
    // Estados del dropdown
    const [open, setOpen] = useState(false);
    const { montado, saliendo } = usePresencia(open);
    
    // Estados de modales
    const [showVoiceRecorder, setShowVoiceRecorder] = useState(false);
    const [showAudioPreview, setShowAudioPreview] = useState(false);
    const [audioBlob, setAudioBlob] = useState(null);
    const [showCamera, setShowCamera] = useState(false);
    const [mediaPreview, setMediaPreview] = useState(null);

    // Referencias
    const fileInputRef = useRef(null);
    const abrirArchivo = () => {
        fileInputRef.current?.click();
        setOpen(false);
    };

    // ============================================
    // 📁 SUBIR ARCHIVO
    // ============================================

    const handleFileChange = useCallback((e) => {
        const file = e.target.files?.[0];
        if (!file || !socket) return;
        
        const type = file.type.startsWith("video/") ? "video" : "image";
        const reader = new FileReader();
        reader.onload = (ev) => {
            socket.emit(type === "image" ? "Imagen en Chat" : "Video en Chat", {
                data: ev.target.result,
                timestamp: Date.now(),
                room: currentRoom
            });
        };
        reader.readAsDataURL(file);
        e.target.value = "";
        setOpen(false);
    }, [socket, currentRoom]);

    // ============================================
    // 🎤 VOICE RECORDER
    // ============================================

    const startVoice = useCallback(() => {
        setOpen(false);
        setShowVoiceRecorder(true);
    }, []);

    const handleVoiceSend = useCallback((dataUrl) => {
        setShowVoiceRecorder(false);
        setShowAudioPreview(false);
        setAudioBlob(null);
        socket?.emit("Audio en Chat", { data: dataUrl, timestamp: Date.now(), room: currentRoom });
    }, [socket, currentRoom]);

    const handleVoiceCancel = useCallback(() => {
        setShowVoiceRecorder(false);
        setShowAudioPreview(false);
        setAudioBlob(null);
    }, []);

    // Audio preview callback (cuando se termina de grabar)
    const handleAudioReady = useCallback((blob) => {
        setShowVoiceRecorder(false);
        setAudioBlob(blob);
        setShowAudioPreview(true);
    }, []);

    // ============================================
    // 📷 CÁMARA
    // ============================================

    const openCamera = useCallback(() => {
        setOpen(false);
        setShowCamera(true);
    }, []);

    const handleCapture = useCallback((media) => {
        setShowCamera(false);
        setMediaPreview(media);
    }, []);

    const handleCameraClose = useCallback(() => {
        setShowCamera(false);
    }, []);

    // ============================================
    // 🖼️ MEDIA PREVIEW (enviar media capturada)
    // ============================================

    const sendMedia = useCallback((media) => {
        if (!socket || !currentRoom) return;
        
        if (media.type === "video" && media.blob) {
            const reader = new FileReader();
            reader.onload = (e) => {
                socket.emit("Video en Chat", { data: e.target.result, timestamp: Date.now(), room: currentRoom });
            };
            reader.readAsDataURL(media.blob);
        } else {
            socket.emit("Imagen en Chat", { data: media.src, timestamp: Date.now(), room: currentRoom });
        }
        setMediaPreview(null);
    }, [socket, currentRoom]);

    const cancelMedia = useCallback(() => {
        setMediaPreview(null);
    }, []);

    // ============================================
    // 🎨 RENDER
    // ============================================

    return (
        <>
            <div className="relative">
                <button
                    type="button"
                    onClick={() => setOpen(o => !o)}
                    aria-label="Adjuntar"
                    aria-expanded={open}
                    className={`flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-suave transition-colors hover:bg-campo hover:text-texto ${open ? "bg-campo text-acento" : ""}`}
                >
                    <Paperclip size={18} className={`transition-transform duration-300 ${open ? "rotate-45" : ""}`} />
                </button>

                {montado && (
                    <>
                        <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
                        <div className={`superficie-fuerte absolute bottom-12 left-0 z-50 min-w-48 overflow-hidden p-1 origin-bottom-left ${saliendo ? "salir" : "entrar-subir"}`}>
                            <button onClick={abrirArchivo} className="flex w-full cursor-pointer items-center gap-3 rounded-ui px-3 py-2.5 text-left text-sm transition-colors hover:bg-campo">
                                <ImageIcon size={16} className="text-acento" aria-hidden="true" /> Foto o video
                            </button>
                            <button onClick={openCamera} className="flex w-full cursor-pointer items-center gap-3 rounded-ui px-3 py-2.5 text-left text-sm transition-colors hover:bg-campo">
                                <CameraIcon size={16} className="text-acento" aria-hidden="true" /> Sacar con la cámara
                            </button>
                            <button onClick={startVoice} className="flex w-full cursor-pointer items-center gap-3 rounded-ui px-3 py-2.5 text-left text-sm transition-colors hover:bg-campo">
                                <Mic size={16} className="text-acento" aria-hidden="true" /> Mensaje de voz
                            </button>
                        </div>
                    </>
                )}
            </div>
            {/* Input file oculto */}
            <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*"
                className="hidden"
                onChange={handleFileChange}
            />

            {/* Voice Recorder */}
            {showVoiceRecorder && (
                <VoiceRecorder onCancel={handleVoiceCancel} onAudioReady={handleAudioReady} />
            )}

            {/* Audio Preview */}
            {showAudioPreview && audioBlob && (
                <AudioPreview audioBlob={audioBlob} onSend={handleVoiceSend} onCancel={handleVoiceCancel} />
            )}

            {/* Cámara */}
            {showCamera && (
                <Camera 
                    onCapture={handleCapture}
                    onClose={handleCameraClose}
                />
            )}

            {/* Media Preview */}
            {mediaPreview && (
                <MediaPreview 
                    media={mediaPreview}
                    onSend={sendMedia}
                    onCancel={cancelMedia}
                />
            )}
        </>
    );
}
