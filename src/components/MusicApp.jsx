// ============================================
// 🎵 MUSIC APP - Cola de música compartida de la sala
// Reproduce YouTube, Spotify (reproductor embebido), audios subidos y links directos.
// Archivo: src/components/MusicApp.jsx
// ============================================
// El panel queda montado aunque esté cerrado: así la música sigue sonando al cerrarlo (antes se cortaba)
// y la apertura se anima con una transición en lugar de aparecer de golpe.

import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { formatTime, extractYouTubeId, spotifyUri, YOUTUBE_REGEX } from "../utils/musicUtils";
import { MusicQueue } from "./music";
import { Music2, Pause, Play, Plus, Repeat, Search, Shuffle, SkipBack, SkipForward, Upload, Volume2, X } from "lucide-react";

// API del reproductor embebido de Spotify: se carga una sola vez, recién cuando suena el primer tema de Spotify
let apiSpotify = null;
function cargarApiSpotify() {
    if (!apiSpotify) {
        apiSpotify = new Promise((resolve) => {
            window.onSpotifyIframeApiReady = resolve;
            const tag = document.createElement("script");
            tag.src = "https://open.spotify.com/embed/iframe-api/v1";
            tag.async = true;
            document.head.appendChild(tag);
        });
    }
    return apiSpotify;
}

export default function MusicApp({ socket, open, onClose }) {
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
    const [searching, setSearching] = useState(false);
    const [avisoAgregar, setAvisoAgregar] = useState(null);

    const [titulo, setTitulo] = useState("");
    const [artista, setArtista] = useState("");
    const [link, setLink] = useState("");
    const [audioFile, setAudioFile] = useState(null);

    const audioRef = useRef(null);
    const ytPlayerRef = useRef(null);
    const ytContainerRef = useRef(null);
    const spotifyContainerRef = useRef(null);
    const spotifyRef = useRef(null);
    const progressRef = useRef(null);
    const fileInputRef = useRef(null);
    const isPlayingRef = useRef(isPlaying);
    const handleEndedRef = useRef(null);
    const finSpotifyRef = useRef(false);

    const cancionActual = canciones.length > 0 ? canciones[currentIndex] : null;
    const esSpotify = cancionActual?.tipo === "spotify";

    useEffect(() => {
        isPlayingRef.current = isPlaying;
    }, [isPlaying]);

    // ============================================
    // 📡 SOCKET SYNC (MÚSICA)
    // ============================================

    useEffect(() => {
        if (!socket) return;

        socket.emit("Cargar Cola Música", (res) => {
            if (res?.status === "ok") setCanciones(res.canciones);
        });

        const handleUpdateList = (list) => setCanciones(Array.isArray(list) ? list : []);
        const handleAdd = (cancion) => setCanciones(prev => [...prev, cancion]);
        const handleRemove = ({ cancionId }) => setCanciones(prev => prev.filter(c => c.id !== cancionId));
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
    // 🎮 CONTROLES
    // ============================================

    const handleEnded = useCallback(() => {
        if (repeat) {
            if (cancionActual?.tipo === "audio" && audioRef.current) {
                audioRef.current.currentTime = 0;
                audioRef.current.play();
            } else if (cancionActual?.tipo === "spotify") {
                spotifyRef.current?.seek(0);
                spotifyRef.current?.resume();
            } else if (ytPlayerRef.current) {
                ytPlayerRef.current.seekTo(0, true);
                ytPlayerRef.current.playVideo();
            }
        } else {
            setCurrentIndex(prev => (shuffle ? Math.floor(Math.random() * canciones.length) : (prev + 1) % canciones.length));
            setIsPlaying(true);
        }
    }, [repeat, shuffle, canciones.length, cancionActual]);

    useEffect(() => {
        handleEndedRef.current = handleEnded;
    }, [handleEnded]);

    const emitSync = useCallback((accion, extra = {}) => {
        if (!socket || !cancionActual) return;
        socket.emit("Sync Música App", { accion, cancionId: cancionActual.id, currentTime, ...extra });
    }, [socket, cancionActual, currentTime]);

    const play = useCallback(() => {
        if (!cancionActual) return;
        if (cancionActual.tipo === "audio" || cancionActual.tipo === "url") {
            audioRef.current?.play().catch(console.error);
        } else if (cancionActual.tipo === "spotify") {
            if (currentTime > 0) spotifyRef.current?.resume();
            else spotifyRef.current?.play();
        } else {
            ytPlayerRef.current?.playVideo();
        }
        setIsPlaying(true);
        emitSync("play");
    }, [cancionActual, currentTime, emitSync]);

    const pause = useCallback(() => {
        audioRef.current?.pause();
        ytPlayerRef.current?.pauseVideo?.();
        spotifyRef.current?.pause();
        setIsPlaying(false);
        emitSync("pause");
    }, [emitSync]);

    const handleVolumeChange = useCallback((v) => {
        setVolume(v);
        if (audioRef.current) audioRef.current.volume = v;
        ytPlayerRef.current?.setVolume?.(v * 100);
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
        const time = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)) * duration;
        if (cancionActual?.tipo === "spotify") spotifyRef.current?.seek(time);
        else if (audioRef.current && cancionActual?.tipo !== "youtube") audioRef.current.currentTime = time;
        else ytPlayerRef.current?.seekTo?.(time, true);
        setCurrentTime(time);
        emitSync("seek", { currentTime: time });
    }, [duration, emitSync, cancionActual]);

    // ============================================
    // 🔍 BUSCAR Y AGREGAR
    // ============================================

    const searchYouTube = async (query) => {
        if (!query.trim()) return;
        setSearching(true);
        try {
            const res = await fetch(`/api/youtube/search?q=${encodeURIComponent(query)}`);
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

    // Un solo campo de link: YouTube, Spotify (tema, álbum, playlist o episodio) o un audio directo.
    // Con Spotify el título y la portada se completan solos.
    const handleSubir = async () => {
        const url = link.trim();
        setAvisoAgregar(null);
        setUploading(true);
        try {
            let tipo, contenido, portada = null, tit = titulo.trim(), art = artista.trim();
            if (audioFile) {
                tipo = "audio";
                contenido = await new Promise((res) => {
                    const reader = new FileReader();
                    reader.onload = (e) => res(e.target.result);
                    reader.readAsDataURL(audioFile);
                });
            } else if (spotifyUri(url)) {
                tipo = "spotify";
                contenido = url;
                const r = await fetch(`/api/spotify/oembed?url=${encodeURIComponent(url)}`);
                if (r.ok) {
                    const datos = await r.json();
                    tit ||= datos.titulo;
                    portada = datos.portada;
                }
                art ||= "Spotify";
            } else if (YOUTUBE_REGEX.test(url)) {
                tipo = "youtube";
                contenido = url;
            } else if (/^https?:\/\//.test(url)) {
                tipo = "url";
                contenido = url;
            } else {
                return setAvisoAgregar("Pegá un link de YouTube o Spotify, o subí un archivo de audio.");
            }
            if (!tit) return setAvisoAgregar("Poné un título para reconocerlo en la cola.");

            socket?.emit("Subir Canción", { titulo: tit, artista: art || "Desconocido", tipo, contenido, portada });
            setTitulo(""); setArtista(""); setLink(""); setAudioFile(null); setTab("cola");
        } catch (e) {
            console.error("Error agregando canción:", e);
            setAvisoAgregar("No pudimos agregarla. Probá de nuevo.");
        } finally {
            setUploading(false);
        }
    };

    // ============================================
    // ⏱️ REPRODUCTORES
    // ============================================

    // Al cambiar de tema se callan los reproductores que no corresponden
    useEffect(() => {
        if (cancionActual?.tipo !== "youtube") ytPlayerRef.current?.pauseVideo?.();
        if (cancionActual?.tipo !== "spotify") spotifyRef.current?.pause();
        if (cancionActual?.tipo !== "audio" && cancionActual?.tipo !== "url") audioRef.current?.pause();
    }, [cancionActual]);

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
                        if (isPlayingRef.current) e.target.playVideo();
                    },
                    onStateChange: (e) => {
                        if (e.data === window.YT.PlayerState.ENDED) handleEndedRef.current?.();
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
    }, [cancionActual]); // eslint-disable-line react-hooks/exhaustive-deps

    // Spotify: reproductor embebido controlado por su API (play, pausa, adelantar y fin del tema)
    useEffect(() => {
        const uri = esSpotify ? spotifyUri(cancionActual.contenido) : null;
        if (!uri) return;
        let cancelado = false;
        finSpotifyRef.current = false;
        cargarApiSpotify().then((api) => {
            if (cancelado) return;
            if (spotifyRef.current) {
                spotifyRef.current.loadUri(uri);
                if (isPlayingRef.current) spotifyRef.current.play();
                return;
            }
            const destino = document.createElement("div");
            spotifyContainerRef.current.replaceChildren(destino);
            api.createController(destino, { uri, width: "100%", height: 152 }, (ctrl) => {
                spotifyRef.current = ctrl;
                ctrl.addListener("ready", () => {
                    if (isPlayingRef.current) ctrl.play();
                });
                ctrl.addListener("playback_update", ({ data }) => {
                    setCurrentTime(data.position / 1000);
                    setDuration(data.duration / 1000);
                    if (!finSpotifyRef.current && data.duration > 0 && data.position >= data.duration - 800) {
                        finSpotifyRef.current = true;
                        handleEndedRef.current?.();
                    }
                });
            });
        });
        return () => {
            cancelado = true;
        };
    }, [cancionActual, esSpotify]);

    useEffect(() => {
        if (!cancionActual) return;
        if ((cancionActual.tipo === "audio" || cancionActual.tipo === "url") && audioRef.current) {
            audioRef.current.src = cancionActual.contenido;
            audioRef.current.load();
            if (isPlayingRef.current) audioRef.current.play().catch(console.error);
        }
    }, [cancionActual]);

    // Escape cierra el panel
    useEffect(() => {
        if (!open) return;
        const esc = (e) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", esc);
        return () => window.removeEventListener("keydown", esc);
    }, [open, onClose]);

    const progress = duration > 0 ? (currentTime / duration) * 100 : 0;
    const campo = "w-full rounded-ui border border-linea bg-campo px-3 py-2 text-xs text-texto placeholder:text-suave focus:border-acento focus:outline-none";

    return createPortal(
        <>
            <audio ref={audioRef} preload="metadata" className="hidden" />
            <div className={`fixed inset-0 bg-black/25 transition-opacity duration-300 ${open ? "opacity-100" : "pointer-events-none opacity-0"}`} style={{ zIndex: 9998 }} onClick={onClose} aria-hidden="true" />
            <div
                style={{ zIndex: 9999 }}
                data-abierto={open}
                inert={!open}
                className={`panel-musica superficie-fuerte fixed bottom-20 right-4 flex w-[min(20rem,calc(100vw-2rem))] flex-col overflow-hidden ${open ? "escalonar" : ""}`}
                role="dialog"
                aria-label="Música"
                onClick={e => e.stopPropagation()}
            >
                <div className="relative flex items-center justify-between border-b border-linea px-4 py-3">
                    <span className="flex items-center gap-2 text-sm font-semibold"><Music2 size={15} className="text-acento" aria-hidden="true" /> Música</span>
                    <button onClick={onClose} aria-label="Cerrar" className="cursor-pointer rounded-ui p-1 text-suave transition-colors hover:bg-campo hover:text-texto"><X size={15} /></button>
                </div>

                <div className="flex flex-col items-center gap-3 px-4 pb-2 pt-4">
                    {/* Spotify muestra su propio reproductor; el resto, la portada */}
                    <div ref={spotifyContainerRef} className={`w-full overflow-hidden rounded-xl ${esSpotify ? "" : "hidden"}`} />
                    {!esSpotify && (
                        <div className={`flex size-32 items-center justify-center overflow-hidden rounded-2xl bg-campo shadow-xl transition-transform duration-500 ${isPlaying ? "scale-100" : "scale-95"}`}>
                            {cancionActual?.portada ? <img src={cancionActual.portada} alt="" className="size-full object-cover" /> : <Music2 size={44} className={`text-acento ${isPlaying ? "animate-pulse" : ""}`} aria-hidden="true" />}
                        </div>
                    )}
                    <div className="text-center">
                        <p className="max-w-60 truncate text-sm font-bold text-texto">{cancionActual?.titulo || "Sin canción"}</p>
                        <p className="text-xs text-suave">{cancionActual?.artista || "—"}</p>
                    </div>
                </div>

                <div className="px-4">
                    <div ref={progressRef} onClick={handleSeek} className="h-1.5 w-full cursor-pointer rounded-full bg-campo">
                        <div className="h-full rounded-full bg-acento transition-all" style={{ width: `${progress}%` }} />
                    </div>
                    <div className="mt-1 flex justify-between text-xs text-suave">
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
                        <div key="subir" className="entrar-subir flex flex-col gap-3 p-4">
                            <input type="url" value={link} onChange={e => { setLink(e.target.value); setAvisoAgregar(null); }} placeholder="Link de YouTube o Spotify" aria-label="Link de YouTube o Spotify" className={campo} />
                            <input type="text" value={titulo} onChange={e => setTitulo(e.target.value)} placeholder={spotifyUri(link) ? "Título (se completa solo)" : "Título"} aria-label="Título" className={campo} />
                            <input type="text" value={artista} onChange={e => setArtista(e.target.value)} placeholder="Artista" aria-label="Artista" className={campo} />
                            <button onClick={() => fileInputRef.current.click()} className="flex w-full items-center justify-center gap-2 truncate rounded-ui border border-dashed border-linea py-2 text-xs text-suave transition-colors hover:border-acento hover:text-texto"><Upload size={13} aria-hidden="true" />{audioFile ? audioFile.name : "O subí un MP3 o WAV"}</button>
                            <input ref={fileInputRef} type="file" accept="audio/*" className="hidden" onChange={e => setAudioFile(e.target.files[0])} />
                            {avisoAgregar && <p role="status" className="text-xs text-red-400">{avisoAgregar}</p>}
                            {spotifyUri(link) && <p className="text-[11px] text-suave">Quien no tenga sesión iniciada en Spotify escucha una vista previa de 30 segundos.</p>}
                            <button onClick={handleSubir} disabled={uploading} className="w-full rounded-ui bg-acento py-2 text-xs font-semibold text-sobre-acento transition-opacity hover:opacity-90 disabled:opacity-50">{uploading ? "Agregando…" : "Agregar a la cola"}</button>
                        </div>
                    )}
                    {tab === "buscar" && (
                        <div key="buscar" className="entrar-subir p-3">
                            <div className="flex gap-2">
                                <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} onKeyDown={e => e.key === "Enter" && searchYouTube(searchQuery)} placeholder="Tema o artista" aria-label="Buscar en YouTube" className={`flex-1 ${campo}`} />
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
