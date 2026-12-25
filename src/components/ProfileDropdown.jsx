import { useState, useRef, useEffect } from "react";
import { useChat } from "../hooks/useChat";
import { KeyRound, LogOut, Pencil } from "lucide-react";

const AVATAR_OPTIONS = [
    "😀", "😎", "🤓", "🥳", "😇", "🤠", "😺", "🦊", "🐶", "🐼",
    "🦁", "🐨", "🦄", "🐸", "🦋", "🌟", "🔥", "💎", "🎮", "🎸",
    "⚽", "🎨", "🚀", "💡", "🎯", "🏆", "🌈", "❤️", "✨", "🌙"
];

export default function ProfileDropdown({ isAdmin = false, socket = null }) {
    const { user, avatar, updateProfile, logout } = useChat();
    const [open, setOpen] = useState(false);
    const [visible, setVisible] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [pass, setPass] = useState({ actual: "", nueva: "", repetir: "" });
    const [avisoPass, setAvisoPass] = useState(null);
    const [newAvatar, setNewAvatar] = useState(avatar);
    const [avatarMode, setAvatarMode] = useState("emoji");
    const fileInputRef = useRef(null);
    const dropdownRef = useRef(null);

    useEffect(() => {
        if (open) {
            setTimeout(() => {
                setVisible(true);

                setNewAvatar(avatar || "😀");
            }, 0);
        }
    }, [open, user, avatar]);

    const handleClose = () => {
        setVisible(false);
        setTimeout(() => { setOpen(false); setEditMode(false); }, 200);
    };

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                handleClose();
            }
        };
        if (open) document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [open]);

    const handleSave = () => {
        updateProfile(newAvatar);
        
        // Enviar avatar al servidor SIEMPRE (si hay un socket)
        if (socket && newAvatar) {
            console.log("📤 Enviando avatar al servidor...", newAvatar.substring(0, 30), "...");
            socket.emit("Actualizar Avatar", { avatar: newAvatar }, (res) => {
                console.log("📤 Respuesta del servidor:", res);
            });
        } else {
            console.log("⚠️ No se envía avatar - socket:", !!socket, "newAvatar:", !!newAvatar);
        }
        
        setEditMode(false);
    };

    // Salir invalida el token en el server; si no responde en 1,5 s, se cierra igual en este dispositivo
    const handleLogout = () => {
        const cerrar = () => { logout(); handleClose(); };
        if (!socket?.connected) return cerrar();
        const t = setTimeout(cerrar, 1500);
        socket.emit("Cerrar Sesión", {}, () => { clearTimeout(t); cerrar(); });
    };

    const cambiarPassword = (e) => {
        e.preventDefault();
        if (pass.nueva.length < 8) return setAvisoPass({ tipo: "error", texto: "La nueva contraseña tiene que tener al menos 8 caracteres." });
        if (pass.nueva !== pass.repetir) return setAvisoPass({ tipo: "error", texto: "Las contraseñas nuevas no coinciden." });
        socket?.emit("Cambiar Contraseña", { actual: pass.actual, nueva: pass.nueva }, (res) => {
            if (res?.status === "ok") {
                setPass({ actual: "", nueva: "", repetir: "" });
                setAvisoPass({ tipo: "ok", texto: "Listo: contraseña cambiada. Se cerraron tus otras sesiones." });
            } else {
                setAvisoPass({ tipo: "error", texto: res?.motivo === "credenciales" ? "La contraseña actual no es correcta." : "No pudimos cambiarla. Probá de nuevo." });
            }
        });
    };
    const currentAvatar = avatar || "😀";
    const isCurrentImageAvatar = currentAvatar.startsWith("data:image");

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                onClick={() => open ? handleClose() : setOpen(true)}
                className="flex items-center gap-2 px-2 py-1.5 rounded-full hover:bg-campo transition cursor-pointer"
            >
                {isCurrentImageAvatar ? (
                    <img src={currentAvatar} alt="Avatar" className="w-8 h-8 rounded-full object-cover shadow" />
                ) : (
                    <div className="w-8 h-8 rounded-full bg-acento flex items-center justify-center text-lg shadow">
                        {currentAvatar}
                    </div>
                )}
                <div className="text-left">
                    <p className="text-xs font-semibold text-texto">
                        {user}
                        {isAdmin && <span className="ml-1 text-yellow-300">👑</span>}
                    </p>
                    <p className="text-[10px] text-suave">
                        {isAdmin ? "Admin" : "Mi perfil"}
                    </p>
                </div>
            </button>

            {open && (
                <div
                    style={{
                        opacity: visible ? 1 : 0,
                        transform: visible ? "translateY(0) scale(1)" : "translateY(8px) scale(0.97)",
                        transition: "opacity 0.22s ease, transform 0.26s var(--curva-abrir)"
                    }}
                    className="superficie-fuerte absolute top-12 left-0 z-50 w-72 origin-top-left p-4 text-texto"
                >
                    {!editMode ? (
                        <div className="flex flex-col gap-4">
                            <div className="flex items-center gap-3">
                                {isCurrentImageAvatar ? (
                                    <img src={currentAvatar} alt="Avatar" className="w-14 h-14 rounded-full object-cover shadow-lg" />
                                ) : (
                                    <div className="w-14 h-14 rounded-full bg-acento flex items-center justify-center text-3xl shadow-lg">
                                        {currentAvatar}
                                    </div>
                                )}
                                <div>
                                    <p className="text-texto font-bold text-lg">{user}</p>
                                    <p className="text-suave text-xs">En línea</p>
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => setEditMode(true)}
                                    className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-ui bg-campo px-3 py-2 text-sm font-medium transition-colors hover:bg-acento hover:text-sobre-acento"
                                >
                                    <Pencil size={14} aria-hidden="true" /> Cambiar avatar
                                </button>
                                <button
                                    onClick={handleLogout}
                                    className="flex cursor-pointer items-center justify-center gap-2 rounded-ui bg-campo px-3 py-2 text-sm font-medium text-red-400 transition-colors hover:bg-red-500/15"
                                >
                                    <LogOut size={14} aria-hidden="true" /> Salir
                                </button>
                            </div>

                            <details className="group rounded-ui border border-linea" onToggle={() => setAvisoPass(null)}>
                                <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 text-sm font-medium transition-colors hover:text-acento">
                                    <KeyRound size={14} aria-hidden="true" /> Cambiar contraseña
                                </summary>
                                <form onSubmit={cambiarPassword} className="entrar-subir flex flex-col gap-2 px-3 pb-3">
                                    {[["actual", "Contraseña actual", "current-password"], ["nueva", "Nueva (al menos 8 caracteres)", "new-password"], ["repetir", "Repetí la nueva", "new-password"]].map(([k, label, ac]) => (
                                        <input
                                            key={k}
                                            type="password"
                                            aria-label={label}
                                            placeholder={label}
                                            autoComplete={ac}
                                            value={pass[k]}
                                            onChange={(e) => setPass((p) => ({ ...p, [k]: e.target.value }))}
                                            className="w-full rounded-ui border border-linea bg-campo px-3 py-2 text-sm text-texto placeholder:text-suave focus:border-acento focus:outline-none"
                                        />
                                    ))}
                                    {avisoPass && (
                                        <p role="status" className={`text-xs ${avisoPass.tipo === "ok" ? "text-acento" : "text-red-400"}`}>{avisoPass.texto}</p>
                                    )}
                                    <button type="submit" className="rounded-ui bg-acento py-2 text-sm font-semibold text-sobre-acento transition-opacity hover:opacity-90">
                                        Guardar contraseña
                                    </button>
                                </form>
                            </details>
                        </div>
                    ) : (
                        <div className="flex flex-col gap-4">
                            <p className="text-texto text-sm font-bold"><Pencil size={14} aria-hidden="true" /> Editar perfil</p>
                            <div className="flex flex-col gap-2">
                                <label className="text-suave text-xs">Tu avatar</label>
                                <div className="flex gap-2 mb-2">
                                    <button
                                        onClick={() => setAvatarMode("emoji")}
                                        className={`flex-1 text-xs px-2 py-1.5 rounded-lg transition cursor-pointer ${
                                            avatarMode === "emoji" ? "bg-acento/50 border border-acento" : "bg-campo"
                                        }`}
                                    >
                                        😊 Emoji
                                    </button>
                                    <button
                                        onClick={() => setAvatarMode("photo")}
                                        className={`flex-1 text-xs px-2 py-1.5 rounded-lg transition cursor-pointer ${
                                            avatarMode === "photo" ? "bg-acento/50 border border-acento" : "bg-campo"
                                        }`}
                                    >
                                        📷 Foto
                                    </button>
                                </div>
                                {avatarMode === "emoji" ? (
                                    <div className="grid grid-cols-6 gap-2 max-h-32 overflow-y-auto p-1">
                                        {AVATAR_OPTIONS.map((a) => (
                                            <button
                                                key={a}
                                                onClick={() => setNewAvatar(a)}
                                                className={`text-2xl p-1 rounded-lg transition cursor-pointer ${
                                                    newAvatar === a 
                                                        ? "bg-acento/50 scale-110" 
                                                        : "hover:bg-campo"
                                                }`}
                                            >
                                                {a}
                                            </button>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center gap-2">
                                        {newAvatar && newAvatar.startsWith("data:image") ? (
                                            <div className="relative">
                                                <img src={newAvatar} alt="Avatar" className="w-20 h-20 rounded-full object-cover border-2 border-acento" />
                                                <button
                                                    onClick={() => setNewAvatar("")}
                                                    className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs"
                                                >
                                                    ✕
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="w-20 h-20 rounded-full bg-campo flex items-center justify-center text-4xl">
                                                👤
                                            </div>
                                        )}
                                        <input
                                            type="file"
                                            ref={fileInputRef}
                                            accept="image/*"
                                            className="hidden"
                                            onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                if (file) {
                                                    const reader = new FileReader();
                                                    reader.onloadend = () => {
                                                        setNewAvatar(reader.result);
                                                    };
                                                    reader.readAsDataURL(file);
                                                }
                                            }}
                                        />
                                        <button
                                            onClick={() => fileInputRef.current?.click()}
                                            className="cursor-pointer rounded-ui bg-campo px-3 py-1.5 text-xs font-medium transition-colors hover:bg-acento hover:text-sobre-acento"
                                        >
                                            {newAvatar && newAvatar.startsWith("data:image") ? "Cambiar foto" : "Subir foto"}
                                        </button>
                                    </div>
                                )}
                            </div>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => setEditMode(false)}
                                    className="flex-1 cursor-pointer rounded-ui bg-campo px-3 py-2 text-xs font-medium transition-colors hover:text-texto"
                                >
                                    Cancelar
                                </button>
                                <button
                                    onClick={handleSave}
                                    className="flex-1 cursor-pointer rounded-ui bg-acento px-3 py-2 text-xs font-semibold text-sobre-acento transition-opacity hover:opacity-90"
                                >
                                    Guardar
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}