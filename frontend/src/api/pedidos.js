import { pedir } from "./cliente";

export function crearPedido(datos, token) {
  return pedir("/pedidos", {
    method: "POST",
    token,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(datos),
  });
}

export function iniciarPago(pedidoId, token) {
  return pedir(`/pedidos/${pedidoId}/pago`, { method: "POST", token });
}

export function obtenerPedidos(token) {
  return pedir("/pedidos", { token });
}

export function obtenerPedido(pedidoId, token) {
  return pedir(`/pedidos/${pedidoId}`, { token });
}

export function verificarPago(pedidoId, pagoId, token) {
  return pedir(`/pedidos/${pedidoId}/verificar-pago`, {
    method: "POST",
    token,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pago_id: pagoId }),
  });
}