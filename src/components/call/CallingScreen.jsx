import { PhoneOff } from "lucide-react";
// ============================================
// 📞 CALLING SCREEN - Pantalla de "Conectando..." mientras se establece la llamada
// Archivo: src/components/call/CallingScreen.jsx
// ============================================

/**
 * Pantalla mostrada mientras se intenta conectar una llamada
 * @param {function} onCancel - Cancelar la llamada
 */
export default function CallingScreen({ onCancel }) {
    return (
        <div className="entrar-fondo fixed inset-0 z-50 flex items-center justify-center bg-black/60" role="status">
            <div className="superficie-fuerte entrar-modal px-10 py-8 text-center text-texto">
                <div className="mx-auto mb-4 size-14 animate-spin rounded-full border-4 border-acento border-t-transparent" />
                <p className="text-lg font-semibold">Llamando…</p>
                <button onClick={onCancel} className="mx-auto mt-5 flex items-center gap-2 rounded-full bg-red-500 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-600">
                    <PhoneOff size={15} aria-hidden="true" /> Cortar
                </button>
            </div>
        </div>
    );
}