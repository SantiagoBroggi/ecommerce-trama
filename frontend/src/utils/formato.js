export function formatearPrecio(valor) {
  return "$" + Math.round(valor).toLocaleString("es-AR");
}