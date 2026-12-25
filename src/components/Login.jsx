import { useState, useEffect } from "react";
import { useChat } from "../hooks/useChat";

const ADMIN_USERS = ["Testing", "La Compu Del Admin", "El Celu Del Admin", "Anonimo", "Wachin", "usuariorosa"];

export default function Login() {
    const { login, user } = useChat();
    const [input, setInput] = useState(() => localStorage.getItem("NombreUsuario") || "");
    const [password, setPassword] = useState("");
    const [rememberMe, setRememberMe] = useState(() => localStorage.getItem("RememberMe") === "true");
    const [isAdmin, setIsAdmin] = useState(false);
    
    const handleInputChange = (e) => {
        const value = e.target.value;
        setInput(value);
        setIsAdmin(ADMIN_USERS.includes(value.trim()));
    };

    // useEffect 1 - auto login
    useEffect(() => {
        if (typeof window !== 'undefined' && /iPhone|iPad|iPod|Android/i.test(navigator.userAgent)) return;
        if (rememberMe && localStorage.getItem("NombreUsuario")) {
            const savedPassword = localStorage.getItem("UserPassword") || "";
            login(localStorage.getItem("NombreUsuario"), savedPassword);
        }
    }, [login, rememberMe]);

    // useEffect 2 - cleanup on unload
    useEffect(() => {
        if (typeof window !== 'undefined' && /iPhone|iPad|iPod|Android/i.test(navigator.userAgent)) return;
        const handleBeforeUnload = () => {
            if (!rememberMe) {
                localStorage.removeItem("NombreUsuario");
                localStorage.removeItem("UserPassword");
                localStorage.removeItem("RememberMe");
            }
        };
        window.addEventListener("beforeunload", handleBeforeUnload);
        return () => window.removeEventListener("beforeunload", handleBeforeUnload);
    }, [rememberMe]);

    // useEffect 3 - clear storage if not remembering
    useEffect(() => {
        if (typeof window !== 'undefined' && /iPhone|iPad|iPod|Android/i.test(navigator.userAgent)) return;
        if (!rememberMe) {
            localStorage.removeItem("NombreUsuario");
            localStorage.removeItem("UserPassword");
        }
    }, [rememberMe]);

    // Return early AFTER all hooks
    if (user) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        const nombre = input.trim() || "Invitado";
        
        if (rememberMe) {
            localStorage.setItem("RememberMe", "true");
            localStorage.setItem("NombreUsuario", nombre);
            localStorage.setItem("UserPassword", password);
        } else {
            localStorage.setItem("RememberMe", "false");
            localStorage.removeItem("NombreUsuario");
            localStorage.removeItem("UserPassword");
        }
        
        login(nombre, password);
    };

    const campo = "w-full rounded-ui border border-linea bg-campo px-4 py-2.5 text-base text-texto placeholder:text-suave transition-colors focus:border-acento focus:outline-none sm:text-sm";

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ height: "100dvh" }}>
            <main className="superficie-fuerte flex w-full max-w-sm flex-col gap-6 p-7 sm:p-8">
                <header className="flex flex-col gap-1.5">
                    <h1 className="text-2xl font-bold tracking-tight">L0FAChat</h1>
                    <p className="text-sm text-suave">Salas para charlar y escuchar música en grupo, en tiempo real.</p>
                </header>
                <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                    <label className="flex flex-col gap-1.5 text-sm font-medium">
                        Tu nombre
                        <input
                            type="text"
                            value={input}
                            onChange={handleInputChange}
                            placeholder="Cómo te van a ver los demás"
                            autoComplete="username"
                            autoFocus
                            className={campo}
                        />
                    </label>
                    {/* Hoy solo lo piden los admins; con las cuentas (etapa 2) pasa a ser para todos */}
                    {isAdmin && (
                        <label className="flex flex-col gap-1.5 text-sm font-medium">
                            Contraseña
                            <input
                                type="password"
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                autoComplete="current-password"
                                className={campo}
                            />
                        </label>
                    )}
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-suave">
                        <input
                            type="checkbox"
                            checked={rememberMe}
                            onChange={e => setRememberMe(e.target.checked)}
                            className="size-4 accent-[var(--acento)]"
                        />
                        Recordar sesión en este dispositivo
                    </label>
                    <button type="submit" className="mt-2 rounded-ui bg-acento py-2.5 font-semibold text-sobre-acento transition-opacity hover:opacity-90">
                        Entrar al chat
                    </button>
                </form>
            </main>
        </div>
    );
}