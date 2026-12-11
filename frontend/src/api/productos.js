import { pedir } from "./cliente";

function armarQuery(parametros) {
  const limpios = Object.fromEntries(
    Object.entries(parametros).filter(([, valor]) => valor !== undefined && valor !== null && valor !== "")
  );
  return new URLSearchParams(limpios).toString();
}

export function obtenerProductos(parametros = {}) {
  return pedir(`/productos?${armarQuery(parametros)}`);
}

export function obtenerProducto(id) {
  return pedir(`/productos/${id}`);
}

export function obtenerCategorias() {
  return pedir("/categorias");
}