import { useRef, useEffect, useState, useCallback } from "react";
import { useChat } from "../hooks/useChat";
import { useSocket } from "../hooks/useSocket";
import { useMessages } from "../hooks/useMessages";
import { useTyping } from "../hooks/useTyping";
import { ArrowDown, ArrowUp, MessagesSquare, Music2, Phone, Settings as SettingsIcon } from "lucide-react";
import Message from "./Message";
import MessageInput from "./MessageInput";
import ThemeSelector from "./ThemeSelector";
import RoomSelector from "./RoomSelector";
import UsersPanel from "./UsersPanel";
import Lightbox from "./Lightbox";
import MusicApp from "./MusicApp";
import VideoCall from "./VideoCall";
import ProfileDropdown from "./ProfileDropdown";
import Settings from "./Settings";
import UserInfoModal from "./UserInfoModal";

// Un mensaje abre grupo (lleva avatar y nombre) si cambia el autor o pasaron más de 5 minutos
const AGRUPAR_MS = 5 * 60 * 1000;
const abreGrupo = (msg, previo) => !previo || previo.user !== msg.user || msg.timestamp - previo.timestamp > AGRUPAR_MS;
const sinMusica = () => {};

export default function Chat() {
    const { user, credenciales, sesionIniciada, accesoRechazado, perfiles, fusionarPerfiles, messages, prependMessages, typingUsers, lightboxSrc, setLightboxSrc, currentRoom, connectedUsers, setConnectedUsers, addUserRoom, adminsList, setAdminsList } = useChat();
    const { socket } = useSocket(credenciales, { onSesion: sesionIniciada, onRechazo: accesoRechazado });

    const { historialListo, hasMore, loadOlder } = useMessages(socket, currentRoom);
    const { onType, stopTyping } = useTyping(socket);
    const [unreadCount, setUnreadCount] = useState(0);
    const [userIsAdminFlag, setUserIsAdminFlag] = useState(() => localStorage.getItem("user-is-admin") === "true");
    const [selectedUserInfo, setSelectedUserInfo] = useState(null);
    const [highlightedMessageId, setHighlightedMessageId] = useState(null);

    const mensajesRef = useRef(null);
    const bottomRef = useRef(null);
    const [isAtBottom, setIsAtBottom] = useState(true);
    const [showScrollBtn, setShowScrollBtn] = useState(false);
    const [loadingOlder, setLoadingOlder] = useState(false);
    const [showMusicApp, setShowMusicApp] = useState(false);
    const [showSettings, setShowSettings] = useState(false);
    const [callTrigger, setCallTrigger] = useState(0);

    

    // Efecto para actualizar título con notificaciones
    useEffect(() => {
        if (unreadCount > 0) {
            document.title = `💬 (${unreadCount}) L0FAChat`;
        } else {
            document.title = "💬 L0FAChat";
        }
    }, [unreadCount]);

    // Botones de la barra: toman color y forma del tema y del estilo (tokens), sin listas de temas a mano
    const iconBtn = "superficie flex size-9 shrink-0 items-center justify-center text-texto transition-colors hover:border-acento hover:text-acento cursor-pointer";

    // Ficha de usuario: abre al instante con el perfil conocido y se completa con el del server
    const handleUserClick = useCallback((username) => {
        const conectado = connectedUsers.some((u) => u.nombre === username);
        const base = { nombre: username, ...perfiles[username], isAdmin: adminsList.includes(username), conectado };
        setSelectedUserInfo(base);
        socket?.emit("Obtener Info Usuario", { targetUser: username }, (res) => {
            if (res?.status !== "ok" || !res.info) return;
            fusionarPerfiles([res.info]);
            setSelectedUserInfo((actual) => (actual?.nombre === username ? { ...base, ...res.info } : actual));
        });
    }, [socket, perfiles, adminsList, connectedUsers, fusionarPerfiles]);

    const handleReplyClick = useCallback((replyToId) => {
        setHighlightedMessageId(replyToId);
        setTimeout(() => setHighlightedMessageId(null), 2000);
    }, []);

    // Perfiles: se actualizan en vivo y se piden una sola vez los de autores que no están conectados
    const pedidosRef = useRef(new Set());
    useEffect(() => {
        if (!socket) return;
        const alActualizar = (perfil) => fusionarPerfiles([perfil]);
        socket.on("Perfil Actualizado", alActualizar);
        return () => socket.off("Perfil Actualizado", alActualizar);
    }, [socket, fusionarPerfiles]);

    useEffect(() => {
        if (!socket) return;
        const faltan = [...new Set(messages.map((m) => m.user))].filter((n) => n && !perfiles[n] && !pedidosRef.current.has(n));
        if (faltan.length === 0) return;
        faltan.forEach((n) => pedidosRef.current.add(n));
        socket.emit("Perfiles", { nombres: faltan }, (res) => {
            if (res?.status === "ok") fusionarPerfiles(res.perfiles);
        });
    }, [socket, messages, perfiles, fusionarPerfiles]);

    // Efecto para contar mensajes no leídos
    useEffect(() => {
        if (!socket || !historialListo) return;
        
        const playNotificationSound = () => {
            const notificationSound = localStorage.getItem("notification-sound") || "default";
            if (notificationSound === "none") return;
            try {
                const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
                if (audioCtx.state === "suspended") audioCtx.resume();
                const oscillator = audioCtx.createOscillator();
                const gainNode = audioCtx.createGain();
                oscillator.connect(gainNode);
                gainNode.connect(audioCtx.destination);
                oscillator.frequency.value = 600;
                gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.2);
                oscillator.start(audioCtx.currentTime);
                oscillator.stop(audioCtx.currentTime + 0.2);
            } catch { /* silence */ }
        };
        
        const handleNewMessage = (msg) => {
            if (msg.user !== user && !isAtBottom) {
                setUnreadCount(prev => prev + 1);
                playNotificationSound();
            } else if (msg.user !== user) {
                playNotificationSound();
            }
        };
        
        socket.on("Mensaje en Chat", handleNewMessage);
        return () => socket.off("Mensaje en Chat", handleNewMessage);
    }, [socket, user, isAtBottom, historialListo]);

    const loadedRef = useRef(false);

    useEffect(() => {
        loadedRef.current = false;
    }, [user]);

    useEffect(() => {
        if (!socket) return;
        
        const loadData = () => {
            if (loadedRef.current) return;
            loadedRef.current = true;
            console.log("📥 [CHAT] Cargando datos...");
            
            if (!socket.connected) {
                setTimeout(loadData, 1000);
                return;
            }
            
            socket.emit("Obtener Mis Salas", (res) => {
                if (res.status === "ok") {
                    console.log("🏠 [CHAT] Salas:", res.salas);
                    const adminSala = res.salas.find(s => s.esAdmin === 1);
                    const isUserAdmin = !!adminSala;
                    setUserIsAdminFlag(isUserAdmin);
                    if (isUserAdmin) localStorage.setItem("user-is-admin", "true");
                    const filtered = res.salas.filter(s => {
                        if (s.id === "sala-admins-global" && !isUserAdmin) return false;
                        return true;
                    });
                    filtered.forEach(s => addUserRoom(s));
                }
            });
        };

        socket.on("connect", loadData);

        socket.on("Login Exitoso", (data) => {
            console.log("🔐 [CHAT] Login Exitoso:", data);
            setUserIsAdminFlag(!!data.isAdmin);
            localStorage.setItem("user-is-admin", data.isAdmin ? "true" : "false");
            if (data.isAdmin && data.user) {
                setAdminsList(prev => prev.includes(data.user) ? prev : [...prev, data.user]);
            }
        });

        const handleUsers = (data) => {
            console.log("👥 [CHAT] Users:", data);
            const users = data.users || data;
            const admins = data.admins || [];
            const normalizedUsers = users.map(u => (typeof u === "string" ? { nombre: u, avatar: null } : { ...u, nombre: u?.nombre }));
            // Deduplicar por nombre
            const uniqueUsers = normalizedUsers.filter((u, i, self) => 
                i === self.findIndex(x => x.nombre === u.nombre)
            );
            setConnectedUsers(uniqueUsers);
            setAdminsList(admins);
            fusionarPerfiles(uniqueUsers.filter((u) => "apodo" in u).map(({ nombre, avatar, apodo, estado, bio, creado }) => ({ nombre, avatar, apodo, estado, bio, creado })));
        };

        socket.on("Users Actualizados", handleUsers);

        return () => {
            socket.off("connect", loadData);
            socket.off("Login Exitoso");
            socket.off("Users Actualizados", handleUsers);
        };
    }, [socket, user, setConnectedUsers, addUserRoom, setAdminsList, fusionarPerfiles]);

    // Scroll al fondo cuando llega un mensaje nuevo
    useEffect(() => {
        if (!historialListo) return;
        const atBottom = isAtBottom;
        setTimeout(() => {
            if (atBottom) {
                const el = mensajesRef.current;
                if (el) el.scrollTop = el.scrollHeight;
                setShowScrollBtn(false);
            } else {
                setShowScrollBtn(true);
            }
        }, 0);
    }, [messages, historialListo]); // eslint-disable-line react-hooks/exhaustive-deps

    // Scroll al fondo al cargar el historial por primera vez
    useEffect(() => {
        if (!historialListo) return;
        setTimeout(() => {
            const el = mensajesRef.current;
            if (el) el.scrollTop = el.scrollHeight;
        }, 50);
    }, [historialListo]);

    // Fijar altura para evitar problemas con teclado en mobile
    useEffect(() => {
        const setHeight = () => {
            const vh = window.visualViewport?.height || window.innerHeight;
            document.documentElement.style.setProperty("--app-height", `${vh}px`);
        };
        setHeight();
        window.addEventListener("resize", setHeight);
        window.addEventListener("orientationchange", () => setTimeout(setHeight, 100));
        if (window.visualViewport) window.visualViewport.addEventListener("resize", setHeight);
        return () => {
            window.removeEventListener("resize", setHeight);
            if (window.visualViewport) window.visualViewport.removeEventListener("resize", setHeight);
        };
    }, []);

    const handleScroll = () => {
        const el = mensajesRef.current;
        if (!el) return;
        const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
        setIsAtBottom(atBottom);
        if (atBottom) setShowScrollBtn(false);
        
        if (socket && messages.length > 0) {
            const visibleMessages = Array.from(el.querySelectorAll('[id^="msg-"]'));
            visibleMessages.forEach(msgEl => {
                const msgId = msgEl.id.replace('msg-', '');
                const msg = messages.find(m => m.id === msgId);
                if (msg && msg.user !== user) {
                    socket.emit("Mensaje Leído", { messageId: msgId });
                }
            });
        }
    };

    const handleLoadOlder = () => {
        const el = mensajesRef.current;
        if (!el) return;
        setLoadingOlder(true);
        const prevHeight = el.scrollHeight;
        loadOlder((msgs) => {
            prependMessages(msgs);
            setLoadingOlder(false);
            requestAnimationFrame(() => {
                el.scrollTop = el.scrollHeight - prevHeight;
            });
        });
    };

    const scrollToBottom = () => {
        const el = mensajesRef.current;
        if (el) el.scrollTop = el.scrollHeight;
        setShowScrollBtn(false);
        setUnreadCount(0);
    };

    return (
        <div
            className="flex flex-col w-full relative overflow-hidden"
            style={{ height: "var(--app-height, 100dvh)" }}
        >
            {/* Header */}
            <header
                className="z-20 flex shrink-0 items-center justify-between gap-2 px-3 py-2"
                style={{ paddingTop: "max(0.5rem, env(safe-area-inset-top))" }}
            >
                <div className="flex min-w-0 items-center gap-2">
                    <ProfileDropdown isAdmin={userIsAdminFlag || adminsList.includes(user)} socket={socket} />
                    <RoomSelector socket={socket} isUserAdmin={userIsAdminFlag} />
                </div>

                <div className="flex items-center gap-1.5">
                    <UsersPanel onUserClick={handleUserClick} />
                    <VideoCall socket={socket} callTrigger={callTrigger} />
                    <button onClick={() => setCallTrigger((t) => t + 1)} aria-label="Llamar a la sala" className={iconBtn}>
                        <Phone size={16} />
                    </button>
                    <button onClick={() => setShowMusicApp((p) => !p)} aria-label="Música" aria-pressed={showMusicApp} className={iconBtn}>
                        <Music2 size={16} />
                    </button>
                    <button onClick={() => setShowSettings((p) => !p)} aria-label="Ajustes" aria-pressed={showSettings} className={iconBtn}>
                        <SettingsIcon size={16} />
                    </button>
                    <ThemeSelector />
                </div>
            </header>

            {/* Mensajes */}
            <div
                ref={mensajesRef}
                onScroll={handleScroll}
                className="flex flex-1 flex-col overflow-y-auto overflow-x-hidden px-3 py-2"
                style={{ overscrollBehavior: "contain" }}
            >
                {/* mt-auto apila los mensajes desde abajo, como en cualquier chat */}
                <div className="mx-auto mt-auto flex w-full max-w-3xl flex-col gap-1">
                {!currentRoom && (
                    <div className="superficie mx-auto mb-[20vh] flex max-w-sm flex-col items-center gap-3 px-8 py-8 text-center">
                        <MessagesSquare size={28} className="text-acento" aria-hidden="true" />
                        <p className="text-lg font-semibold">Elegí una sala para empezar</p>
                        <p className="text-sm text-suave">Abrí el selector de salas, arriba a la izquierda, o creá una nueva para tu grupo.</p>
                    </div>
                )}

                {currentRoom && !historialListo && messages.length === 0 && (
                    <div className="mb-[20vh] flex flex-col items-center gap-3" role="status">
                        <div className="size-8 animate-spin rounded-full border-[3px] border-acento border-t-transparent" />
                        <p className="text-sm text-suave">Cargando mensajes…</p>
                    </div>
                )}

                {hasMore && (
                    <div className="flex justify-center py-2">
                        <button
                            onClick={handleLoadOlder}
                            disabled={loadingOlder}
                            className="superficie flex cursor-pointer items-center gap-1.5 px-4 py-1.5 text-sm text-suave transition-colors hover:text-texto disabled:opacity-50"
                        >
                            <ArrowUp size={14} aria-hidden="true" />
                            {loadingOlder ? "Cargando…" : "Ver mensajes anteriores"}
                        </button>
                    </div>
                )}

                {messages.map((msg, i) => (
                    <Message
                        key={msg.id}
                        message={msg}
                        currentUser={user}
                        socket={socket}
                        onImageClick={setLightboxSrc}
                        onPlayMusic={sinMusica}
                        perfil={perfiles[msg.user]}
                        encabezado={abreGrupo(msg, messages[i - 1])}
                        adminsList={adminsList}
                        isUserAdmin={userIsAdminFlag}
                        onUserClick={handleUserClick}
                        highlightedMessageId={highlightedMessageId}
                        onReplyClick={handleReplyClick}
                    />
                ))}

                {typingUsers.filter(u => u !== user).length > 0 && (
                    <div className="flex w-fit items-center gap-2 px-3 py-2" role="status">
                        <div className="flex gap-1" aria-hidden="true">
                            <span className="size-1.5 animate-bounce rounded-full bg-suave [animation-delay:0ms]" />
                            <span className="size-1.5 animate-bounce rounded-full bg-suave [animation-delay:150ms]" />
                            <span className="size-1.5 animate-bounce rounded-full bg-suave [animation-delay:300ms]" />
                        </div>
                        <span className="text-xs text-suave">
                            {typingUsers.filter(u => u !== user).join(", ")} está escribiendo
                        </span>
                    </div>
                )}
                <div ref={bottomRef} />
                </div>
            </div>

            {showScrollBtn && (
                <button
                    onClick={scrollToBottom}
                    className="fixed bottom-24 left-1/2 z-30 flex -translate-x-1/2 cursor-pointer items-center gap-2 rounded-full bg-acento px-4 py-2 text-sm font-medium text-sobre-acento shadow-lg transition-transform hover:scale-105"
                >
                    <ArrowDown size={14} aria-hidden="true" /> Mensajes nuevos
                </button>
            )}

            <MessageInput
                socket={socket}
                onType={onType}
                stopTyping={stopTyping}
                currentRoom={currentRoom}
            />

            <MusicApp
                socket={socket}
                currentUser={user}
                open={showMusicApp}
                onClose={() => setShowMusicApp(false)}
            />

            <Settings
                open={showSettings}
                onClose={() => setShowSettings(false)}
            />

            {lightboxSrc && (
                <Lightbox src={lightboxSrc} onClose={() => setLightboxSrc(null)} />
            )}

            {selectedUserInfo && (
                <UserInfoModal user={selectedUserInfo} onClose={() => setSelectedUserInfo(null)} />
            )}
        </div>
    );
}