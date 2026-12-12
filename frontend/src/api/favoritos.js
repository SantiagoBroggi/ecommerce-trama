import { pedir } from "./cliente";

export function obtenerFavoritos(token) {
  return pedir("/favoritos", { token });
}

export function agregarFavorito(productoId, token) {
  return pedir(`/favoritos/${productoId}`, { method: "POST", token });
}

export function quitarFavorito(productoId, token) {
  return pedir(`/favoritos/${productoId}`, { method: "DELETE", token });
}