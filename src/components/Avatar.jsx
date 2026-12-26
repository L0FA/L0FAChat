// Avatar de usuario: foto (data URL) o emoji sobre un círculo con el color del campo.
// `tamaño` lleva las clases de medida y de tamaño de texto, p. ej. "size-8 text-base".
export default function Avatar({ valor, tamaño = "size-8 text-base", className = "" }) {
    if (valor?.startsWith("data:image")) {
        return <img src={valor} alt="" draggable="false" className={`${tamaño} ${className} shrink-0 rounded-full object-cover`} />;
    }
    return (
        <span aria-hidden="true" className={`${tamaño} ${className} flex shrink-0 select-none items-center justify-center rounded-full bg-campo leading-none`}>
            {valor || "😀"}
        </span>
    );
}
