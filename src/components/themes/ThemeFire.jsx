// ============================================
// 🔥 TEMA CHIMENEA — hogar a leña
// ============================================
// Una chimenea de ladrillo con marco de piedra y repisa de madera. Adentro, llamas vivas que se
// retuercen (ruido fbm en dos escalas, con lenguas que suben), dos troncos con brasas en el borde y
// chispas. La luz del fuego parpadea y tiñe los ladrillos, más fuerte cerca de la boca.
import { crearShader } from "./shader";

const CHIMENEA = `
float capsula(vec2 p, vec2 a, vec2 b, float r) {
    vec2 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
    return length(pa - ba * h) - r;
}

vec3 ladrillos(vec2 p, vec2 escala) {
    vec2 b = p * escala;
    b.x += mod(floor(b.y), 2.0) * 0.5;
    vec2 f = fract(b);
    float dy = min(f.y, 1.0 - f.y);
    float dx = min(f.x, 1.0 - f.x) * 2.0;
    float junta = smoothstep(0.05, 0.11, dy) * smoothstep(0.05, 0.11, dx);
    vec3 tono = vec3(0.36, 0.13, 0.08) * (0.65 + 0.5 * hash(floor(b) + 3.0));
    tono *= 0.85 + 0.3 * ruido(p * 60.0);
    return mix(vec3(0.1, 0.075, 0.065), tono, junta);
}

void main() {
    vec2 uv = gl_FragCoord.xy / u_res;
    float asp = u_res.x / u_res.y;
    vec2 p = vec2((uv.x - 0.5) * asp, uv.y);
    float t = u_t;
    float parpadeo = 0.88 + 0.07 * sin(t * 7.3) + 0.05 * sin(t * 12.7 + 1.0) + 0.14 * (ruido(vec2(t * 2.5, 1.0)) - 0.5);

    // Boca de la chimenea: rectángulo con el techo apenas en arco
    float ancho = min(0.5 * asp, 0.6);
    float base = 0.1;
    float alto = 0.38;
    vec2 c = p - vec2(0.0, base);
    float arco = alto - pow(c.x / ancho, 2.0) * 0.06;
    float dentro = step(abs(c.x), ancho) * step(0.0, c.y) * step(c.y, arco);

    // Pared de ladrillo iluminada por el fuego
    vec2 d = (p - vec2(0.0, base + 0.12)) * vec2(0.8, 1.0);
    float luz = parpadeo / (1.0 + 7.0 * dot(d, d));
    vec3 col = ladrillos(p, vec2(9.0, 18.0)) * (0.12 + luz * 1.5) * vec3(1.0, 0.72, 0.5);

    float marco = step(abs(c.x), ancho + 0.035) * step(0.0, c.y) * step(c.y, arco + 0.035) * (1.0 - dentro);
    col = mix(col, vec3(0.2, 0.17, 0.15) * (0.25 + luz * 1.3), marco);
    float repisa = step(abs(p.x), ancho + 0.1) * step(base + alto + 0.05, p.y) * step(p.y, base + alto + 0.085);
    col = mix(col, vec3(0.16, 0.08, 0.04) * (0.35 + luz * 0.9 + 0.4 * ruido(vec2(p.x * 40.0, p.y * 4.0))), repisa);
    float piso = step(p.y, base) * step(abs(p.x), ancho + 0.12);
    col = mix(col, vec3(0.18, 0.15, 0.13) * (0.2 + luz * 1.6), piso);

    if (dentro > 0.5) {
        // Fondo del hogar: ladrillo más chico, tiznado hacia arriba
        vec3 interior = ladrillos(p, vec2(12.0, 24.0)) * 0.35 * (0.15 + luz * 1.2) * vec3(1.0, 0.6, 0.35);
        interior *= mix(1.0, 0.35, c.y / alto);

        vec2 q = vec2(c.x / (ancho * 0.72), c.y / (alto * 0.85));
        float n1 = fbm(vec2(q.x * 2.2, q.y * 1.7 - t * 1.7));
        float n2 = fbm(vec2(q.x * 4.6 + 3.0, q.y * 3.2 - t * 2.8));
        float lenguas = 0.18 * sin(q.x * 9.0 + t * 2.3 + n1 * 5.0) * q.y;
        float forma = 1.0 - q.y * 1.15 - pow(abs(q.x), 1.5) * 0.95 + lenguas;
        float fuego = clamp((forma + (n1 - 0.5) * 0.95 + (n2 - 0.5) * 0.5) * 1.7, 0.0, 1.0) * parpadeo;
        vec3 llama = vec3(1.45 * fuego, 1.15 * pow(fuego, 2.2), 0.9 * pow(fuego, 5.0));
        vec3 hogar = interior + llama;

        float tronco = min(capsula(c, vec2(-ancho * 0.55, 0.03), vec2(ancho * 0.35, 0.065), 0.028),
                           capsula(c, vec2(-ancho * 0.3, 0.075), vec2(ancho * 0.55, 0.035), 0.024));
        // Brasas: grietas encendidas sobre la corteza, más vivas en la parte de abajo que da al fuego
        float grieta = smoothstep(0.58, 0.78, fbm(c * vec2(22.0, 11.0) + vec2(0.0, t * 0.08))) * (0.6 + 0.4 * sin(t * 3.0 + c.x * 40.0));
        float borde = smoothstep(0.006, 0.0, abs(tronco + 0.003)) * 0.5;
        vec3 corteza = vec3(0.07, 0.035, 0.02) + vec3(1.0, 0.32, 0.04) * (grieta * 0.7 + borde) * parpadeo;
        hogar = mix(hogar, corteza, smoothstep(0.002, -0.002, tronco));
        hogar += llama * 0.3; // las llamas lamen los troncos

        vec2 cel = vec2(c.x * 30.0, c.y * 30.0 - t * 4.0);
        vec2 id = floor(cel);
        vec2 o = vec2(hash(id + 1.3), hash(id + 5.1)) - 0.5;
        hogar += vec3(1.0, 0.6, 0.2) * smoothstep(0.12, 0.0, length(fract(cel) - 0.5 - o * 0.6)) * step(0.93, hash(id)) * (1.0 - c.y / alto);
        col = hogar;
    }

    col *= 1.0 - 0.45 * length(uv - vec2(0.5, 0.3));
    gl_FragColor = vec4(col, 1.0);
}`;

export const createFireAnimation = (canvas) => crearShader(canvas, CHIMENEA, { respaldo: "#220c06" });
