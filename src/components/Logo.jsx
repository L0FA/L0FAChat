// ============================================
// 💬 LOGO DE L0FACHAT
// ============================================
// Una burbuja de chat con la forma del "0" de L0FA y, adentro, tres barras de ecualizador que también
// se leen como los tres puntos de "escribiendo…": charla y música en un solo signo.
// La burbuja toma el color del texto y las barras el acento del tema, así sigue a cualquier tema.
// `animado`: la burbuja se dibuja con un trazo y las barras laten (estilos en index.css).

const BURBUJA = "M32 9C44.7 9 54 18 54 29S44.7 49 32 49c-2.4 0-4.7-.3-6.8-.9L14 54l2.9-10.4C12.6 39.9 10 34.8 10 29 10 18 19.3 9 32 9Z";
const BARRAS = [
    { x: 21.5, alto: 10 },
    { x: 29.5, alto: 18 },
    { x: 37.5, alto: 13 },
];

export function LogoMarca({ animado = false, className = "size-10" }) {
    return (
        <svg viewBox="0 0 64 64" className={`${className} ${animado ? "logo-animado" : ""}`} aria-hidden="true">
            <path d={BURBUJA} pathLength="1" fill="none" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" className="logo-burbuja" />
            <g fill="var(--acento)" className="logo-barras">
                {BARRAS.map(({ x, alto }) => (
                    <rect key={x} x={x} y={29 - alto / 2} width="5" height={alto} rx="2.5" />
                ))}
            </g>
        </svg>
    );
}

// Marca + nombre. "L0FA" pesa más que "Chat": el nombre del grupo primero, lo que es después.
export default function Logo({ animado = false, tamaño = "size-10", texto = "text-2xl" }) {
    return (
        <span className="inline-flex items-center gap-2.5 text-texto">
            <LogoMarca animado={animado} className={tamaño} />
            <span className={`${texto} leading-none tracking-tight`}>
                <span className="font-extrabold [font-feature-settings:'zero']">L0FA</span>
                <span className="font-light">Chat</span>
            </span>
        </span>
    );
}
