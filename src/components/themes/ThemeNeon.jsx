// ============================================
// 💚 TEMA NEÓN — tubos de luz
// ============================================
// Cinco tubos de neón, del verde al celeste, que serpentean despacio con su resplandor,
// sobre una grilla apenas visible. El brillo se comprime (tonemap) para que nunca encandile.
import { crearShader } from "./shader";

const TUBOS = `
void main() {
    vec2 uv = gl_FragCoord.xy / u_res;
    vec2 p = (gl_FragCoord.xy - 0.5 * u_res) / u_res.y;
    float t = u_t * 0.3;
    vec3 col = vec3(0.015, 0.04, 0.04);
    for (int i = 0; i < 5; i++) {
        float fi = float(i);
        float y = 0.3 * sin(p.x * (1.2 + fi * 0.35) + t * (0.6 + fi * 0.15) + fi * 1.9) + (fi - 2.0) * 0.13;
        y += 0.05 * sin(p.x * 5.0 - t * 1.7 + fi);
        float d = abs(p.y - y);
        vec3 c = mix(vec3(0.13, 0.95, 0.45), vec3(0.1, 0.72, 0.95), fi / 4.0);
        col += c * (0.0022 / (d + 0.0025)) * 0.5;
        col += c * exp(-d * 26.0) * 0.1;
    }
    vec2 g = abs(fract(gl_FragCoord.xy / (u_res.y * 0.08)) - 0.5);
    col += vec3(0.05, 0.25, 0.18) * 0.07 * step(0.47, max(g.x, g.y));

    col *= 1.0 - 0.55 * length(uv - 0.5);
    col = 1.0 - exp(-col * 1.15);
    gl_FragColor = vec4(col, 1.0);
}`;

export const createNeonAnimation = (canvas) => crearShader(canvas, TUBOS, { respaldo: "#0a1614" });
