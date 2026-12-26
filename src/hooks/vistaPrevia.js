import { useSyncExternalStore } from "react";

// Tema que se previsualiza al pasar el mouse por el selector. Vive fuera del contexto del chat a propósito:
// así cambiarlo solo vuelve a dibujar el fondo y el selector, no la lista de mensajes.
let actual = null;
const oyentes = new Set();

export function setVistaPrevia(id) {
    if (id === actual) return;
    actual = id;
    oyentes.forEach((o) => o());
}

const suscribir = (o) => {
    oyentes.add(o);
    return () => oyentes.delete(o);
};

export const useVistaPrevia = () => useSyncExternalStore(suscribir, () => actual);
