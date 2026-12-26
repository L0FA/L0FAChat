// ============================================
// 🌊 TEMA OCÉANO — bajo el agua
// ============================================
// Rayos de sol que entran desde la superficie y se mueven con el oleaje, el reflejo ondulante de
// la superficie (cáusticas) y partículas que suben despacio. Del azul hondo al turquesa.
import { crearShader } from "./shader";

const AGUA = `
void main() {
    vec2 uv = gl_FragCoord.xy / u_res;
    vec2 p = gl_FragCoord.xy / u_res.y;
    float t = u_t;
    vec3 col = mix(vec3(0.01, 0.05, 0.12), vec3(0.03, 0.27, 0.42), pow(uv.y, 1.7));

    float x = (uv.x - 0.5) * (1.0 + (1.0 - uv.y) * 0.7);
    float rayos = (sin(x * 21.0 + t * 0.22) * 0.5 + 0.5) * (sin(x * 12.5 - t * 0.17 + 1.3) * 0.5 + 0.5);
    col += vec3(0.35, 0.75, 0.9) * pow(rayos, 3.0) * smoothstep(0.05, 1.0, uv.y) * 0.24;

    vec2 c = p * 4.0 + vec2(t * 0.05, 0.0);
    float cau = 0.0;
    for (int i = 0; i < 3; i++) {
        float fi = float(i);
        c += vec2(sin(c.y * 1.3 + t * 0.35 + fi), cos(c.x * 1.1 - t * 0.3 + fi));
        cau += 0.05 / (0.05 + abs(sin(c.x) * sin(c.y)));
    }
    col += vec3(0.4, 0.8, 0.95) * cau * 0.035 * smoothstep(0.45, 1.0, uv.y);

    vec2 cel = vec2(p.x * 11.0, p.y * 11.0 - t * 0.3);
    vec2 id = floor(cel);
    vec2 f = fract(cel) - 0.5;
    float h = hash(id);
    vec2 o = vec2(hash(id + 4.7) - 0.5, hash(id + 9.1) - 0.5) * 0.7 + vec2(sin(t * 0.5 + h * 6.28) * 0.12, 0.0);
    col += vec3(0.6, 0.85, 0.95) * smoothstep(0.06, 0.0, length(f - o)) * step(0.8, h) * (0.15 + 0.2 * hash(id + 2.3));

    col *= 1.0 - 0.35 * length(uv - vec2(0.5, 0.75));
    gl_FragColor = vec4(col, 1.0);
}`;

export const createOceanAnimation = (canvas) => crearShader(canvas, AGUA, { respaldo: "#081e34" });
