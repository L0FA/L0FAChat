// ============================================
// 🌹 TEMA ROSA — seda en movimiento
// ============================================
// Pliegues de seda que ondulan despacio: capas de ondas cruzadas dan la forma y un brillo
// en las crestas simula el reflejo de la tela. De vino oscuro a rosa, sin pasarse de claro.
import { crearShader } from "./shader";

const SEDA = `
void main() {
    vec2 uv = gl_FragCoord.xy / u_res;
    vec2 p = gl_FragCoord.xy / u_res.y;
    float t = u_t * 0.12;
    float a = p.x * 1.3 + p.y * 0.9;
    float w = sin(a * 3.0 + t + 1.5 * sin(p.y * 2.0 - t * 0.7));
    w += 0.6 * sin(a * 5.3 - t * 1.3 + 2.0 * sin(p.x * 1.7 + t * 0.5));
    w += 0.35 * sin((p.x - p.y) * 7.0 + t * 0.8);
    w += 0.15 * sin(a * 13.0 + w * 2.0 - t * 1.6); // arrugas finas de la tela
    w /= 2.1;

    vec3 col = mix(vec3(0.13, 0.025, 0.07), vec3(0.52, 0.13, 0.25), smoothstep(-0.8, 0.9, w));
    col += vec3(1.0, 0.62, 0.70) * pow(0.5 + 0.5 * w, 4.0) * 0.3;
    col *= 0.82 + 0.18 * fbm(p * 3.0 + t * 0.2);

    col *= 1.0 - 0.5 * length(uv - 0.5);
    gl_FragColor = vec4(col, 1.0);
}`;

export const createRosaAnimation = (canvas) => crearShader(canvas, SEDA, { respaldo: "#3a1022" });
