import React from "react";
import { useChat } from "../hooks/useChat";
import { MusicCard } from "./MusicPanel";
import { formatearMensaje } from "../utils/formatearMensaje";
import Avatar from "./Avatar";

function getUserColor(username) {
    let hash = 0;
    for (let i = 0; i < username.length; i++) {
        hash = username.charCodeAt(i) + ((hash << 5) - hash);
    }
    const h = Math.abs(hash) % 360;
    return `hsl(${h}, 70%, 60%)`;
}

function MessageInner({ message, currentUser, onImageClick, onPlayMusic, adminsList = [], socket, perfil, encabezado = true, isUserAdmin = false, onUserClick, highlightedMessageId, onReplyClick }) {
    const { setReplyingTo } = useChat();
    const isMe = message.user === currentUser;
    const isAdmin = adminsList.includes(message.user);
    const canEdit = isMe || isUserAdmin;
    const userColor = getUserColor(message.user);
    const [showMenu, setShowMenu] = React.useState(false);
    const [menuPosition, setMenuPosition] = React.useState("right");
    const [showReactions, setShowReactions] = React.useState(false);
    const menuRef = React.useRef(null);
    const msgRef = React.useRef(null);

    // El apodo es lo que se muestra; el @nombre (la cuenta) acompaña para que nadie se haga pasar por otro
    const nombreVisible = perfil?.apodo || message.user;


    const isHighlighted = highlightedMessageId === message.id;

    React.useEffect(() => {
        if (isHighlighted && msgRef.current) {
            msgRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
            msgRef.current.classList.add("ring-2", "ring-yellow-400");
            setTimeout(() => msgRef.current?.classList.remove("ring-2", "ring-yellow-400"), 2000);
        }
    }, [isHighlighted]);



    const handleContextMenu = (e) => {
        e.preventDefault();
        const windowWidth = window.innerWidth;
        const clickX = e.clientX;
        const isRightSide = clickX > windowWidth / 2;
        setMenuPosition(isRightSide ? "left" : "right");
        setShowMenu(true);
    };

    const handleEdit = () => {
        setShowMenu(false);
        const newContent = prompt("Editar mensaje:", message.content);
        if (newContent && newContent !== message.content && socket && message.id) {
            socket.emit("Editar Mensaje", { messageId: message.id, newContent }, (res) => {
                if (res?.status !== "ok") {
                    alert("Error al editar mensaje");
                }
            });
        }
    };

    const handleDelete = () => {
        if (socket && message.id) {
            socket.emit("Eliminar Mensaje", { messageId: message.id });
        }
        setShowMenu(false);
    };

    const handleReply = () => {
        setReplyingTo({ id: message.id, user: message.user, text: message.content });
        setShowMenu(false);
    };

    React.useEffect(() => {
        const handleClickOutside = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                setShowMenu(false);
                setShowReactions(false);
            }
        };
        if (showMenu || showReactions) {
            document.addEventListener("click", handleClickOutside);
            return () => document.removeEventListener("click", handleClickOutside);
        }
    }, [showMenu, showReactions]);

    const renderContent = () => {
        if (message.type === "image") {
            return (
                <div className="mt-1 overflow-hidden rounded-xl border border-linea">
                    <img 
                        src={message.content} 
                        alt="Imagen enviada" 
                        className="max-w-full h-auto cursor-zoom-in hover:scale-[1.02] transition-transform duration-300"
                        onClick={() => onImageClick(message.content)}
                    />
                </div>
            );
        }
        if (message.type === "video") {
            return (
                <div className="mt-1 overflow-hidden rounded-xl border border-linea bg-black/20">
                    <video src={message.content} controls className="max-w-full h-auto" />
                </div>
            );
        }
        if (message.type === "audio") {
            return (
                <div className="mt-2 px-1">
                    <audio src={message.content} controls className="w-full h-8 opacity-90" />
                </div>
            );
        }
        if (message.type === "sticker") {
            return (
                <div className="mt-1">
                    <img src={message.content} alt="Sticker" className="w-32 h-32 object-contain drop-shadow-lg" />
                </div>
            );
        }
        if (message.type === "music") {
            return <MusicCard song={message.content} onPlay={onPlayMusic} />;
        }
        
        const htmlContent = formatearMensaje(message.content, currentUser);
        return (
            <p 
                className={`text-[1rem] leading-relaxed wrap-break-word whitespace-pre-wrap`}
                dangerouslySetInnerHTML={{ __html: htmlContent }}
            />
        );
    };

    const handleAddReaction = (emoji) => {
        if (socket && message.id) {
            socket.emit("Agregar Reacción", { messageId: message.id, emoji, user: currentUser });
        }
        setShowReactions(false);
    };

    const reactions = ["👍", "❤️", "😂", "😮", "😢", "🔥", "🎉", "👎"];

    return (
        <div ref={msgRef} className={`group relative flex gap-2 animate-fade-in ${isMe ? "flex-row-reverse" : ""} ${encabezado ? "mt-2.5" : ""}`} onContextMenu={handleContextMenu}>
            {/* Avatar al abrir cada grupo de mensajes; en los siguientes, un hueco del mismo ancho para alinear */}
            {encabezado ? (
                <button
                    type="button"
                    onClick={() => onUserClick?.(message.user)}
                    aria-label={`Ver perfil de ${nombreVisible}`}
                    className="mt-0.5 shrink-0 self-start rounded-full transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento"
                >
                    <Avatar valor={perfil?.avatar} tamaño="size-8 text-base sm:size-9 sm:text-lg" />
                </button>
            ) : (
                <span className="w-8 shrink-0 sm:w-9" aria-hidden="true" />
            )}

            <div className={`flex min-w-0 max-w-[85%] flex-col sm:max-w-[78%] ${isMe ? "items-end" : "items-start"}`}>
            {encabezado && !isMe && (
                <div className="mb-1 ml-1 flex min-w-0 items-baseline gap-1.5">
                    <button
                        type="button"
                        onClick={() => onUserClick?.(message.user)}
                        className="truncate text-[0.78rem] font-bold hover:underline"
                        style={{ color: userColor }}
                    >
                        {nombreVisible}
                    </button>
                    {perfil?.apodo && perfil.apodo !== message.user && <span className="truncate text-[0.7rem] text-suave">@{message.user}</span>}
                    {isAdmin && <span className="rounded-md bg-campo px-1.5 py-0.5 text-[0.65rem] font-medium text-acento">admin</span>}
                </div>
            )}

            <div className={`message-bubble !max-w-full ${isMe ? "message-mine" : "message-other"} ${isHighlighted ? "ring-2 ring-yellow-400" : ""}`}>
                {(message.replyToUser || message.replyToContent) && (
                    <div 
                        onClick={() => onReplyClick?.(message.replyToId)}
                        className="mb-2 cursor-pointer truncate rounded-lg border-l-4 border-current bg-black/15 p-2 text-[0.8rem] opacity-80 transition-opacity hover:opacity-100"
                    >
                        <span className="mb-0.5 block font-semibold">@{message.replyToUser || "Usuario"}</span>
                        {message.replyToContent || message.replyToText || "Mensaje"}
                    </div>
                )}
                
                {renderContent()}
                
                <div className="mt-1.5 flex items-center justify-end gap-2 text-[0.7rem] opacity-70">
                    <span>{new Date(message.timestamp).toLocaleDateString([], { day: '2-digit', month: '2-digit' })} {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    {isMe && (
                        <span aria-label="Enviado">✓✓</span>
                    )}
                </div>

                {/* Acciones rápidas al hover */}
                <div className={`absolute top-0 ${isMe ? "-left-10" : "-right-10"} opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col gap-1`}>
                    <button 
                        onClick={handleReply}
                        aria-label="Responder" className="superficie p-1.5 text-suave transition-colors hover:text-texto"
                        title="Responder"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 17 4 12 9 7"></polyline><path d="M20 18v-2a4 4 0 0 0-4-4H4"></path></svg>
                    </button>
                </div>

                {/* Menú contextual (click derecho) */}
                {showMenu && (
                    <div ref={menuRef} className={`superficie-fuerte entrar-modal absolute top-0 z-50 min-w-[150px] py-1 text-texto ${menuPosition === "left" ? "right-0" : "left-0"}`}>
                        <button onClick={() => { setShowMenu(false); setShowReactions(true); }} className="w-full px-3 py-2 text-left text-sm transition-colors hover:bg-campo">😀 Reaccionar</button>
                        {canEdit && (
                            <button onClick={handleEdit} className="w-full px-3 py-2 text-left text-sm transition-colors hover:bg-campo">✏️ Editar</button>
                        )}
                        <button onClick={handleDelete} className="w-full px-3 py-2 text-left text-sm text-red-400 transition-colors hover:bg-campo">🗑️ Eliminar</button>
                        <button onClick={handleReply} className="w-full px-3 py-2 text-left text-sm transition-colors hover:bg-campo">↩️ Responder</button>
                    </div>
                )}

                {/* Panel de reacciones */}
                {showReactions && (
                    <div className="superficie-fuerte entrar-subir absolute bottom-full z-50 mb-1 flex gap-1 p-1">
                        {reactions.map(emoji => (
                            <button key={emoji} onClick={() => handleAddReaction(emoji)} className="rounded-ui p-1.5 text-lg transition-colors hover:bg-campo">{emoji}</button>
                        ))}
                    </div>
                )}
            </div>
            </div>
        </div>
    );
}

export default React.memo(MessageInner);
