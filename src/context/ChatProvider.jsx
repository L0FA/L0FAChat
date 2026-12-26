import { useState, useCallback } from "react";
import { ChatContext } from "./ChatContext";

// Antes la contraseña se guardaba en texto plano en el navegador: se borra de los que la tengan
localStorage.removeItem("UserPassword");

// Token de sesión: en localStorage con "Recordar sesión", en sessionStorage (se borra al cerrar) si no
const leer = (k) => localStorage.getItem(k) || sessionStorage.getItem(k);
const borrarSesion = () => ["chat-token", "NombreUsuario"].forEach((k) => { localStorage.removeItem(k); sessionStorage.removeItem(k); });

export function ChatProvider({ children }) {
    const [user, setUser] = useState(() => (leer("chat-token") ? leer("NombreUsuario") || "" : ""));
    // { token } para una sesión guardada, o { nombre, password, modo, claveAdmin } al entrar o registrarse
    const [credenciales, setCredenciales] = useState(() => (leer("chat-token") ? { token: leer("chat-token") } : null));
    const [errorAcceso, setErrorAcceso] = useState(null);
    const [avatar, setAvatar] = useState(() => localStorage.getItem("UserAvatar") || "😀");
    const [messages, setMessages] = useState([]);
    const [theme, setTheme] = useState(() => localStorage.getItem("chat-theme") || "default");
    const [estilo, setEstilo] = useState(() => localStorage.getItem("chat-estilo") || "glass");
    // Perfiles públicos por nombre (avatar, apodo, estado…): los usan mensajes, conectados y la ficha de usuario
    const [perfiles, setPerfiles] = useState({});
    const [connectedUsers, setConnectedUsers] = useState(() => {
        const saved = localStorage.getItem("connected-users");
        return saved ? JSON.parse(saved) : [];
    });
    const [adminsList, setAdminsList] = useState(() => {
        const saved = localStorage.getItem("admins-list");
        return saved ? JSON.parse(saved) : [];
    });
    const [replyingTo, setReplyingTo] = useState(null);
    const [lightboxSrc, setLightboxSrc] = useState(null);
    const [typingUsers, setTypingUsers] = useState([]);
    const [userRooms, setUserRooms] = useState(() => {
        const saved = localStorage.getItem("user-rooms");
        return saved ? JSON.parse(saved) : [];
    });
    // Siempre iniciar sin sala seleccionada para mostrar el placeholder
    const [currentRoom, setCurrentRoom] = useState(null);

    const handleSetConnectedUsers = useCallback((users) => {
        setConnectedUsers(users);
        localStorage.setItem("connected-users", JSON.stringify(users));
    }, []);

    const handleSetAdminsList = useCallback((admins) => {
        setAdminsList(admins);
        localStorage.setItem("admins-list", JSON.stringify(admins));
    }, []);

    const addMessage = useCallback((msg) => {
        setMessages(prev => {
            const exists = prev.find(m => m.id === msg.id);
            if (exists) {
                if (exists.pending) {
                    return prev.map(m => m.id === msg.id ? { ...msg, pending: false } : m);
                }
                return prev;
            }
            return [...prev, msg];
        });
    }, []);

    const prependMessages = useCallback((msgs) => {
        setMessages(prev => [...msgs, ...prev]);
    }, []);

    const setBatchMessages = useCallback((newMessages) => {
        setMessages(newMessages.sort((a,b) => a.timestamp - b.timestamp));
    }, []);

    const updateMessage = useCallback((id, updates) => {
        setMessages(prev => prev.map(m => m.id === id ? { ...m, ...updates } : m));
    }, []);

    const removeMessage = useCallback((id) => {
        setMessages(prev => prev.map(m =>
            m.id === id ? { ...m, deleted: true, content: "" } : m
        ));
    }, []);

    const updateReaction = useCallback((messageId, emoji, reactUser, action) => {
        setMessages(prev => prev.map(msg => {
            if (msg.id !== messageId) return msg;
            const reactions = { ...(msg.reactions || {}) };
            if (!reactions[emoji]) reactions[emoji] = [];
            if (action === "remove") {
                reactions[emoji] = reactions[emoji].filter(u => u !== reactUser);
            } else {
                if (!reactions[emoji].includes(reactUser)) {
                    reactions[emoji] = [...reactions[emoji], reactUser];
                }
            }
            return { ...msg, reactions };
        }));
    }, []);

    // Mezcla perfiles nuevos; solo reemplaza los que cambiaron, así los mensajes memoizados no se re-renderizan
    const fusionarPerfiles = useCallback((lista) => {
        setPerfiles((prev) => {
            let cambio = false;
            const sig = { ...prev };
            for (const p of lista) {
                if (!p?.nombre) continue;
                const viejo = prev[p.nombre];
                if (!viejo || Object.keys(p).some((k) => p[k] !== viejo[k])) {
                    sig[p.nombre] = { ...viejo, ...p };
                    cambio = true;
                }
            }
            return cambio ? sig : prev;
        });
    }, []);

    const changeTheme = useCallback((name) => {
        setTheme(name);
        localStorage.setItem("chat-theme", name);
    }, []);

    const changeEstilo = useCallback((id) => {
        setEstilo(id);
        localStorage.setItem("chat-estilo", id);
    }, []);

    const changeRoom = useCallback((roomId) => {
        const targetRoom = roomId || "sala-global";
        setCurrentRoom(targetRoom);
        localStorage.setItem("currentRoom", targetRoom);
        setMessages([]);
    }, []);

    const addUserRoom = useCallback((room) => {
        setUserRooms(prev => {
            const exists = prev.find(r => r.id === room.id);
            if (exists) return prev;
            const newRooms = [...prev, room];
            localStorage.setItem("user-rooms", JSON.stringify(newRooms));
            return newRooms;
        });
    }, []);

    const removeUserRoom = useCallback((roomId) => {
        setUserRooms(prev => {
            const newRooms = prev.filter(r => r.id !== roomId);
            localStorage.setItem("user-rooms", JSON.stringify(newRooms));
            return newRooms;
        });
        if (currentRoom === roomId) {
            setCurrentRoom(null);
            localStorage.removeItem("currentRoom");
        }
    }, [currentRoom]);

    const login = useCallback(({ nombre, password, modo = "entrar", claveAdmin, recordar = false }) => {
        localStorage.setItem("RememberMe", recordar ? "true" : "false");
        if (typeof nombre !== "string") return; // protección: siempre llega un objeto con nombre
        sessionStorage.setItem("login-nombre", nombre);
        const savedAvatar = localStorage.getItem("UserAvatar") || "😀";
        setErrorAcceso(null);
        setCredenciales({ nombre, password, modo, claveAdmin, avatar: savedAvatar });
        setUser(nombre);
        setAvatar(savedAvatar);
        // NO cargar sala automáticamente - esperar a que el usuario elija
        setCurrentRoom(null);
        localStorage.setItem("currentRoom", "");
    }, []);

    // El server confirmó la cuenta: se guarda el token (nunca la contraseña) y el nombre tal como figura en la base
    const sesionIniciada = useCallback(({ user: nombre, token, avatar: avatarServer }) => {
        setUser(nombre);
        // El avatar guardado en la cuenta manda sobre el del navegador (otro dispositivo pudo cambiarlo)
        if (avatarServer) {
            setAvatar(avatarServer);
            localStorage.setItem("UserAvatar", avatarServer);
        }
        if (!token) return;
        const store = localStorage.getItem("RememberMe") === "true" ? localStorage : sessionStorage;
        store.setItem("chat-token", token);
        store.setItem("NombreUsuario", nombre);
    }, []);

    const accesoRechazado = useCallback((motivo) => {
        if (motivo === "sesion-vencida") borrarSesion();
        setCredenciales(null);
        setUser("");
        setErrorAcceso(motivo);
    }, []);

    const logout = useCallback(() => {
        borrarSesion();
        setCredenciales(null);
        setUser("");
        setMessages([]);
        setCurrentRoom(null);
    }, []);

    // El nombre es la cuenta y no cambia; esto refleja el avatar propio en la barra
    const updateProfile = useCallback((nuevoAvatar) => {
        if (typeof nuevoAvatar !== "string") return;
        setAvatar(nuevoAvatar);
        localStorage.setItem("UserAvatar", nuevoAvatar);
    }, []);

    const clearMessages = useCallback(() => setMessages([]), []);

    return (
        <ChatContext.Provider value={{
            user, credenciales, login, logout, sesionIniciada, accesoRechazado, errorAcceso, avatar, updateProfile,
            messages, setMessages, setBatchMessages, clearMessages, addMessage, prependMessages, updateMessage, removeMessage, updateReaction,
            theme, changeTheme, estilo, changeEstilo,
            perfiles, fusionarPerfiles,
            connectedUsers, setConnectedUsers: handleSetConnectedUsers,
            adminsList, setAdminsList: handleSetAdminsList,
            replyingTo, setReplyingTo,
            lightboxSrc, setLightboxSrc,
            typingUsers, setTypingUsers,
            currentRoom, changeRoom, userRooms, addUserRoom, removeUserRoom
        }}>
            {children}
        </ChatContext.Provider>
    );
}