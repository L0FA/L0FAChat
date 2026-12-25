// ============================================
// 📷 CAMERA COMPONENT - Cámara para fotos y videos
// Permite tomar fotos, grabar videos y hacer preview
// Archivo: src/components/media/Camera.jsx
// ============================================

import { useState, useRef, useCallback, useEffect } from "react";
import { createPortal } from "react-dom";
import { Camera as CameraIcon, Send, Square, Trash2, Video, X } from "lucide-react";

/**
 * Componente de cámara
 * @param {function} onCapture - Callback para enviar media (foto/video)
 * @param {function} onClose - Callback para cerrar cámara
 */
export default function Camera({ onCapture, onClose }) {
    const [videoRecording, setVideoRecording] = useState(false);
    
    const streamRef = useRef(null);
    const videoRef = useRef(null);
    const mediaRecorderRef = useRef(null);
    const videoChunksRef = useRef([]);
    const onCaptureRef = useRef(onCapture);
    const onCloseRef = useRef(onClose);

    useEffect(() => {
        onCaptureRef.current = onCapture;
        onCloseRef.current = onClose;
    });

    const cleanup = useCallback(() => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(t => t.stop());
            streamRef.current = null;
        }
    }, []);

    const startCamera = useCallback(async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ 
                video: { facingMode: "user" },
                audio: true
            });
            streamRef.current = stream;
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
            }
        } catch (err) {
            console.error("Error cámara:", err);
            alert("No se pudo acceder a la cámara.");
            onCloseRef.current?.();
        }
    }, []);

    useEffect(() => {
        startCamera();
        return cleanup;
    }, [startCamera, cleanup]);

    const takePhoto = useCallback(() => {
        const video = videoRef.current;
        if (!video) return;
        
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 480;
        canvas.getContext("2d").drawImage(video, 0, 0);
        const src = canvas.toDataURL("image/jpeg");
        
        cleanup();
        onCaptureRef.current?.({ src, type: "image" });
    }, [cleanup]);

    const startVideoRecording = useCallback(() => {
        if (!streamRef.current) return;
        const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp8")
            ? "video/webm;codecs=vp8"
            : "video/webm";
        const recorder = new MediaRecorder(streamRef.current, { mimeType });
        videoChunksRef.current = [];
        recorder.ondataavailable = (e) => {
            if (e.data && e.data.size > 0) videoChunksRef.current.push(e.data);
        };
        recorder.onstop = () => {
            const blob = new Blob(videoChunksRef.current, { type: mimeType });
            const src = URL.createObjectURL(blob);
            cleanup();
            onCaptureRef.current?.({ src, type: "video", blob });
        };
        recorder.start();
        mediaRecorderRef.current = recorder;
        setVideoRecording(true);
    }, [cleanup]);

    const stopVideoRecording = useCallback(() => {
        mediaRecorderRef.current?.stop();
        setVideoRecording(false);
    }, []);

    const boton = "flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50";
    return createPortal(
        <div className="entrar-fondo fixed inset-0 z-[999999] flex flex-col items-center justify-center gap-4 bg-black/85 p-4" role="dialog" aria-modal="true" aria-label="Cámara">
            <div className="entrar-modal relative w-full max-w-2xl overflow-hidden rounded-[var(--radio)] bg-black">
                <video ref={videoRef} autoPlay playsInline muted className="aspect-video w-full object-cover" />
                {videoRecording && (
                    <div className="absolute left-3 top-3 flex items-center gap-2 rounded-full bg-black/60 px-3 py-1 text-sm font-medium text-white">
                        <span className="size-2 animate-pulse rounded-full bg-red-500" aria-hidden="true" /> Grabando video…
                    </div>
                )}
            </div>
            <div className="entrar-subir flex flex-wrap justify-center gap-2">
                <button onClick={takePhoto} disabled={videoRecording} className={`${boton} bg-acento text-sobre-acento hover:opacity-90`}>
                    <CameraIcon size={16} aria-hidden="true" /> Sacar foto
                </button>
                <button onClick={videoRecording ? stopVideoRecording : startVideoRecording} className={`${boton} ${videoRecording ? "bg-red-500 text-white hover:bg-red-600" : "bg-white/15 text-white hover:bg-white/25"}`}>
                    {videoRecording ? <><Square size={14} fill="currentColor" aria-hidden="true" /> Detener</> : <><Video size={16} aria-hidden="true" /> Grabar video</>}
                </button>
                <button onClick={onClose} disabled={videoRecording} className={`${boton} bg-white/15 text-white hover:bg-white/25`}>
                    <X size={16} aria-hidden="true" /> Cerrar
                </button>
            </div>
        </div>,
        document.body
    );
}

// ============================================
// 🖼️ MEDIA PREVIEW - Preview de foto/video capturado
// Permite enviar o cancelar
// ============================================

export function MediaPreview({ media, onSend, onCancel }) {
    return createPortal(
        <div className="entrar-fondo fixed inset-0 z-[999999] flex items-center justify-center bg-black/60 p-4" onClick={onCancel}>
            <div role="dialog" aria-modal="true" aria-label="Previsualización" onClick={(e) => e.stopPropagation()} className="superficie-fuerte entrar-modal flex w-full max-w-sm flex-col gap-4 p-5 text-texto">
                <h3 className="font-semibold">{media.type === "video" ? "¿Mandamos este video?" : "¿Mandamos esta foto?"}</h3>
                {media.type === "video" ? (
                    <video src={media.src} controls className="max-h-80 w-full rounded-[calc(var(--radio)-4px)] bg-black object-contain" />
                ) : (
                    <img src={media.src} alt="Foto para enviar" className="max-h-80 w-full rounded-[calc(var(--radio)-4px)] object-contain" />
                )}
                <div className="flex gap-2">
                    <button onClick={onCancel} className="flex flex-1 items-center justify-center gap-2 rounded-ui bg-campo py-2.5 text-sm font-medium transition-colors hover:text-red-400">
                        <Trash2 size={15} aria-hidden="true" /> Descartar
                    </button>
                    <button onClick={() => onSend(media)} className="flex flex-1 items-center justify-center gap-2 rounded-ui bg-acento py-2.5 text-sm font-semibold text-sobre-acento transition-opacity hover:opacity-90">
                        <Send size={15} aria-hidden="true" /> Enviar
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}
