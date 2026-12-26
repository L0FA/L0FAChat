// ============================================
// 🪪 PERFIL - botón de la barra y panel para editar cómo te ven los demás
// ============================================
// El nombre es la cuenta (no cambia). Se edita el apodo, el avatar, el estado y la bio; cada dato opcional
// tiene un interruptor para mostrarlo u ocultarlo. Arriba, una vista previa de lo que ven los demás.

import { useEffect, useRef, useState } from "react";
import { Eye, EyeOff, ImageUp, KeyRound, LogOut, X } from "lucide-react";
import { useChat } from "../hooks/useChat";
import { usePresencia } from "../hooks/usePresencia";
import Avatar from "./Avatar";

const AVATARES = [
    "😀", "😎", "🤓", "🥳", "😇", "🤠", "😺", "🦊", "🐶", "🐼",
    "🦁", "🐨", "🦄", "🐸", "🦋", "🌟", "🔥", "💎", "🎮", "🎸",
    "⚽", "🎨", "🚀", "💡", "🎯", "🏆", "🌈", "❤️", "✨", "🌙",
];
const ESTADOS_RAPIDOS = ["🎧 Escuchando música", "📚 Estudiando", "🎮 Jugando", "💼 Trabajando", "🌙 Durmiendo"];
const LIMITES = { apodo: 32, estado: 80, bio: 280 };
const ERRORES = {
    "muy-largo": "Algún texto pasa el máximo de caracteres.",
    "avatar-invalido": "No pudimos usar esa imagen. Probá con otra foto (JPG, PNG o WebP).",
};
const largo = (t) => [...(t || "")].length;

// Recorta la foto al centro y la achica a 256 px: pesa unos KB en lugar de MB y viaja rápido a todos
function achicarFoto(archivo) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        const url = URL.createObjectURL(archivo);
        img.onload = () => {
            const lado = Math.min(img.width, img.height);
            const canvas = document.createElement("canvas");
            canvas.width = canvas.height = 256;
            canvas.getContext("2d").drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, 256, 256);
            URL.revokeObjectURL(url);
            const webp = canvas.toDataURL("image/webp", 0.85);
            resolve(webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/jpeg", 0.85));
        };
        img.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error("imagen"));
        };
        img.src = url;
    });
}

function Interruptor({ visible, onChange, campo }) {
    return (
        <button
            type="button"
            onClick={() => onChange(!visible)}
            aria-pressed={visible}
            aria-label={`${campo}: ${visible ? "visible para todos" : "solo lo ves vos"}`}
            className={`flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                visible ? "bg-acento/15 text-acento" : "bg-campo text-suave hover:text-texto"
            }`}
        >
            {visible ? <Eye size={13} aria-hidden="true" /> : <EyeOff size={13} aria-hidden="true" />}
            {visible ? "Visible" : "Oculto"}
        </button>
    );
}

function Campo({ id, etiqueta, valor, onChange, visible, onVisible, multilinea = false, placeholder }) {
    const Control = multilinea ? "textarea" : "input";
    const usados = largo(valor);
    return (
        <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-3">
                <label htmlFor={id} className="text-sm font-medium">{etiqueta}</label>
                <Interruptor visible={visible} onChange={onVisible} campo={etiqueta} />
            </div>
            <Control
                id={id}
                value={valor}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                rows={multilinea ? 3 : undefined}
                className="w-full resize-none rounded-ui border border-linea bg-campo px-3 py-2 text-sm text-texto placeholder:text-suave focus:border-acento focus:outline-none"
            />
            <span className={`self-end text-[11px] ${usados > LIMITES[id] ? "text-red-400" : "text-suave"}`}>{usados}/{LIMITES[id]}</span>
        </div>
    );
}

export default function ProfileDropdown({ isAdmin = false, socket = null }) {
    const { user, avatar, perfiles, fusionarPerfiles, updateProfile, logout } = useChat();
    const [open, setOpen] = useState(false);
    const { montado, saliendo } = usePresencia(open);
    const [form, setForm] = useState(null);
    const [aviso, setAviso] = useState(null);
    const [guardando, setGuardando] = useState(false);
    const [pass, setPass] = useState({ actual: "", nueva: "", repetir: "" });
    const [avisoPass, setAvisoPass] = useState(null);
    const fotoRef = useRef(null);
    const panelRef = useRef(null);

    const mio = perfiles[user];
    const avatarActual = mio?.avatar || avatar;
    const nombreVisible = mio?.apodo || user;

    // Al abrir se trae el perfil completo (con lo oculto) para editarlo
    useEffect(() => {
        if (!open || !socket) return;
        socket.emit("Mi Perfil", (res) => {
            if (res?.status !== "ok") return;
            const p = res.perfil;
            setForm({ avatar: p.avatar || avatar || "😀", apodo: p.apodo || "", estado: p.estado || "", bio: p.bio || "", privacidad: p.privacidad });
        });
        panelRef.current?.querySelector("button")?.focus();
        const esc = (e) => e.key === "Escape" && setOpen(false);
        window.addEventListener("keydown", esc);
        return () => window.removeEventListener("keydown", esc);
    }, [open, socket]); // eslint-disable-line react-hooks/exhaustive-deps

    const cambiar = (campo, valor) => {
        setAviso(null);
        setForm((f) => ({ ...f, [campo]: valor }));
    };
    const cambiarPrivacidad = (campo, visible) => cambiar("privacidad", { ...form.privacidad, [campo]: visible });

    const subirFoto = async (e) => {
        const archivo = e.target.files?.[0];
        e.target.value = "";
        if (!archivo) return;
        try {
            cambiar("avatar", await achicarFoto(archivo));
        } catch {
            setAviso({ tipo: "error", texto: ERRORES["avatar-invalido"] });
        }
    };

    const guardar = (e) => {
        e.preventDefault();
        if (Object.entries(LIMITES).some(([k, max]) => largo(form[k]) > max)) return setAviso({ tipo: "error", texto: ERRORES["muy-largo"] });
        setGuardando(true);
        socket?.emit("Actualizar Perfil", form, (res) => {
            setGuardando(false);
            if (res?.status !== "ok") return setAviso({ tipo: "error", texto: ERRORES[res?.motivo] || "No pudimos guardar el perfil. Probá de nuevo." });
            updateProfile(form.avatar);
            fusionarPerfiles([res.perfil]);
            setAviso({ tipo: "ok", texto: "Perfil guardado." });
        });
    };

    // Salir invalida el token en el server; si no responde en 1,5 s, se cierra igual en este dispositivo
    const salir = () => {
        const cerrar = () => { setOpen(false); logout(); };
        if (!socket?.connected) return cerrar();
        const t = setTimeout(cerrar, 1500);
        socket.emit("Cerrar Sesión", {}, () => { clearTimeout(t); cerrar(); });
    };

    const cambiarPassword = () => {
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

    // Vista previa: lo que ven los demás según los interruptores
    const ver = form && {
        apodo: form.privacidad.apodo && form.apodo.trim(),
        estado: form.privacidad.estado && form.estado.trim(),
        bio: form.privacidad.bio && form.bio.trim(),
    };

    return (
        <>
            <button
                onClick={() => setOpen(true)}
                aria-haspopup="dialog"
                aria-label="Tu perfil"
                className="flex shrink-0 cursor-pointer items-center gap-2 rounded-full p-1 transition-colors hover:bg-campo sm:min-w-0 sm:shrink sm:pr-2"
            >
                <Avatar valor={avatarActual} tamaño="size-8 text-lg" />
                <span className="hidden min-w-0 text-left sm:block">
                    <span className="block truncate text-xs font-semibold text-texto">
                        {nombreVisible}
                        {isAdmin && <span className="ml-1" aria-hidden="true">👑</span>}
                    </span>
                    <span className="block max-w-36 truncate text-[10px] text-suave">{mio?.estado || "Mi perfil"}</span>
                </span>
            </button>

            {montado && (
                <div className="fixed inset-0 z-50 flex items-end sm:items-stretch" onClick={() => setOpen(false)}>
                    <div
                        ref={panelRef}
                        role="dialog"
                        aria-modal="true"
                        aria-label="Tu perfil"
                        onClick={(e) => e.stopPropagation()}
                        className={`superficie-fuerte ${saliendo ? "salir" : "entrar-lateral-izq"} m-0 flex max-h-[90dvh] w-full flex-col overflow-hidden text-texto sm:m-3 sm:max-h-none sm:w-[26rem]`}
                    >
                        <header className="flex items-center justify-between gap-4 border-b border-linea px-5 py-4">
                            <h2 className="text-lg font-semibold">Tu perfil</h2>
                            <button onClick={() => setOpen(false)} aria-label="Cerrar" className="rounded-ui p-1.5 text-suave hover:bg-campo hover:text-texto">
                                <X size={16} />
                            </button>
                        </header>

                        {!form ? (
                            <div className="flex flex-1 items-center justify-center p-10" role="status">
                                <span className="size-7 animate-spin rounded-full border-[3px] border-acento border-t-transparent" />
                                <span className="sr-only">Cargando tu perfil…</span>
                            </div>
                        ) : (
                            <form onSubmit={guardar} className="escalonar flex flex-1 flex-col gap-5 overflow-y-auto p-5">
                                <section aria-label="Así te ven los demás" className="rounded-ui border border-linea bg-campo/60 p-4">
                                    <p className="mb-3 text-xs text-suave">Así te ven los demás</p>
                                    <div className="flex items-center gap-3">
                                        <Avatar valor={form.avatar} tamaño="size-14 text-3xl" />
                                        <div className="min-w-0">
                                            <p className="truncate text-lg font-semibold">{ver.apodo || user}</p>
                                            <p className="truncate text-xs text-suave">@{user}</p>
                                            {ver.estado && <p className="mt-1 truncate text-sm">{ver.estado}</p>}
                                        </div>
                                    </div>
                                    {ver.bio && <p className="mt-3 whitespace-pre-line text-sm text-suave">{ver.bio}</p>}
                                </section>

                                <section className="flex flex-col gap-2">
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm font-medium">Avatar</span>
                                        <button type="button" onClick={() => fotoRef.current?.click()} className="flex items-center gap-1.5 rounded-ui px-2 py-1 text-xs font-medium text-acento hover:bg-campo">
                                            <ImageUp size={14} aria-hidden="true" /> Subir foto
                                        </button>
                                        <input ref={fotoRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={subirFoto} />
                                    </div>
                                    <div className="grid grid-cols-10 gap-1">
                                        {AVATARES.map((a) => (
                                            <button
                                                key={a}
                                                type="button"
                                                onClick={() => cambiar("avatar", a)}
                                                aria-pressed={form.avatar === a}
                                                aria-label={`Avatar ${a}`}
                                                className={`aspect-square rounded-ui text-lg transition-transform ${form.avatar === a ? "scale-110 bg-acento/25 ring-1 ring-acento" : "hover:bg-campo"}`}
                                            >
                                                {a}
                                            </button>
                                        ))}
                                    </div>
                                </section>

                                <Campo id="apodo" etiqueta="Apodo" placeholder={user} valor={form.apodo} onChange={(v) => cambiar("apodo", v)}
                                    visible={form.privacidad.apodo} onVisible={(v) => cambiarPrivacidad("apodo", v)} />

                                <div className="flex flex-col gap-2">
                                    <Campo id="estado" etiqueta="Estado" placeholder="¿En qué andás?" valor={form.estado} onChange={(v) => cambiar("estado", v)}
                                        visible={form.privacidad.estado} onVisible={(v) => cambiarPrivacidad("estado", v)} />
                                    <div className="-mt-3 flex flex-wrap gap-1.5">
                                        {ESTADOS_RAPIDOS.map((e) => (
                                            <button key={e} type="button" onClick={() => cambiar("estado", e)} className="rounded-full bg-campo px-2.5 py-1 text-xs text-suave transition-colors hover:text-texto">
                                                {e}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <Campo id="bio" etiqueta="Sobre vos" placeholder="Contá algo de vos" multilinea valor={form.bio} onChange={(v) => cambiar("bio", v)}
                                    visible={form.privacidad.bio} onVisible={(v) => cambiarPrivacidad("bio", v)} />

                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-sm font-medium">Fecha en que te uniste</span>
                                    <Interruptor visible={form.privacidad.creado} onChange={(v) => cambiarPrivacidad("creado", v)} campo="Fecha en que te uniste" />
                                </div>

                                <div className="flex flex-col gap-2">
                                    {aviso && <p role="status" className={`text-sm ${aviso.tipo === "ok" ? "text-acento" : "text-red-400"}`}>{aviso.texto}</p>}
                                    <button type="submit" disabled={guardando} className="rounded-ui bg-acento py-2.5 text-sm font-semibold text-sobre-acento transition-opacity hover:opacity-90 disabled:opacity-60">
                                        {guardando ? "Guardando…" : "Guardar perfil"}
                                    </button>
                                </div>

                                <details className="rounded-ui border border-linea" onToggle={() => setAvisoPass(null)}>
                                    <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2.5 text-sm font-medium transition-colors hover:text-acento">
                                        <KeyRound size={14} aria-hidden="true" /> Cambiar contraseña
                                    </summary>
                                    <div className="entrar-subir flex flex-col gap-2 px-3 pb-3">
                                        {[["actual", "Contraseña actual", "current-password"], ["nueva", "Nueva (al menos 8 caracteres)", "new-password"], ["repetir", "Repetí la nueva", "new-password"]].map(([k, label, ac]) => (
                                            <input
                                                key={k}
                                                type="password"
                                                aria-label={label}
                                                placeholder={label}
                                                autoComplete={ac}
                                                value={pass[k]}
                                                onChange={(e) => setPass((p) => ({ ...p, [k]: e.target.value }))}
                                                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), cambiarPassword())}
                                                className="w-full rounded-ui border border-linea bg-campo px-3 py-2 text-sm text-texto placeholder:text-suave focus:border-acento focus:outline-none"
                                            />
                                        ))}
                                        {avisoPass && <p role="status" className={`text-xs ${avisoPass.tipo === "ok" ? "text-acento" : "text-red-400"}`}>{avisoPass.texto}</p>}
                                        <button type="button" onClick={cambiarPassword} className="rounded-ui bg-campo py-2 text-sm font-semibold transition-colors hover:bg-acento hover:text-sobre-acento">
                                            Guardar contraseña
                                        </button>
                                    </div>
                                </details>

                                <button type="button" onClick={salir} className="flex items-center justify-center gap-2 rounded-ui py-2 text-sm font-medium text-red-400 transition-colors hover:bg-red-500/10">
                                    <LogOut size={14} aria-hidden="true" /> Salir
                                </button>
                            </form>
                        )}
                    </div>
                </div>
            )}
        </>
    );
}
