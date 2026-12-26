import { Database, Picker } from "emoji-picker-element";
import es from "emoji-picker-element/i18n/es";
import datosEmojis from "emoji-picker-element-data/es/cldr/data.json?url";

// Selector de emojis rápido: los datos (en español, así la búsqueda entiende "corazón") se sirven desde el
// propio sitio y se guardan en el navegador; y hay un único selector por sesión que se vuelve a enganchar
// en cada apertura, en lugar de armarse de cero cada vez.
const OPCIONES_EMOJIS = { locale: "es", dataSource: datosEmojis };
const ESTILO_EMOJIS = {
    width: "100%",
    height: "300px",
    // Atado a los tokens del tema: sigue a cualquier tema, también al claro
    "--background": "transparent",
    "--border-color": "var(--linea)",
    "--input-border-color": "var(--linea)",
    "--input-font-color": "var(--texto)",
    "--input-placeholder-color": "var(--suave)",
    "--input-border-radius": "var(--radio)",
    "--indicator-color": "var(--acento)",
    "--outline-color": "var(--acento)",
    "--button-hover-background": "var(--campo)",
    "--button-active-background": "var(--campo)",
    "--category-font-color": "var(--suave)",
    "--border-radius": "0",
};
let selector = null;

export function obtenerSelector() {
    if (!selector) {
        selector = new Picker({ ...OPCIONES_EMOJIS, i18n: es });
        for (const [k, v] of Object.entries(ESTILO_EMOJIS)) selector.style.setProperty(k, v);
    }
    return selector;
}

// Se llama con el navegador libre al entrar al chat: baja los datos una vez y deja el selector armado
export function precargarEmojis() {
    new Database(OPCIONES_EMOJIS).ready().catch(() => {});
    obtenerSelector();
}
