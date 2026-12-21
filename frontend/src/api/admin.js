import { pedir } from "./cliente";

function enviarJson(ruta, metodo, datos, token) {
  return pedir(ruta, {
    method: metodo,
    token,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(datos),
  });
}

// ----- Productos -----
export function obtenerProductosAdmin(token) {
  return pedir("/admin/productos", { token });
}

export function crearProducto(datos, token) {
  return enviarJson("/admin/productos", "POST", datos, token);
}

export function editarProducto(id, datos, token) {
  return enviarJson(`/admin/productos/${id}`, "PATCH", datos, token);
}

export function obtenerProductoAdmin(id, token) {
  return pedir(`/admin/productos/${id}`, { token });
}

// ----- Variantes -----
export function crearVariante(productoId, datos, token) {
  return enviarJson(`/admin/productos/${productoId}/variantes`, "POST", datos, token);
}

export function editarVariante(id, datos, token) {
  return enviarJson(`/admin/variantes/${id}`, "PATCH", datos, token);
}

export function ajustarStock(id, cantidad, token) {
  return enviarJson(`/admin/variantes/${id}/ajustar-stock`, "POST", { cantidad }, token);
}

export function borrarVariante(id, token) {
  return pedir(`/admin/variantes/${id}`, { method: "DELETE", token });
}

// ----- Pedidos -----
export function obtenerPedidosAdmin(token, estado) {
  const filtro = estado ? `?estado=${estado}` : "";
  return pedir(`/admin/pedidos${filtro}`, { token });
}

export function cambiarEstadoPedido(id, desde, hasta, token) {
  return enviarJson(`/admin/pedidos/${id}/estado`, "PATCH", { desde, hasta }, token);
}