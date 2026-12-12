import { pedir } from "./cliente";

export function registrar(datos) {
  return pedir("/auth/registro", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(datos),
  });
}

export function iniciarSesion(email, password) {
  const formulario = new URLSearchParams({ username: email, password });
  return pedir("/auth/login", { method: "POST", body: formulario });
}

export function obtenerYo(token) {
  return pedir("/auth/yo", { token });
}