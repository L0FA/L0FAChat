import { useState, useEffect, useRef } from "react";
import { io } from "socket.io-client";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || '';

// credenciales: { token } o { nombre, password, modo, claveAdmin } (ver server/modules/auth.js).
// onSesion recibe { user, avatar, isAdmin, token? }; onRechazo recibe el motivo si el server no deja entrar.
export function useSocket(credenciales, { onSesion, onRechazo } = {}) {
    // La conexión se abre en un efecto y se cierra al desmontar o cambiar de credenciales (en dev,
    // StrictMode monta dos veces: con useMemo quedaban dos sockets y los mensajes se repartían).
    const [socket, setSocket] = useState(null);
    const [connected, setConnected] = useState(false);
    const [isAdmin, setIsAdmin] = useState(false);
    const [loginData, setLoginData] = useState(null);
    // Los callbacks van por ref: cambiar de función no debe reabrir la conexión
    const callbacks = useRef({ onSesion, onRechazo });
    useEffect(() => {
        callbacks.current = { onSesion, onRechazo };
    });

    useEffect(() => {
        if (!credenciales) return;
        const s = io(SOCKET_URL, {
            auth: credenciales,
            transports: ["polling", "websocket"],
            reconnection: true,
            reconnectionAttempts: 10,
            reconnectionDelay: 500,
            reconnectionDelayMax: 2000,
            timeout: 20000,
            forceNew: true,
        });

        s.on("connect", () => setConnected(true));
        s.on("disconnect", () => setConnected(false));
        s.on("connect_error", (err) => {
            // Rechazo del middleware de cuentas: el cliente no reintenta solo; se vuelve al login con el motivo
            if (err.data?.motivo) callbacks.current.onRechazo?.(err.data.motivo);
            else console.error("🔌 [SOCKET] Error de conexión:", err.message);
        });
        s.on("Error", (data) => console.error("Socket error:", data?.message));
        s.on("Login Exitoso", (data) => {
            // Desde acá las reconexiones (cortes de red) usan el token y no vuelven a mandar la contraseña
            if (data.token) s.auth = { token: data.token };
            setLoginData(data);
            setIsAdmin(Boolean(data.isAdmin));
            callbacks.current.onSesion?.(data);
        });

        // Conectarse a un sistema externo (el server) es justo lo que resuelve un efecto
        setSocket(s);
        return () => {
            s.disconnect();
            setSocket(null);
        };
    }, [credenciales]);

    return { socket, connected, isAdmin, loginData };
}
