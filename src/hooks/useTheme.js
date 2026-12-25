import { useEffect } from "react";
import { useChat } from "../hooks/useChat";
import { TEMAS, ESTILOS, temaPorId } from "../components/themes/registry";

// Vuelca la paleta del tema activo (o del que se está previsualizando) a variables CSS en <html>,
// junto con data-estilo y data-claro, que index.css usa para la forma de la interfaz.
export function useTheme() {
    const { theme, changeTheme, estilo, changeEstilo, previewTheme, setPreviewTheme } = useChat();
    const visible = temaPorId(previewTheme ?? theme);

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

    return { theme, changeTheme, estilo, changeEstilo, previewTheme, setPreviewTheme, temaVisible: visible, TEMAS, ESTILOS };
}
