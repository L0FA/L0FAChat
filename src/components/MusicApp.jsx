// ============================================
// 🎵 MUSIC APP - Componente principal de música
// Reproduce música de YouTube, archivos locales, URLs
// Archivo: src/components/MusicApp.jsx
// ============================================

import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { formatTime, extractYouTubeId } from "../utils/musicUtils";
import { MusicQueue } from "./music";
import { Music2, Pause, Play, Plus, Repeat, Search, Shuffle, SkipBack, SkipForward, Upload, Volume2, X } from "lucide-react";

export default function MusicApp({ socket, open, onClose }) {
    // ============================================
    // 🔧 ESTADOS
    // ============================================
    
    const [canciones, setCanciones] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [volume, setVolume] = useState(0.8);
    const [shuffle, setShuffle] = useState(false);
    const [repeat, setRepeat] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [tab, setTab] = useState("cola");
    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState([]);
    const [searching, setSearching] = useState(false); // faltaba: searchYouTube lo usaba y la búsqueda tiraba ReferenceError
    
    const [titulo, setTitulo] = useState("");
    const [artista, setArtista] = useState("");
    const [youtubeUrl, setYoutubeUrl] = useState("");
    const [audioFile, setAudioFile] = useState(null);
    const [portadaPreview, setPortadaPreview] = useState(null);
    const [urlStream, setUrlStream] = useState("");
    
    const [show, setShow] = useState(false);

    // ============================================
    // 🔗 REFERENCIAS
    // ============================================
    
    const audioRef = useRef(null);
    const ytPlayerRef = useRef(null);
    const ytContainerRef = useRef(null);
    const progressRef = useRef(null);
    const fileInputRef = useRef(null);

    const cancionActual = canciones.length > 0 ? canciones[currentIndex] : null;

    // ============================================
    // 📡 SOCKET SYNC (MÚSICA)
    // ============================================
    
    useEffect(() => {
        if (!socket) return;

        // Pedir lista inicial
        socket.emit("Cargar Cola Música", (res) => {
            if (res?.status === "ok") setCanciones(res.canciones);
        });

        const handleUpdateList = (list) => {
            setCanciones(Array.isArray(list) ? list : []);
        };

        const handleAdd = (cancion) => {
            setCanciones(prev => [...prev, cancion]);
        };

        const handleRemove = ({ cancionId }) => {
            setCanciones(prev => prev.filter(c => c.id !== cancionId));
        };

        const handleSync = ({ accion, cancionId }) => {
            if (accion === "play") {
                setIsPlaying(true);
                if (cancionId) {
                    const idx = canciones.findIndex(c => c.id === cancionId);
                    if (idx !== -1) setCurrentIndex(idx);
                }
            } else if (accion === "pause") {
                setIsPlaying(false);
            }
        };

        socket.on("Lista Música Actualizada", handleUpdateList);
        socket.on("Canción Agregada", handleAdd);
        socket.on("Canción Eliminada", handleRemove);
        socket.on("Sync Música App", handleSync);

        return () => {
            socket.off("Lista Música Actualizada", handleUpdateList);
            socket.off("Canción Agregada", handleAdd);
            socket.off("Canción Eliminada", handleRemove);
            socket.off("Sync Música App", handleSync);
        };
    }, [socket, canciones.length]); // eslint-disable-line react-hooks/exhaustive-deps

    // ============================================
    // 🎮 CONTROL FUNCTIONS
    // ============================================

    const handleEnded = useCallback(() => {
        if (repeat) {
            if (cancionActual?.tipo === "audio" && audioRef.current) {
                audioRef.current.currentTime = 0;
                audioRef.current.play();
            } else if (ytPlayerRef.current) {
                ytPlayerRef.current.seekTo(0, true);
                ytPlayerRef.current.playVideo();
            }
        } else {
            setCurrentIndex(prev => {
                const next = shuffle
                    ? Math.floor(Math.random() * canciones.length)
                    : (prev + 1) % canciones.length;
                return next;
            });
            setIsPlaying(true);
        }
    }, [repeat, shuffle, canciones.length, cancionActual]);

    const emitSync = useCallback((accion, extra = {}) => {
        if (!socket || !cancionActual) return;
        socket.emit("Sync Música App", { 
            accion, 
            cancionId: cancionActual.id, 
            currentTime: currentTime,
            ...extra 
        });
    }, [socket, cancionActual, currentTime]);

    const play = useCallback(() => {
        if (!cancionActual) return;
        if (cancionActual.tipo === "audio" || cancionActual.tipo === "url") {
            audioRef.current?.play().catch(console.error);
        } else {
            ytPlayerRef.current?.playVideo();
        }
        setIsPlaying(true);
        emitSync("play");
    }, [cancionActual, emitSync]);

    const pause = useCallback(() => {
        audioRef.current?.pause();
        ytPlayerRef.current?.pauseVideo();
        setIsPlaying(false);
        emitSync("pause");
    }, [emitSync]);

    const handleVolumeChange = useCallback((v) => {
        setVolume(v);
        if (audioRef.current) audioRef.current.volume = v;
        if (ytPlayerRef.current) ytPlayerRef.current.setVolume(v * 100);
    }, []);

    const playPrev = useCallback(() => {
        if (canciones.length === 0) return;
        setCurrentIndex(prev => (prev === 0 ? canciones.length - 1 : prev - 1));
        setIsPlaying(true);
    }, [canciones.length]);

    const playNext = useCallback(() => {
        if (canciones.length === 0) return;
        setCurrentIndex(prev => (prev + 1) % canciones.length);
        setIsPlaying(true);
    }, [canciones.length]);

    const handleSeek = useCallback((e) => {
        const rect = progressRef.current?.getBoundingClientRect();
        if (!rect || !duration) return;
        const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        const time = pct * duration;
        if (audioRef.current) audioRef.current.currentTime = time;
        if (ytPlayerRef.current) ytPlayerRef.current.seekTo(time, true);
        setCurrentTime(time);
        emitSync("seek", { currentTime: time });
    }, [duration, emitSync]);

    // ============================================
    // 🔍 SEARCH & UPLOAD
    // ============================================

    const searchYouTube = async (query) => {
        if (!query.trim()) return;
        setSearching(true);
        try {
            const apiBase = import.meta.env.VITE_SOCKET_URL || window.location.origin;
            const res = await fetch(`${apiBase}/api/youtube/search?q=${encodeURIComponent(query)}`);
            const data = await res.json();
            setSearchResults(data.items || []);
        } catch (err) {
            console.error("Error search YouTube:", err);
        } finally {
            setSearching(false);
        }
    };

    const addFromSearch = (video) => {
        const videoId = video.id?.videoId || video.id;
        socket?.emit("Subir Canción", {
            titulo: video.snippet?.title || "Video",
            artista: video.snippet?.channelTitle || "YouTube",
            tipo: "youtube",
            contenido: `https://www.youtube.com/watch?v=${videoId}`,
            portada: video.snippet?.thumbnails?.medium?.url || video.snippet?.thumbnails?.default?.url
        });
    };

    const handleSubir = async () => {
        if (!titulo.trim()) return;
        setUploading(true);
        try {
            let contenido = youtubeUrl.trim() || urlStream.trim();
            let tipo = youtubeUrl.trim() ? "youtube" : "url";
            
            if (audioFile) {
                const reader = new FileReader();
                contenido = await new Promise(res => {
                    reader.onload = (e) => res(e.target.result);
                    reader.readAsDataURL(audioFile);
                });
                tipo = "audio";
            }

            let portadaData = portadaPreview;

            socket?.emit("Subir Canción", {
                titulo: titulo.trim(),
                artista: artista.trim() || "Desconocido",
                tipo,
                contenido,
                portada: portadaData
            });

            setTitulo(""); setArtista(""); setYoutubeUrl(""); setUrlStream("");
            setAudioFile(null); setPortadaPreview(null); setTab("cola");
        } catch (e) {
            console.error("Error uploading:", e);
        } finally {
            setUploading(false);
        }
    };

    // ============================================
    // ⏱️ PROGRESS & YOUTUBE API
    // ============================================

    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;
        const update = () => {
            setCurrentTime(audio.currentTime);
            setDuration(audio.duration || 0);
        };
        audio.addEventListener("timeupdate", update);
        audio.addEventListener("loadedmetadata", update);
        audio.addEventListener("ended", handleEnded);
        return () => {
            audio.removeEventListener("timeupdate", update);
            audio.removeEventListener("loadedmetadata", update);
            audio.removeEventListener("ended", handleEnded);
        };
    }, [handleEnded]);

    useEffect(() => {
        if (!cancionActual || cancionActual.tipo !== "youtube") return;
        
        const initYT = () => {
            const videoId = extractYouTubeId(cancionActual.contenido);
            if (!videoId) return;

            if (ytPlayerRef.current) {
                ytPlayerRef.current.loadVideoById(videoId);
                return;
            }

            ytPlayerRef.current = new window.YT.Player(ytContainerRef.current, {
                height: "1", width: "1", videoId,
                playerVars: { autoplay: 0, playsinline: 1 },
                events: {
                    onReady: (e) => {
                        e.target.setVolume(volume * 100);
                        if (isPlaying) e.target.playVideo();
                    },
                    onStateChange: (e) => {
                        if (e.data === window.YT.PlayerState.ENDED) handleEnded();
                    }
                }
            });
        };

        if (!window.YT) {
            const tag = document.createElement("script");
            tag.src = "https://www.youtube.com/iframe_api";
            document.head.appendChild(tag);
            window.onYouTubeIframeAPIReady = initYT;
        } else {
            initYT();
        }

        const interval = setInterval(() => {
            if (ytPlayerRef.current?.getCurrentTime) {
                setCurrentTime(ytPlayerRef.current.getCurrentTime());
                setDuration(ytPlayerRef.current.getDuration() || 0);
            }
        }, 500);
        return () => clearInterval(interval);
    }, [cancionActual, handleEnded, isPlaying, volume]);

    useEffect(() => {
        if (!cancionActual) return;
        if ((cancionActual.tipo === "audio" || cancionActual.tipo === "url") && audioRef.current) {
            audioRef.current.src = cancionActual.contenido;
            audioRef.current.load();
            if (isPlaying) audioRef.current.play().catch(console.error);
        }
    }, [cancionActual, isPlaying]);

    // Montar al abrir se ajusta en el render; al cerrar se espera la animación de salida (300 ms).
    if (open && !show) setShow(true);
    useEffect(() => {
        if (open) return;
        const t = setTimeout(() => setShow(false), 300);
        return () => clearTimeout(t);
    }, [open]);

    if (!show) return null;

    const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

    return createPortal(
        <>
            <div className={`fixed inset-0 bg-black/25 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`} style={{ zIndex: 9998 }} onClick={onClose} />
            <div style={{ zIndex: 9999 }} className={`superficie-fuerte fixed bottom-20 right-4 w-80 overflow-hidden flex flex-col origin-bottom-right transition-[opacity,transform] duration-300 ease-[var(--curva-abrir)] ${open ? "opacity-100 translate-y-0 scale-100" : "opacity-0 translate-y-4 scale-95"}`} role="dialog" aria-label="Música" onClick={e => e.stopPropagation()}>
                <div className="relative flex items-center justify-between px-4 py-3 border-b border-linea">
                    <span className="flex items-center gap-2 text-sm font-semibold"><Music2 size={15} className="text-acento" aria-hidden="true" /> Música</span>
                    <button onClick={onClose} aria-label="Cerrar" className="rounded-ui p-1 text-suave transition-colors hover:bg-campo hover:text-texto cursor-pointer"><X size={15} /></button>
                </div>
                <div className="px-4 pt-4 pb-2 flex flex-col items-center gap-3">
                    <div className="w-32 h-32 rounded-2xl overflow-hidden bg-campo flex items-center justify-center shadow-xl">
                        {cancionActual?.portada ? <img src={cancionActual.portada} className="w-full h-full object-cover" /> : <Music2 size={44} className={`text-acento ${isPlaying ? "animate-pulse" : ""}`} aria-hidden="true" />}
                    </div>
                    <div className="text-center">
                        <p className="text-texto font-bold text-sm truncate max-w-60">{cancionActual?.titulo || "Sin canción"}</p>
                        <p className="text-suave text-xs">{cancionActual?.artista || "—"}</p>
                    </div>
                </div>
                <div className="px-4">
                    <div ref={progressRef} onClick={handleSeek} className="w-full h-1.5 bg-campo rounded-full cursor-pointer">
                        <div className="h-full bg-acento rounded-full transition-all" style={{ width: `${progress}%` }} />
                    </div>
                    <div className="flex justify-between text-xs text-suave mt-1">
                        <span>{formatTime(currentTime)}</span>
                        <span>{formatTime(duration)}</span>
                    </div>
                </div>
                <div className="flex items-center justify-center gap-4 px-4 py-3">
                    <button onClick={() => setShuffle(!shuffle)} aria-label="Aleatorio" aria-pressed={shuffle} className={`rounded-full p-1.5 transition-colors ${shuffle ? "text-acento" : "text-suave hover:text-texto"}`}><Shuffle size={17} /></button>
                    <button onClick={playPrev} aria-label="Anterior" className="rounded-full p-1.5 transition-colors hover:text-acento"><SkipBack size={20} fill="currentColor" /></button>
                    <button onClick={isPlaying ? pause : play} aria-label={isPlaying ? "Pausar" : "Reproducir"} className="flex size-12 items-center justify-center rounded-full bg-acento text-sobre-acento transition-transform hover:scale-105 active:scale-95">{isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" className="ml-0.5" />}</button>
                    <button onClick={playNext} aria-label="Siguiente" className="rounded-full p-1.5 transition-colors hover:text-acento"><SkipForward size={20} fill="currentColor" /></button>
                    <button onClick={() => setRepeat(!repeat)} aria-label="Repetir" aria-pressed={repeat} className={`rounded-full p-1.5 transition-colors ${repeat ? "text-acento" : "text-suave hover:text-texto"}`}><Repeat size={17} /></button>
                </div>
                <div className="flex items-center gap-2 px-4 pb-3 text-suave"><Volume2 size={15} aria-hidden="true" />
                    <input type="range" min="0" max="1" step="0.01" value={volume} onChange={(e) => handleVolumeChange(parseFloat(e.target.value))} aria-label="Volumen" className="flex-1 accent-[var(--acento)]" />
                </div>
                <div className="flex border-t border-linea">
                    {["cola", "subir", "buscar"].map(t => (
                        <button key={t} onClick={() => setTab(t)} className={`flex-1 border-b-2 py-2.5 text-xs font-semibold transition-colors ${tab === t ? "border-acento text-acento" : "border-transparent text-suave hover:text-texto"}`}>{{ cola: "Cola", subir: "Agregar", buscar: "Buscar en YouTube" }[t]}</button>
                    ))}
                </div>
                <div className="max-h-64 overflow-y-auto">
                    {tab === "cola" && <MusicQueue canciones={canciones} currentIndex={currentIndex} onSelect={setCurrentIndex} onRemove={(id) => socket?.emit("Eliminar Canción", { cancionId: id })} />}
                    {tab === "subir" && (
                        <div className="p-4 flex flex-col gap-3">
                            <input type="text" value={titulo} onChange={e => setTitulo(e.target.value)} placeholder="Título" aria-label="Título (obligatorio)" required className="w-full rounded-ui border border-linea bg-campo px-3 py-2 text-xs text-texto placeholder:text-suave focus:border-acento focus:outline-none" />
                            <input type="text" value={artista} onChange={e => setArtista(e.target.value)} placeholder="Artista" className="w-full rounded-ui border border-linea bg-campo px-3 py-2 text-xs text-texto placeholder:text-suave focus:border-acento focus:outline-none" />
                            <input type="text" value={youtubeUrl} onChange={e => setYoutubeUrl(e.target.value)} placeholder="Link de YouTube" className="w-full rounded-ui border border-linea bg-campo px-3 py-2 text-xs text-texto placeholder:text-suave focus:border-acento focus:outline-none" />
                            <button onClick={() => fileInputRef.current.click()} className="flex w-full items-center justify-center gap-2 truncate rounded-ui border border-dashed border-linea py-2 text-xs text-suave transition-colors hover:border-acento hover:text-texto"><Upload size={13} aria-hidden="true" />{audioFile ? audioFile.name : "O subí un MP3 o WAV"}</button>
                            <input ref={fileInputRef} type="file" accept="audio/*" className="hidden" onChange={e => setAudioFile(e.target.files[0])} />
                            <button onClick={handleSubir} disabled={uploading} className="w-full rounded-ui bg-acento py-2 text-xs font-semibold text-sobre-acento transition-opacity hover:opacity-90 disabled:opacity-50">{uploading ? "Subiendo…" : "Agregar a la cola"}</button>
                        </div>
                    )}
                    {tab === "buscar" && (
                        <div className="p-3">
                            <div className="flex gap-2">
                                <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} onKeyDown={e => e.key === "Enter" && searchYouTube(searchQuery)} placeholder="Tema o artista" aria-label="Buscar en YouTube" className="flex-1 rounded-ui border border-linea bg-campo px-3 py-2 text-xs text-texto placeholder:text-suave focus:border-acento focus:outline-none" />
                                <button onClick={() => searchYouTube(searchQuery)} disabled={searching} aria-label="Buscar en YouTube" className="flex size-8 shrink-0 items-center justify-center rounded-ui bg-acento text-sobre-acento disabled:opacity-60">{searching ? <span className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" /> : <Search size={14} />}</button>
                            </div>
                            {searchResults.map(v => (
                                <button key={v.id.videoId} className="entrar-subir mt-1 flex w-full cursor-pointer items-center gap-2.5 rounded-ui p-1.5 text-left transition-colors hover:bg-campo" onClick={() => addFromSearch(v)}>
                                    <img src={v.snippet.thumbnails.default.url} alt="" className="size-10 rounded-md object-cover" />
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-xs text-texto">{v.snippet.title}</span>
                                        <span className="block truncate text-[11px] text-suave">{v.snippet.channelTitle}</span>
                                    </span>
                                    <Plus size={14} className="shrink-0 text-acento" aria-hidden="true" />
                                </button>
                            ))}
                        </div>
                    )}
                </div>
                <div ref={ytContainerRef} className="hidden" />
            </div>
        </>,
        document.body
    );
}