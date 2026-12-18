export function formatearPrecio(valor) {
  return "$" + Math.round(valor).toLocaleString("es-AR");
}

export function formatearFecha(textoFecha) {
  return new Date(textoFecha).toLocaleDateString("es-AR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}