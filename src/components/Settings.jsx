import { useState, useRef } from "react";
import { createPortal } from "react-dom";
import { BellRing, Keyboard, MessageCircle, Settings as SettingsIcon, Upload, Volume2, X } from "lucide-react";
import { usePresencia } from "../hooks/usePresencia";

export default function Settings({ open, onClose }) {
    const { montado, saliendo } = usePresencia(open);
    const [ringtone, setRingtone] = useState(() => localStorage.getItem("ringtone-url") || "");
    const [customRingtone, setCustomRingtone] = useState(null);
    const [notificationSound, setNotificationSound] = useState(() => localStorage.getItem("notification-sound") || "default");
    const [typingSound, setTypingSound] = useState(() => localStorage.getItem("typing-sound") || "default");
    const fileInputRef = useRef(null);

    const defaultRingtones = [
        { name: "Clásico", url: "https://www.soundjay.com/phone/cell-phone-ringing-01.mp3" },
        { name: "Moderno", url: "https://www.soundjay.com/phone/cell-phone-ringing-02.mp3" },
        { name: "Retro", url: "https://www.soundjay.com/phone/cell-phone-ringing-03.mp3" },
    ];

    const notificationOptions = [
        { value: "default", label: "Clásico" },
        { value: "ding", label: "Ding" },
        { value: "chime", label: "Chime" },
        { value: "pop", label: "Pop" },
        { value: "none", label: "Silencio" },
    ];

    const typingOptions = [
        { value: "default", label: "Clásico" },
        { value: "soft", label: "Suave" },
        { value: "click", label: "Click" },
        { value: "none", label: "Silencio" },
    ];

    const handleSelectRingtone = (url) => {
        localStorage.setItem("ringtone-url", url);
        setRingtone(url);
        setCustomRingtone(null);
    };

    const handleNotificationChange = (value) => {
        localStorage.setItem("notification-sound", value);
        setNotificationSound(value);
    };

    const handleTypingChange = (value) => {
        localStorage.setItem("typing-sound", value);
        setTypingSound(value);
    };

    const handleFileUpload = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        
        const url = URL.createObjectURL(file);
        localStorage.setItem("ringtone-url", url);
        localStorage.setItem("ringtone-name", file.name);
        setRingtone(url);
        setCustomRingtone(file.name);
    };

    const testRingtone = () => {
        if (ringtone) {
            const audio = new Audio(ringtone);
            audio.play().catch(() => {});
        }
    };

    const clearCustomRingtone = () => {
        localStorage.removeItem("ringtone-url");
        localStorage.removeItem("ringtone-name");
        setRingtone("");
        setCustomRingtone(null);
    };

    if (!montado) return null;

    // Opción de una grilla de sonidos: el elegido con el acento, el resto como campo
    const opcion = (activa) =>
        `rounded-ui border px-2 py-2 text-xs font-medium transition-colors cursor-pointer ${
            activa ? "border-acento bg-acento text-sobre-acento" : "border-transparent bg-campo hover:border-linea"
        }`;

    return createPortal(
        <div className={`fixed inset-0 z-10000 flex items-center justify-center bg-black/60 p-4 ${saliendo ? "salir" : "entrar-fondo"}`} onClick={onClose}>
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="titulo-ajustes"
                className={`superficie-fuerte w-full max-w-md max-h-[85dvh] overflow-y-auto p-6 text-texto ${saliendo ? "" : "entrar-modal"}`}
                onClick={e => e.stopPropagation()}
            >
                <div className="mb-6 flex items-center justify-between">
                    <h2 id="titulo-ajustes" className="flex items-center gap-2 text-xl font-semibold">
                        <SettingsIcon size={20} className="text-acento" aria-hidden="true" /> Ajustes
                    </h2>
                    <button onClick={onClose} aria-label="Cerrar" className="rounded-ui p-1.5 text-suave transition-colors hover:bg-campo hover:text-texto">
                        <X size={16} />
                    </button>
                </div>

                <div className="space-y-4">
                    <section className="rounded-ui border border-linea p-4">
                        <h3 className="mb-1 flex items-center gap-2 font-medium"><BellRing size={16} className="text-acento" aria-hidden="true" /> Tono de llamada</h3>
                        <p className="mb-3 text-xs text-suave">Lo que suena cuando alguien te llama.</p>
                        <div className="grid grid-cols-3 gap-2">
                            {defaultRingtones.map((r) => (
                                <button key={r.url} onClick={() => handleSelectRingtone(r.url)} aria-pressed={ringtone === r.url} className={opcion(ringtone === r.url)}>
                                    {r.name}
                                </button>
                            ))}
                        </div>
                        <input type="file" ref={fileInputRef} accept="audio/*" onChange={handleFileUpload} className="hidden" />
                        <div className="mt-3 flex gap-2">
                            <button onClick={() => fileInputRef.current?.click()} className="flex flex-1 items-center justify-center gap-1.5 rounded-ui bg-campo px-3 py-2 text-sm transition-colors hover:bg-acento/20">
                                <Upload size={14} aria-hidden="true" /> Subir mi tono
                            </button>
                            {ringtone && (
                                <button onClick={testRingtone} className="flex flex-1 items-center justify-center gap-1.5 rounded-ui bg-campo px-3 py-2 text-sm transition-colors hover:bg-acento/20">
                                    <Volume2 size={14} aria-hidden="true" /> Probar
                                </button>
                            )}
                        </div>
                        {customRingtone && (
                            <div className="mt-2 flex items-center justify-between gap-2 rounded-ui bg-campo px-3 py-1.5 text-sm">
                                <span className="truncate text-suave">{customRingtone}</span>
                                <button onClick={clearCustomRingtone} aria-label="Quitar tono propio" className="text-suave hover:text-red-400"><X size={14} /></button>
                            </div>
                        )}
                    </section>

                    <section className="rounded-ui border border-linea p-4">
                        <h3 className="mb-3 flex items-center gap-2 font-medium"><MessageCircle size={16} className="text-acento" aria-hidden="true" /> Sonido de mensaje nuevo</h3>
                        <div className="grid grid-cols-3 gap-2">
                            {notificationOptions.map((opt) => (
                                <button key={opt.value} onClick={() => handleNotificationChange(opt.value)} aria-pressed={notificationSound === opt.value} className={opcion(notificationSound === opt.value)}>
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                    </section>

                    <section className="rounded-ui border border-linea p-4">
                        <h3 className="mb-3 flex items-center gap-2 font-medium"><Keyboard size={16} className="text-acento" aria-hidden="true" /> Sonido al escribir</h3>
                        <div className="grid grid-cols-2 gap-2">
                            {typingOptions.map((opt) => (
                                <button key={opt.value} onClick={() => handleTypingChange(opt.value)} aria-pressed={typingSound === opt.value} className={opcion(typingSound === opt.value)}>
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                    </section>
                </div>

                <button onClick={onClose} className="mt-6 w-full rounded-ui bg-acento py-3 font-semibold text-sobre-acento transition-opacity hover:opacity-90">
                    Listo
                </button>
            </div>
        </div>,
        document.body
    );
}