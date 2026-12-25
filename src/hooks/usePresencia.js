import { useEffect, useState } from "react";

// Mantiene un panel montado mientras corre su animación de salida (.salir en index.css).
// Uso: const { montado, saliendo } = usePresencia(open);  {montado && <div className={saliendo ? "salir" : "entrar-modal"} />}
export function usePresencia(abierto, ms = 160) {
    const [montado, setMontado] = useState(abierto);
    if (abierto && !montado) setMontado(true); // abrir es inmediato (ajuste en el render, sin efecto)
    useEffect(() => {
        if (abierto) return;
        const t = setTimeout(() => setMontado(false), ms);
        return () => clearTimeout(t);
    }, [abierto, ms]);
    return { montado, saliendo: montado && !abierto };
}
