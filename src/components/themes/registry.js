// ============================================
// 🎨 REGISTRO DE TEMAS — única fuente de verdad
// ============================================
// Cada tema = fondo animado (crear) + paleta. La paleta se vuelca a variables CSS en <html> (ver useTheme),
// y el estilo de interfaz (glass / lofi / minimal) se combina encima. Para sumar un tema: agregá un objeto acá.
//   acento   color principal (botones, mensajes propios, foco)
//   tinte    color base de los paneles, en "R G B" (se usa con transparencia según el estilo)
//   texto    texto principal · suave: texto secundario
//   claro    true si el fondo es claro (cambia sombras, bordes y contraste)

import { createDefaultAnimation } from "./ThemeDefault";
import { createRosaAnimation } from "./ThemeRosa";
import { createDarkAnimation } from "./ThemeDark";
import { createDarkPinkAnimation } from "./ThemeDarkPink";
import { createNeonAnimation } from "./ThemeNeon";
import { createCyberpunkAnimation } from "./ThemeCyberpunk";
import { createMatrixAnimation } from "./ThemeMatrix";
import { createRetroAnimation } from "./ThemeRetro";
import { createOceanAnimation } from "./ThemeOcean";
import { createForestAnimation } from "./ThemeForest";
import { createVaporwaveAnimation } from "./ThemeVaporwave";
import { createGalaxyAnimation } from "./ThemeGalaxy";
import { createFireAnimation } from "./ThemeFire";

export const TEMAS = [
    { id: "default", nombre: "Clásico", crear: createDefaultAnimation, acento: "#8b7cf6", tinte: "22 20 44", texto: "#eeeaff", suave: "#a49fc4" },
    { id: "rosa", nombre: "Rosa", crear: createRosaAnimation, acento: "#fb7185", tinte: "58 16 34", texto: "#ffe4ea", suave: "#d9a3b1" },
    { id: "dark", nombre: "Oscuro", crear: createDarkAnimation, acento: "#38bdf8", tinte: "16 18 28", texto: "#eef2f7", suave: "#94a3b8" },
    { id: "darkpink", nombre: "Dark Pink", crear: createDarkPinkAnimation, acento: "#ec4899", tinte: "36 12 32", texto: "#fbe2f4", suave: "#c99ab9" },
    { id: "neon", nombre: "Neón", crear: createNeonAnimation, acento: "#22c55e", tinte: "10 22 20", texto: "#dcfce7", suave: "#86b89a" },
    { id: "cyberpunk", nombre: "Cyberpunk", crear: createCyberpunkAnimation, acento: "#f472b6", tinte: "28 8 46", texto: "#fde2f1", suave: "#c49ac0" },
    { id: "matrix", nombre: "Matrix", crear: createMatrixAnimation, acento: "#00e63a", tinte: "0 14 4", texto: "#c9ffd6", suave: "#6fb583" },
    { id: "retro", nombre: "Retro", crear: createRetroAnimation, acento: "#ff4d7d", tinte: "34 14 40", texto: "#ffe7ee", suave: "#c99cb0" },
    { id: "ocean", nombre: "Océano", crear: createOceanAnimation, acento: "#0ea5e9", tinte: "8 30 52", texto: "#e0f2fe", suave: "#8fb5cc" },
    { id: "forest", nombre: "Bosque", crear: createForestAnimation, acento: "#4ade80", tinte: "8 24 12", texto: "#e3f7e8", suave: "#8fb39a" },
    { id: "vaporwave", nombre: "Vaporwave", crear: createVaporwaveAnimation, acento: "#22d3ee", tinte: "40 12 64", texto: "#fbe4ff", suave: "#c2a3d6" },
    { id: "galaxy", nombre: "Galaxia", crear: createGalaxyAnimation, acento: "#a78bfa", tinte: "14 10 34", texto: "#ede9fe", suave: "#a89ccc" },
    { id: "fire", nombre: "Fuego", crear: createFireAnimation, acento: "#f97316", tinte: "34 12 6", texto: "#ffedd5", suave: "#cfa38a" },
];

export const temaPorId = (id) => TEMAS.find((t) => t.id === id) ?? TEMAS[0];

// Estilos de interfaz (la "forma"); se combinan con cualquier tema. Las reglas viven en index.css.
export const ESTILOS = [
    { id: "glass", nombre: "Glass", descripcion: "Paneles translúcidos sobre el fondo animado" },
    { id: "lofi", nombre: "Lo-fi", descripcion: "Redondeado y cálido, con más carácter" },
    { id: "minimal", nombre: "Minimal", descripcion: "Superficies sólidas y el fondo más sutil" },
];
