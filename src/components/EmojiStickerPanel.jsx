import { useState, useEffect, useRef, useCallback } from "react";
import { obtenerSelector } from "../utils/selectorEmojis";
import { useTheme } from "../hooks/useTheme";

function SelectorEmojis({ claro, onElegir }) {
    const contenedorRef = useRef(null);
    const onElegirRef = useRef(onElegir);
    useEffect(() => {
        onElegirRef.current = onElegir;
    });

    useEffect(() => {
        const picker = obtenerSelector();
        picker.className = claro ? "light" : "dark";
        const alElegir = (e) => onElegirRef.current(e.detail.unicode);
        picker.addEventListener("emoji-click", alElegir);
        contenedorRef.current.appendChild(picker);
        return () => {
            picker.removeEventListener("emoji-click", alElegir);
            picker.remove();
        };
    }, [claro]);

    return <div ref={contenedorRef} />;
}

const DEFAULT_STICKERS = [
    "😂","😭","🥺","😍","🤣","😊","🙏","💀","❤️","😩",
    "🔥","✨","💯","🎉","👀","😤","🥴","😎","🤡","👑"
];

export default function EmojiStickerPanel({ socket, currentRoom, onEmojiSelect, onClose }) {
    const [tab, setTab] = useState("emojis");
    const [customStickers, setCustomStickers] = useState(() =>
        JSON.parse(localStorage.getItem("customStickers") || "[]")
    );
    const { temaVisible } = useTheme();
    const fileRef = useRef(null);

const sendSticker = useCallback((data, tipo) => {
    socket?.emit("Sticker en Chat", { data, tipo, timestamp: Date.now(), room: currentRoom });
    onClose();
}, [socket, onClose, currentRoom]);

    const handleUpload = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            const src = ev.target.result;
            const saved = JSON.parse(localStorage.getItem("customStickers") || "[]");
            if (!saved.includes(src)) {
                saved.push(src);
                localStorage.setItem("customStickers", JSON.stringify(saved));
                setCustomStickers(saved);
            }
        };
        reader.readAsDataURL(file);
        e.target.value = "";
    };

    return (
        <div className="superficie-fuerte w-[min(23rem,calc(100vw-1.5rem))] overflow-hidden text-texto">

            {/* Tabs */}
            <div className="flex border-b border-linea">
                {[
                    { id: "emojis", label: "Emojis" },
                    { id: "stickers", label: "Stickers" },
                    { id: "gifs", label: "GIFs" }
                ].map(t => (
                    <button
                        key={t.id}
                        onClick={() => setTab(t.id)}
                        aria-pressed={tab === t.id}
                        className={`flex-1 border-b-2 py-2.5 text-xs font-semibold transition-colors ${
                            tab === t.id
                                ? "border-acento text-texto"
                                : "border-transparent text-suave hover:text-texto"
                        }`}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            {/* Tab Emojis */}
            {tab === "emojis" && (
                <SelectorEmojis
                    claro={!!temaVisible.claro}
                    onElegir={(emoji) => {
                        onEmojiSelect(emoji);
                        onClose();
                    }}
                />
            )}

            {/* Tab Stickers */}
            {tab === "stickers" && (
                <div className="flex flex-col">
                    <div className="grid grid-cols-4 gap-1.5 p-3 max-h-64 overflow-y-auto">
                        {DEFAULT_STICKERS.map(emoji => (
                            <button
                                key={emoji}
                                onClick={() => sendSticker(emoji, "emoji")}
                                className="text-3xl text-center hover:scale-125 transition p-1 rounded-lg hover:bg-campo"
                            >
                                {emoji}
                            </button>
                        ))}
                        {customStickers.map((src, i) => (
                            <div key={i} className="relative group">
                                <img
                                    src={src}
                                    onClick={() => sendSticker(src, "image")}
                                    className="w-full aspect-square object-contain rounded-lg cursor-pointer hover:scale-110 transition bg-campo p-1"
                                    alt="sticker"
                                />
                            </div>
                        ))}
                    </div>
                    <div className="border-t border-linea p-2">
                        <button
                            onClick={() => fileRef.current?.click()}
                            className="w-full rounded-ui py-2 text-xs font-medium text-acento transition-colors hover:bg-campo"
                        >
                            + Subir sticker
                        </button>
                        <input
                            ref={fileRef}
                            type="file"
                            accept="image/*,image/gif"
                            className="hidden"
                            onChange={handleUpload}
                        />
                    </div>
                </div>
            )}

            {/* Tab GIFs */}
            {tab === "gifs" && (
                <GifTab socket={socket} onClose={onClose} currentRoom={currentRoom} />
            )}
        </div>
    );
}

function GifTab({ socket, onClose, currentRoom }) {
    const [query, setQuery] = useState("");
    const [gifs, setGifs] = useState([]);
    const [loading, setLoading] = useState(false);
    const searchTimeout = useRef(null);

    const loadGifs = async (q) => {
        setLoading(true);
        try {
            const endpoint = q === "trending"
                ? "/api/giphy/trending"
                : `/api/giphy/search?q=${encodeURIComponent(q)}`;
            const res = await fetch(endpoint);
            const data = await res.json();
            setGifs(data.data || []);
        } catch (err) {
            console.error("Error Giphy:", err);
        } finally {
            setLoading(false);
        }
    };

    // Trending al abrir; va después de declarar loadGifs (antes se usaba antes de existir).
    useEffect(() => {
        // Pedir datos a la API al montar es el uso esperado de un efecto (loadGifs marca loading al arrancar).
        // eslint-disable-next-line react-hooks/set-state-in-effect
        loadGifs("trending");
    }, []);

    const handleSearch = (e) => {
        const q = e.target.value;
        setQuery(q);
        clearTimeout(searchTimeout.current);
        searchTimeout.current = setTimeout(() => {
            loadGifs(q || "trending");
        }, 500);
    };

    const sendGif = (url) => {
        // Solo corre en onClick (ver el botón del GIF); el lint no lo distingue de un cálculo en el render.
        // eslint-disable-next-line react-hooks/purity
        socket?.emit("GIF en Chat", { url, timestamp: Date.now(), room: currentRoom });
        onClose();
    };

    return (
        <div className="flex flex-col">
            <div className="flex gap-2 p-2 border-b border-linea">
                <input
                    type="text"
                    value={query}
                    onChange={handleSearch}
                    placeholder="Buscar GIFs…"
                    className="flex-1 bg-campo text-texto text-sm rounded-lg px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-acento placeholder-gray-500"
                />
            </div>
            <div className="grid grid-cols-2 gap-1 p-2 max-h-64 overflow-y-auto">
                {loading && (
                    <div className="col-span-2 text-center text-suave text-sm py-8">
                        Cargando...
                    </div>
                )}
                {!loading && gifs.map(gif => {
                    const url = gif.images?.fixed_height?.url;
                    const preview = gif.images?.fixed_height_small?.url || url;
                    if (!url) return null;
                    return (
                        <img
                            key={gif.id}
                            src={preview}
                            onClick={() => sendGif(url)}
                            loading="lazy"
                            className="w-full aspect-video object-cover rounded-lg cursor-pointer hover:scale-105 transition bg-campo"
                            alt="gif"
                        />
                    );
                })}
            </div>
            <p className="text-center text-gray-600 text-xs py-1">Powered by GIPHY</p>
        </div>
    );
}