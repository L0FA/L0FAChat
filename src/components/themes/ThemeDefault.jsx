// ============================================
// 💜 TEMA CLÁSICO — nebulosa lavanda
// ============================================
// Humo de nebulosa que se pliega sobre sí mismo (fbm con "domain warping"), en índigo y lavanda,
// con estrellas tenues que titilan. Muy lento: acompaña sin distraer.
import { crearShader } from "./shader";

const NEBULOSA = `
void main() {
    vec2 uv = gl_FragCoord.xy / u_res;
    vec2 p = (gl_FragCoord.xy - 0.5 * u_res) / u_res.y;
    float t = u_t * 0.035;
    vec2 q = vec2(fbm(p * 1.5 + t), fbm(p * 1.5 - t + 4.1));
    vec2 r = vec2(fbm(p * 1.5 + 2.4 * q + vec2(1.7, 9.2) + t * 1.3), fbm(p * 1.5 + 2.4 * q + vec2(8.3, 2.8) - t));
    float f = fbm(p * 1.5 + 2.0 * r);

    vec3 col = mix(vec3(0.045, 0.04, 0.11), vec3(0.19, 0.13, 0.40), smoothstep(0.25, 0.95, f));
    col = mix(col, vec3(0.56, 0.46, 0.96), smoothstep(0.35, 1.0, f * f * 1.5) * 0.5);
    col += vec3(0.32, 0.52, 0.95) * pow(max(r.x - 0.5, 0.0) * 1.8, 3.0) * 0.35;

    vec2 celda = floor(gl_FragCoord.xy);
    float h = hash(celda);
    col += step(0.9982, h) * (0.45 + 0.4 * sin(u_t * 1.7 + h * 50.0));

    col *= 1.0 - 0.5 * length(uv - 0.5);
    gl_FragColor = vec4(col, 1.0);
}`;

export const createDefaultAnimation = (canvas) => crearShader(canvas, NEBULOSA, { respaldo: "#16142c" });
