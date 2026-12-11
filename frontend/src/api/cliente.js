const API_URL = import.meta.env.VITE_API_URL;

export async function pedir(ruta, opciones = {}) {
  const respuesta = await fetch(`${API_URL}${ruta}`, opciones);

  if (!respuesta.ok) {
    let mensaje = `Error ${respuesta.status}`;
    try {
      const datos = await respuesta.json();
      if (typeof datos.detail === "string") mensaje = datos.detail;
    } catch {
      // La respuesta no era JSON: nos quedamos con el mensaje genérico
    }
    throw new Error(mensaje);
  }

  if (respuesta.status === 204) return null;
  return respuesta.json();
}