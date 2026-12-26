import { useState } from "react";
import { useChat } from "../hooks/useChat";
import Logo from "./Logo";

// Motivos que devuelve el server (server/modules/auth.js) → qué pasó y qué hacer
const MENSAJES = {
    credenciales: "La contraseña no coincide con esa cuenta.",
    "sin-cuenta": "No hay ninguna cuenta con ese nombre. Creala desde «Crear cuenta».",
    "nombre-sin-reclamar": "Ese nombre es de antes de las cuentas. Si es tuyo, reclamalo desde «Crear cuenta» eligiendo una contraseña.",
    "nombre-en-uso": "Ese nombre ya tiene dueño. Si es tuyo, entrá desde «Entrar».",
    "requiere-clave-admin": "Es un nombre de administrador: para crear la cuenta, ingresá la clave de administrador.",
    "admin-sin-clave-configurada": "Ese nombre está reservado para administración y todavía no se puede reclamar.",
    "demasiados-intentos": "Demasiados intentos fallidos. Esperá 10 minutos y probá de nuevo.",
    "sesion-vencida": "Tu sesión venció. Entrá de nuevo.",
    "nombre-invalido": "El nombre tiene que tener entre 2 y 24 caracteres: letras, números, espacios, puntos o guiones.",
    "password-invalida": "La contraseña tiene que tener al menos 8 caracteres.",
    "error-servidor": "No pudimos conectar con el servidor. Probá de nuevo en un momento.",
};

export default function Login() {
    const { login, user, errorAcceso } = useChat();
    const pideClave = errorAcceso === "requiere-clave-admin";
    const [modo, setModo] = useState(() => (["nombre-en-uso", "requiere-clave-admin", "admin-sin-clave-configurada"].includes(errorAcceso) ? "registro" : "entrar"));
    const [nombre, setNombre] = useState(() => sessionStorage.getItem("login-nombre") || "");
    const [password, setPassword] = useState("");
    const [repetir, setRepetir] = useState("");
    const [claveAdmin, setClaveAdmin] = useState("");
    const [recordar, setRecordar] = useState(() => localStorage.getItem("RememberMe") === "true");
    const [errorLocal, setErrorLocal] = useState(null);

    if (user) return null;

    const registro = modo === "registro";
    const error = errorLocal ?? (errorAcceso && (MENSAJES[errorAcceso] ?? MENSAJES["error-servidor"]));

    const handleSubmit = (e) => {
        e.preventDefault();
        if (password.length < 8) return setErrorLocal(MENSAJES["password-invalida"]);
        if (registro && password !== repetir) return setErrorLocal("Las contraseñas no coinciden.");
        setErrorLocal(null);
        login({ nombre: nombre.trim(), password, modo, claveAdmin: claveAdmin || undefined, recordar });
    };

    const campo = "w-full rounded-ui border border-linea bg-campo px-4 py-2.5 text-base text-texto placeholder:text-suave transition-colors focus:border-acento focus:outline-none sm:text-sm";

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ height: "100dvh" }}>
            <main className="superficie-fuerte entrar-modal flex w-full max-w-sm flex-col gap-6 p-7 sm:p-8">
                <header className="flex flex-col gap-3">
                    <h1 aria-label="L0FAChat"><Logo tamaño="size-9" /></h1>
                    <p className="text-sm text-suave">Salas para charlar y escuchar música en grupo, en tiempo real.</p>
                </header>

                <div role="tablist" className="grid grid-cols-2 gap-1 rounded-ui bg-campo p-1">
                    {[["entrar", "Entrar"], ["registro", "Crear cuenta"]].map(([id, label]) => (
                        <button
                            key={id}
                            type="button"
                            role="tab"
                            aria-selected={modo === id}
                            onClick={() => { setModo(id); setErrorLocal(null); }}
                            className={`rounded-[calc(var(--radio)-4px)] py-1.5 text-sm font-medium transition-colors ${modo === id ? "bg-acento text-sobre-acento" : "text-suave hover:text-texto"}`}
                        >
                            {label}
                        </button>
                    ))}
                </div>

                <form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
                    <label className="flex flex-col gap-1.5 text-sm font-medium">
                        Tu nombre
                        <input
                            type="text"
                            value={nombre}
                            onChange={(e) => setNombre(e.target.value)}
                            placeholder={registro ? "Cómo te van a ver los demás" : "El de tu cuenta"}
                            autoComplete="username"
                            required
                            minLength={2}
                            maxLength={24}
                            autoFocus
                            className={campo}
                        />
                    </label>
                    <label className="flex flex-col gap-1.5 text-sm font-medium">
                        Contraseña
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder={registro ? "Al menos 8 caracteres" : ""}
                            autoComplete={registro ? "new-password" : "current-password"}
                            required
                            minLength={8}
                            className={campo}
                        />
                    </label>
                    {registro && (
                        <label className="entrar-subir flex flex-col gap-1.5 text-sm font-medium">
                            Repetí la contraseña
                            <input type="password" value={repetir} onChange={(e) => setRepetir(e.target.value)} autoComplete="new-password" required className={campo} />
                        </label>
                    )}
                    {registro && pideClave && (
                        <label className="entrar-subir flex flex-col gap-1.5 text-sm font-medium">
                            Clave de administrador
                            <input type="password" value={claveAdmin} onChange={(e) => setClaveAdmin(e.target.value)} autoComplete="off" className={campo} />
                        </label>
                    )}
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-suave">
                        <input type="checkbox" checked={recordar} onChange={(e) => setRecordar(e.target.checked)} className="size-4 accent-[var(--acento)]" />
                        Recordar sesión en este dispositivo
                    </label>

                    {error && (
                        <p role="alert" className="entrar-subir rounded-ui border border-red-400/40 bg-red-500/10 px-3 py-2 text-sm">
                            {error}
                        </p>
                    )}

                    <button type="submit" className="mt-1 rounded-ui bg-acento py-2.5 font-semibold text-sobre-acento transition-opacity hover:opacity-90">
                        {registro ? "Crear cuenta y entrar" : "Entrar al chat"}
                    </button>
                </form>
            </main>
        </div>
    );
}
