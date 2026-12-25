// ============================================
// 🎤 MENSAJES DE VOZ — grabador y previsualización
// ============================================
// Antes el grabador era un esqueleto (nunca pedía el micrófono ni grababa) y la previsualización mandaba el
// evento del clic en lugar del audio. Ahora: graba con MediaRecorder, muestra tiempo y nivel real de la voz,
// y la previsualización entrega el audio como data URL, que es lo que guarda el server ("Audio en Chat").

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Mic, Send, Trash2, X } from "lucide-react";

const MAX_SEGUNDOS = 300; // 5 min: lejos del límite de 50 MB por mensaje del server
const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function AudioPreview({ audioBlob, onSend, onCancel }) {
    const [url, setUrl] = useState(null);
    const [enviando, setEnviando] = useState(false);

    useEffect(() => {
        if (!audioBlob) return;
        const u = URL.createObjectURL(audioBlob);
        setUrl(u); // eslint-disable-line react-hooks/set-state-in-effect -- URL atada al ciclo de vida del blob
        return () => URL.revokeObjectURL(u);
    }, [audioBlob]);

    const enviar = () => {
        setEnviando(true);
        const lector = new FileReader();
        lector.onloadend = () => onSend(lector.result);
        lector.readAsDataURL(audioBlob);
    };

    return createPortal(
        <div className="entrar-fondo fixed inset-0 z-[999999] flex items-center justify-center bg-black/60 p-4" onClick={onCancel}>
            <div role="dialog" aria-modal="true" aria-label="Mensaje de voz" onClick={(e) => e.stopPropagation()} className="superficie-fuerte entrar-modal flex w-full max-w-sm flex-col gap-4 p-6 text-texto">
                <h3 className="flex items-center gap-2 font-semibold"><Mic size={16} className="text-acento" aria-hidden="true" /> Escuchalo antes de mandarlo</h3>
                {url && <audio src={url} controls className="w-full" />}
                <div className="flex gap-2">
                    <button onClick={onCancel} className="flex flex-1 items-center justify-center gap-2 rounded-ui bg-campo py-2.5 text-sm font-medium transition-colors hover:text-red-400">
                        <Trash2 size={15} aria-hidden="true" /> Descartar
                    </button>
                    <button onClick={enviar} disabled={enviando} className="flex flex-1 items-center justify-center gap-2 rounded-ui bg-acento py-2.5 text-sm font-semibold text-sobre-acento transition-opacity hover:opacity-90 disabled:opacity-60">
                        <Send size={15} aria-hidden="true" /> {enviando ? "Enviando…" : "Enviar"}
                    </button>
                </div>
            </div>
        </div>,
        document.body,
    );
}

export default function VoiceRecorder({ onCancel, onAudioReady }) {
    const [segundos, setSegundos] = useState(0);
    const [niveles, setNiveles] = useState(() => Array(28).fill(0));
    const [error, setError] = useState(null);
    const grabador = useRef(null);
    const descartar = useRef(false);

    useEffect(() => {
        let stream, ctx, reloj, medidor, vivo = true;
        const partes = [];

        navigator.mediaDevices
            ?.getUserMedia({ audio: true })
            .then((s) => {
                if (!vivo) return s.getTracks().forEach((t) => t.stop());
                stream = s;
                const rec = new MediaRecorder(s);
                rec.ondataavailable = (e) => e.data.size && partes.push(e.data);
                rec.onstop = () => {
                    stream.getTracks().forEach((t) => t.stop());
                    if (!descartar.current && partes.length) onAudioReady?.(new Blob(partes, { type: rec.mimeType || "audio/webm" }));
                };
                rec.start(250);
                grabador.current = rec;

                // Nivel de la voz para la onda: un analizador sobre el mismo stream
                ctx = new AudioContext();
                const analizador = ctx.createAnalyser();
                analizador.fftSize = 256;
                ctx.createMediaStreamSource(s).connect(analizador);
                const datos = new Uint8Array(analizador.frequencyBinCount);
                medidor = setInterval(() => {
                    analizador.getByteFrequencyData(datos);
                    const promedio = datos.reduce((a, b) => a + b, 0) / datos.length / 255;
                    setNiveles((n) => [...n.slice(1), Math.min(1, promedio * 2.2)]);
                }, 90);
                reloj = setInterval(() => {
                    setSegundos((x) => {
                        if (x + 1 >= MAX_SEGUNDOS && rec.state === "recording") rec.stop();
                        return x + 1;
                    });
                }, 1000);
            })
            .catch((e) => {
                if (!vivo) return;
                setError(e?.name === "NotAllowedError" ? "permiso" : "sin-micro");
            });
        if (!navigator.mediaDevices) setError("sin-micro"); // eslint-disable-line react-hooks/set-state-in-effect -- navegador sin API de medios

        return () => {
            vivo = false;
            clearInterval(reloj);
            clearInterval(medidor);
            ctx?.close();
            if (grabador.current?.state === "recording") {
                descartar.current = true;
                grabador.current.stop();
            } else stream?.getTracks().forEach((t) => t.stop());
        };
    }, [onAudioReady]);

    const cancelar = () => {
        descartar.current = true;
        if (grabador.current?.state === "recording") grabador.current.stop();
        onCancel();
    };
    const terminar = () => grabador.current?.state === "recording" && grabador.current.stop();

    return createPortal(
        <div className="fixed inset-x-0 bottom-0 z-[999999] flex justify-center p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <div role="status" aria-live="polite" className="superficie-fuerte entrar-subir flex w-full max-w-3xl items-center gap-3 p-2 pl-3 text-texto">
                {error ? (
                    <>
                        <Mic size={18} className="shrink-0 text-red-400" aria-hidden="true" />
                        <p className="flex-1 text-sm">
                            {error === "permiso"
                                ? "El navegador no dio permiso para usar el micrófono. Habilitalo desde el candado de la barra de direcciones."
                                : "No encontramos un micrófono en este dispositivo."}
                        </p>
                        <button onClick={onCancel} aria-label="Cerrar" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-campo"><X size={16} /></button>
                    </>
                ) : (
                    <>
                        <button onClick={cancelar} aria-label="Descartar grabación" className="flex size-9 shrink-0 items-center justify-center rounded-full text-suave transition-colors hover:bg-campo hover:text-red-400">
                            <Trash2 size={17} />
                        </button>
                        <span className="relative flex size-2.5 shrink-0" aria-hidden="true">
                            <span className="absolute inline-flex size-full animate-ping rounded-full bg-red-500 opacity-70" />
                            <span className="relative inline-flex size-2.5 rounded-full bg-red-500" />
                        </span>
                        <span className="w-11 shrink-0 text-sm font-semibold tabular-nums">{fmt(segundos)}</span>
                        <div className="flex h-8 flex-1 items-center gap-[3px]" aria-hidden="true">
                            {niveles.map((n, i) => (
                                <span key={i} className="w-1 flex-1 rounded-full bg-acento transition-[height] duration-100" style={{ height: `${Math.max(12, n * 100)}%`, opacity: 0.35 + n * 0.65 }} />
                            ))}
                        </div>
                        <button onClick={terminar} aria-label="Terminar y escuchar" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-acento text-sobre-acento transition-transform hover:scale-105">
                            <Check size={18} />
                        </button>
                    </>
                )}
            </div>
        </div>,
        document.body,
    );
}
