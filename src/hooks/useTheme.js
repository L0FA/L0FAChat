import { useEffect } from "react";
import { useChat } from "../hooks/useChat";
import { TEMAS, ESTILOS, temaPorId } from "../components/themes/registry";
import { setVistaPrevia, useVistaPrevia } from "./vistaPrevia";

// Tema activo, o el que se está previsualizando, y el estilo de interfaz.
export function useTheme() {
    const { theme, changeTheme, estilo, changeEstilo } = useChat();
    const previewTheme = useVistaPrevia();
    const visible = temaPorId(previewTheme ?? theme);
    return { theme, changeTheme, estilo, changeEstilo, previewTheme, setPreviewTheme: setVistaPrevia, temaVisible: visible, TEMAS, ESTILOS };
}

// Vuelca la paleta visible a variables CSS en <html>, junto con data-estilo y data-claro, que index.css usa
// para la forma de la interfaz. Lo llama un componente hoja (ThemeBackground) para no re-renderizar la app.
export function useAplicarTema(visible, estilo) {
    useEffect(() => {
        const root = document.documentElement;
        root.style.setProperty("--acento", visible.acento);
        root.style.setProperty("--tinte", visible.tinte);
        root.style.setProperty("--texto", visible.texto);
        root.style.setProperty("--suave", visible.suave);
        root.dataset.claro = visible.claro ? "true" : "false";
        root.dataset.estilo = estilo;
        root.style.colorScheme = visible.claro ? "light" : "dark";
    }, [visible, estilo]);
}
