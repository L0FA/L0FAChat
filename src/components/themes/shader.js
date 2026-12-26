// ============================================
// ✨ FONDOS CON SHADER (WebGL)
// ============================================
// El dibujo corre en la placa de video: degradés, humo y luz se ven suaves sin cargar el procesador.
// Se renderiza a media resolución (el canvas se estira por CSS; en fondos difusos no se nota) y,
// con "reducir movimiento", queda un único cuadro quieto. Sin WebGL se pinta el color de respaldo.
//
// El fragment shader recibe: u_res (tamaño en píxeles), u_t (segundos) y uv con (0,0) abajo a la izquierda.

const VERTICES = `attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

// Ruido y fbm compartidos por todos los temas: se anteponen a cada shader
const COMUNES = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 u_res;
uniform float u_t;
// Azar sin seno (hash de Dave Hoskins): el de fract(sin()) pierde precisión y dibuja grillas visibles
float hash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
}
float ruido(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * ruido(p); p = p * 2.02 + vec2(1.7, 9.2); a *= 0.5; }
    return v;
}
`;

// También lo usan los temas 2D: con "reducir movimiento" dibujan un solo cuadro
export const quieto = () => !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export function crearShader(canvas, fragmento, { respaldo = "#000", escala = 0.5 } = {}) {
    canvas.width = Math.max(1, Math.round(canvas.width * escala));
    canvas.height = Math.max(1, Math.round(canvas.height * escala));
    const gl = canvas.getContext("webgl", { preserveDrawingBuffer: true, antialias: false, alpha: false, powerPreference: "low-power" });
    if (!gl) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
            ctx.fillStyle = respaldo;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        return { stop() {} };
    }

    const compilar = (tipo, fuente) => {
        const s = gl.createShader(tipo);
        gl.shaderSource(s, fuente);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error("Shader del tema:", gl.getShaderInfoLog(s));
        return s;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, compilar(gl.VERTEX_SHADER, VERTICES));
    gl.attachShader(prog, compilar(gl.FRAGMENT_SHADER, COMUNES + fragmento));
    gl.linkProgram(prog);
    gl.useProgram(prog);

    // Un triángulo que cubre toda la pantalla
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const pos = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, "u_res");
    const uT = gl.getUniformLocation(prog, "u_t");
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uRes, canvas.width, canvas.height);

    let id = null;
    const inicio = performance.now() - Math.random() * 60000; // cada apertura arranca en otro momento del ciclo
    const dibujar = () => {
        gl.uniform1f(uT, (performance.now() - inicio) / 1000);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (!quieto()) id = requestAnimationFrame(dibujar);
    };
    dibujar();

    return {
        stop() {
            cancelAnimationFrame(id);
            // Los canvas que ya salieron de la página (miniaturas, fondo anterior) liberan su contexto: el navegador
            // permite pocos a la vez y, si se pasan, apaga el más viejo, que puede ser el fondo del chat.
            if (!canvas.isConnected) gl.getExtension("WEBGL_lose_context")?.loseContext();
        },
    };
}
