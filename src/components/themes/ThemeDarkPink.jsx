// ============================================
// 💗 TEMA DARK PINK — lámpara de lava
// ============================================
// Gotas de luz rosa que flotan, se acercan y se funden entre sí (metaballs) sobre un fondo casi negro,
// con un halo suave alrededor. Se mueven lento, como la cera de una lámpara de lava.
import { crearShader } from "./shader";

const LAVA = `
void main() {
    vec2 uv = gl_FragCoord.xy / u_res;
    vec2 p = (gl_FragCoord.xy - 0.5 * u_res) / u_res.y;
    float ancho = u_res.x / u_res.y;
    float t = u_t * 0.22;
    float campo = 0.0;
    for (int i = 0; i < 9; i++) {
        float fi = float(i);
        vec2 c = vec2(sin(t * 0.55 + fi * 1.7) * 0.4 * ancho, sin(t * (0.33 + fi * 0.06) + fi * 2.3) * 0.38);
        float r = 0.065 + 0.03 * sin(fi * 3.1);
        campo += r * r / dot(p - c, p - c);
    }
    vec3 col = vec3(0.045, 0.012, 0.045);
    col += vec3(0.5, 0.05, 0.3) * smoothstep(0.1, 1.0, campo) * 0.28;
    // Cera con volumen: el centro de cada gota más claro que el borde
    vec3 cera = mix(vec3(0.5, 0.07, 0.32), vec3(0.95, 0.42, 0.7), smoothstep(1.0, 4.0, campo));
    col = mix(col, cera, smoothstep(0.92, 1.06, campo) * 0.85);

    col *= 1.0 - 0.5 * length(uv - 0.5);
    gl_FragColor = vec4(col, 1.0);
}`;

export const createDarkPinkAnimation = (canvas) => crearShader(canvas, LAVA, { respaldo: "#240c20" });
