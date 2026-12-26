import { useState, useRef, useEffect } from "react";
import { useChat } from "../hooks/useChat";
import EmojiStickerPanel from "./EmojiStickerPanel";
import { precargarEmojis } from "../utils/selectorEmojis";
import MediaDropdown from "./MediaDropdown";
import { SendHorizontal, Smile, X } from "lucide-react";
import { usePresencia } from "../hooks/usePresencia";

export default function MessageInput({ socket, onType, stopTyping, currentRoom }) {
    const { replyingTo, setReplyingTo } = useChat();
    const [input, setInput] = useState("");
    const [showEmojiPanel, setShowEmojiPanel] = useState(false);
    const emojis = usePresencia(showEmojiPanel);
    const [sendingId, setSendingId] = useState(null);
    const inputRef = useRef(null);

    // Los emojis se preparan con el navegador libre, así el panel abre al instante la primera vez
    useEffect(() => {
        if (!("requestIdleCallback" in window)) {
            const t = setTimeout(precargarEmojis, 3000);
            return () => clearTimeout(t);
        }
        const id = requestIdleCallback(precargarEmojis, { timeout: 5000 });
        return () => cancelIdleCallback(id);
    }, []);

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        const messageText = input.trim();
        if (!messageText || !socket || !currentRoom || sendingId) return;

        const localId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        setSendingId(localId);

        const payload = {
            id: localId,
            msg: messageText,
            timestamp: Date.now(),
            room: currentRoom,
            ...(replyingTo && {
                replyToId: replyingTo.id,
                replyToUser: replyingTo.user,
                replyToText: replyingTo.text
            })
        };

        socket.emit("Mensaje en Chat", payload);
        setInput("");
        setReplyingTo(null);
        setSendingId(null);
        stopTyping();
        inputRef.current?.focus();
    };

    const handleKeyDown = (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSubmit();
        }
    };

    const handleInputChange = (e) => {
        const val = e.target.value;
        setInput(val);
        
        if (val.length > 0) {
            onType();
        } else {
            stopTyping();
        }
    };

    return (
        <div className="relative mx-auto w-full max-w-3xl px-3 pb-4">
            {replyingTo && (
                <div className="absolute bottom-full left-4 right-4 mb-2 p-3 superficie-fuerte !rounded-b-none border-l-4 !border-l-[var(--acento)] flex items-center justify-between gap-4 entrar-subir">
                    <div className="flex-1 min-w-0">
                        <span className="mb-0.5 block text-xs font-semibold text-acento">Respondiendo a @{replyingTo.user}</span>
                        <p className="truncate text-[0.85rem] text-suave">{replyingTo.text || "Mensaje"}</p>
                    </div>
                    <button 
                        onClick={() => setReplyingTo(null)}
                        aria-label="Cancelar respuesta" className="rounded-full p-1.5 text-suave transition-colors hover:bg-campo hover:text-texto"
                    >
                        <X size={16} />
                    </button>
                </div>
            )}

            <div className={`superficie flex items-end gap-1.5 p-1.5 transition-colors duration-300 focus-within:border-acento ${replyingTo ? "!rounded-t-none border-t-0" : ""}`}>
                <div className="flex items-center gap-1">
                    <button 
                        type="button"
                        onClick={() => setShowEmojiPanel(!showEmojiPanel)}
                        aria-label="Emojis, stickers y GIFs"
                        aria-expanded={showEmojiPanel}
                        className={`flex size-9 items-center justify-center rounded-full transition-colors ${showEmojiPanel ? "bg-campo text-acento" : "text-suave hover:bg-campo hover:text-texto"}`}
                    >
                        <Smile size={19} />
                    </button>
                    
                    <MediaDropdown socket={socket} currentRoom={currentRoom} />
                </div>

                <textarea
                    ref={inputRef}
                    rows="1"
                    value={input}
                    onChange={handleInputChange}
                    onKeyDown={handleKeyDown}
                    placeholder="Escribí un mensaje…"
                    aria-label="Mensaje" className="max-h-32 flex-1 resize-none border-none bg-transparent px-2 py-2 text-[0.95rem] text-texto placeholder:text-suave focus:outline-none"
                    style={{ height: 'auto' }}
                    onInput={(e) => {
                        e.target.style.height = 'auto';
                        e.target.style.height = e.target.scrollHeight + 'px';
                    }}
                />

                <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={!input.trim() || sendingId}
                    aria-label="Enviar" className={`flex size-9 items-center justify-center rounded-full transition-all duration-300 ${input.trim() ? "scale-100 bg-acento text-sobre-acento" : "scale-90 bg-campo text-suave cursor-not-allowed"}`}
                >
                    <SendHorizontal size={17} />
                </button>
            </div>

            {emojis.montado && (
                <div className={`absolute bottom-full left-3 z-50 mb-3 origin-bottom-left ${emojis.saliendo ? "salir" : "entrar-subir"}`}>
                    <EmojiStickerPanel
                        socket={socket}
                        currentRoom={currentRoom}
                        onEmojiSelect={(emoji) => {
                            setInput(prev => prev + emoji);
                            inputRef.current?.focus();
                        }}
                        onClose={() => setShowEmojiPanel(false)}
                    />
                </div>
            )}
        </div>
    );
}
