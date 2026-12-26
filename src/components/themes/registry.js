// ============================================
// 🎨 REGISTRO DE TEMAS — única fuente de verdad
// ============================================
// Cada tema = fondo animado (crear(canvas) → { stop }) + paleta. Cada tema crea su propio contexto: 2D o WebGL (shader.js). La paleta se vuelca a variables CSS en <html> (ver useTheme),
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
import { createSakuraAnimation } from "./ThemeSakura";
import { createLluviaAnimation } from "./ThemeLluvia";
import { createAuroraAnimation } from "./ThemeAurora";
import { createClaroAnimation } from "./ThemeClaro";

// Los temas 2D de antes reciben (ctx, canvas); este adaptador les arma el contexto
const dosD = (crear) => (canvas) => crear(canvas.getContext("2d"), canvas);

export const TEMAS = [
    { id: "default", nombre: "Clásico", crear: createDefaultAnimation, acento: "#8b7cf6", tinte: "22 20 44", texto: "#eeeaff", suave: "#a49fc4" },
    { id: "rosa", nombre: "Rosa", crear: createRosaAnimation, acento: "#fb7185", tinte: "58 16 34", texto: "#ffe4ea", suave: "#d9a3b1" },
    { id: "dark", nombre: "Oscuro", crear: createDarkAnimation, acento: "#38bdf8", tinte: "16 18 28", texto: "#eef2f7", suave: "#94a3b8" },
    { id: "darkpink", nombre: "Dark Pink", crear: createDarkPinkAnimation, acento: "#ec4899", tinte: "36 12 32", texto: "#fbe2f4", suave: "#c99ab9" },
    { id: "neon", nombre: "Neón", crear: createNeonAnimation, acento: "#22c55e", tinte: "10 22 20", texto: "#dcfce7", suave: "#86b89a" },
    { id: "cyberpunk", nombre: "Cyberpunk", crear: createCyberpunkAnimation, acento: "#f472b6", tinte: "28 8 46", texto: "#fde2f1", suave: "#c49ac0" },
    { id: "matrix", nombre: "Matrix", crear: dosD(createMatrixAnimation), acento: "#00e63a", tinte: "0 14 4", texto: "#c9ffd6", suave: "#6fb583" },
    { id: "retro", nombre: "Retro", crear: createRetroAnimation, acento: "#ff4d7d", tinte: "34 14 40", texto: "#ffe7ee", suave: "#c99cb0" },
    { id: "ocean", nombre: "Océano", crear: createOceanAnimation, acento: "#0ea5e9", tinte: "8 30 52", texto: "#e0f2fe", suave: "#8fb5cc" },
    { id: "forest", nombre: "Bosque", crear: createForestAnimation, acento: "#4ade80", tinte: "8 24 12", texto: "#e3f7e8", suave: "#8fb39a" },
    { id: "vaporwave", nombre: "Vaporwave", crear: dosD(createVaporwaveAnimation), acento: "#22d3ee", tinte: "40 12 64", texto: "#fbe4ff", suave: "#c2a3d6" },
    { id: "galaxy", nombre: "Galaxia", crear: dosD(createGalaxyAnimation), acento: "#a78bfa", tinte: "14 10 34", texto: "#ede9fe", suave: "#a89ccc" },
    { id: "fire", nombre: "Chimenea", crear: createFireAnimation, acento: "#f97316", tinte: "34 12 6", texto: "#ffedd5", suave: "#cfa38a" },
    { id: "sakura", nombre: "Sakura", crear: dosD(createSakuraAnimation), acento: "#f6a5c8", tinte: "34 18 48", texto: "#fdeaf3", suave: "#c9a5c0" },
    { id: "lluvia", nombre: "Lluvia lo-fi", crear: dosD(createLluviaAnimation), acento: "#f5b971", tinte: "14 20 34", texto: "#e8eefb", suave: "#93a1bd" },
    { id: "aurora", nombre: "Aurora boreal", crear: dosD(createAuroraAnimation), acento: "#5eebb0", tinte: "6 18 30", texto: "#e3fbf2", suave: "#8db5ad" },
    { id: "claro", nombre: "Claro", crear: dosD(createClaroAnimation), claro: true, acento: "#4a63e0", tinte: "248 249 253", texto: "#1d2333", suave: "#5c6579" },
];

export const temaPorId = (id) => TEMAS.find((t) => t.id === id) ?? TEMAS[0];

// Estilos de interfaz (la "forma"); se combinan con cualquier tema. Las reglas viven en index.css.
export const ESTILOS = [
    { id: "glass", nombre: "Glass", descripcion: "Paneles translúcidos sobre el fondo animado" },
    { id: "lofi", nombre: "Lo-fi", descripcion: "Redondeado y cálido, con más carácter" },
    { id: "minimal", nombre: "Minimal", descripcion: "Superficies sólidas y el fondo más sutil" },
];
