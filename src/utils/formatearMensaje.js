// Convierte el texto de un mensaje en HTML seguro: primero escapa todo (antes no se escapaba y un mensaje con
// <img onerror=...> ejecutaba código en el navegador de toda la sala), después agrega links y menciones.

const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const escaparHtml = (texto) => texto.replace(/[&<>"']/g, (c) => ESCAPES[c]);

// Solo http(s): sobre texto ya escapado, la URL no puede cerrar el atributo ni usar javascript:
const linkify = (html) =>
    html.replace(
        /(https?:\/\/[^\s<]+)/g,
        '<a href="$1" target="_blank" rel="noopener noreferrer" class="underline underline-offset-2">$1</a>',
    );

// Solo en el texto, no dentro de las etiquetas: una URL con "@" (x.com/@usuario) no debe romperse
const mencionar = (html, usuarioActual) =>
    html
        .split(/(<[^>]+>)/)
        .map((parte) =>
            parte.startsWith("<")
                ? parte
                : parte.replace(/@(\w+)/g, (match, u) =>
                      u === usuarioActual
                          ? `<mark class="rounded px-1 font-semibold" style="background: color-mix(in srgb, var(--acento) 25%, transparent); color: inherit">${match}</mark>`
                          : `<strong class="font-semibold">${match}</strong>`,
                  ),
        )
        .join("");

export const formatearMensaje = (texto, usuarioActual) => (texto ? mencionar(linkify(escaparHtml(String(texto))), usuarioActual) : "");
