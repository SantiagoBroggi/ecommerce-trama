import { createContext, useContext, useEffect, useState } from "react";

import { iniciarSesion, obtenerYo, registrar } from "../api/auth";
import { EVENTO_SESION_VENCIDA } from "../api/cliente";
import { agregarFavorito, obtenerFavoritos, quitarFavorito } from "../api/favoritos";

const SesionContext = createContext(null);
const CLAVE = "trama-token";

export function SesionProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(CLAVE));
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(() => Boolean(localStorage.getItem(CLAVE)));
  const [favoritos, setFavoritos] = useState(new Set());

  // Cada vez que cambia el token, se buscan los datos del usuario y sus favoritos
  useEffect(() => {
    if (!token) {
      setUsuario(null);
      setFavoritos(new Set());
      setCargando(false);
      return;
    }

    let cancelado = false;
    setCargando(true);

    Promise.all([obtenerYo(token), obtenerFavoritos(token)])
      .then(([datosUsuario, listaFavoritos]) => {
        if (cancelado) return;
        setUsuario(datosUsuario);
        setFavoritos(new Set(listaFavoritos.map((producto) => producto.id)));
      })
      .catch((err) => {
        if (!cancelado && err.status === 401) cerrarSesion();
      })
      .finally(() => {
        if (!cancelado) setCargando(false);
      });

    return () => {
      cancelado = true;
    };
  }, [token]);

  // Si cualquier pedido a la API avisa que el token venció, cerramos la sesión
  useEffect(() => {
    function alVencerLaSesion() {
      localStorage.removeItem(CLAVE);
      setToken(null);
    }

    window.addEventListener(EVENTO_SESION_VENCIDA, alVencerLaSesion);
    return () => window.removeEventListener(EVENTO_SESION_VENCIDA, alVencerLaSesion);
  }, []);

  // ----- Sesión -----
  async function iniciar(email, password) {
    const respuesta = await iniciarSesion(email, password);
    localStorage.setItem(CLAVE, respuesta.access_token);
    setToken(respuesta.access_token);
  }

  async function registrarse(datos) {
    await registrar(datos);
    await iniciar(datos.email, datos.password);
  }

  function cerrarSesion() {
    localStorage.removeItem(CLAVE);
    setToken(null);
  }

  // ----- Favoritos -----
  function esFavorito(productoId) {
    return favoritos.has(productoId);
  }

  async function alternarFavorito(productoId) {
    const yaEsta = favoritos.has(productoId);

    // 1. Cambiamos la pantalla al instante
    setFavoritos((actuales) => {
      const nuevos = new Set(actuales);
      if (yaEsta) nuevos.delete(productoId);
      else nuevos.add(productoId);
      return nuevos;
    });

    // 2. Avisamos al backend; si falla, deshacemos el cambio
    try {
      if (yaEsta) await quitarFavorito(productoId, token);
      else await agregarFavorito(productoId, token);
    } catch (err) {
      setFavoritos((actuales) => {
        const nuevos = new Set(actuales);
        if (yaEsta) nuevos.add(productoId);
        else nuevos.delete(productoId);
        return nuevos;
      });
      if (err.status === 401) cerrarSesion();
    }
  }

  return (
    <SesionContext.Provider
      value={{ usuario, token, cargando, iniciar, registrarse, cerrarSesion, esFavorito, alternarFavorito }}
    >
      {children}
    </SesionContext.Provider>
  );
}

export function useSesion() {
  const contexto = useContext(SesionContext);
  if (!contexto) {
    throw new Error("useSesion tiene que usarse dentro de SesionProvider");
  }
  return contexto;
}