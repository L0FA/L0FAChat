// ============================================
// 🔥 TEMA FUEGO — brasas
// ============================================
// El calor de un fogón que ilumina desde abajo, con lenguas de fuego difusas, y brasas que suben
// en tres profundidades, titilan y se apagan al alejarse. Oscuro arriba para que el chat se lea.
import { crearShader } from "./shader";

const BRASAS = `
void main() {
    vec2 uv = gl_FragCoord.xy / u_res;
    vec2 p = gl_FragCoord.xy / u_res.y;
    float t = u_t;
    vec3 col = vec3(0.03, 0.01, 0.006);

    float n = fbm(vec2(p.x * 2.5, p.y * 2.0 - t * 0.55));
    float llama = smoothstep(0.5, 0.0, uv.y + (n - 0.5) * 0.35);
    col += mix(vec3(0.45, 0.07, 0.02), vec3(1.0, 0.42, 0.08), llama) * llama * 0.5;

    for (int k = 0; k < 3; k++) {
        float fk = float(k);
        float esc = 8.0 + fk * 6.0;
        vec2 cel = vec2(p.x * esc + sin(p.y * 3.0 + t * 0.7 + fk) * 0.6, p.y * esc - t * (1.1 + fk * 0.45));
        vec2 id = floor(cel);
        vec2 f = fract(cel) - 0.5;
        float h = hash(id + fk * 13.0);
        vec2 o = vec2(hash(id + 3.1) - 0.5, hash(id + 7.7) - 0.5) * 0.6;
        float d = length(f - o);
        float brillo = step(0.82, h) * (0.6 + 0.4 * sin(t * 6.0 + h * 40.0)) * (1.0 - uv.y * 0.85);
        col += vec3(1.0, 0.55, 0.15) * smoothstep(0.08, 0.0, d) * brillo * (0.9 - fk * 0.2);
        col += vec3(1.0, 0.35, 0.05) * smoothstep(0.3, 0.0, d) * 0.06 * brillo;
    }

    col *= 1.0 - 0.4 * length(uv - vec2(0.5, 0.2));
    gl_FragColor = vec4(col, 1.0);
}`;

export const createFireAnimation = (canvas) => crearShader(canvas, BRASAS, { respaldo: "#220c06" });
