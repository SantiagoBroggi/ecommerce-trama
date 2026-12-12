const API_URL = import.meta.env.VITE_API_URL;

export async function pedir(ruta, { token, headers, ...opciones } = {}) {
  const respuesta = await fetch(`${API_URL}${ruta}`, {
    ...opciones,
    headers: {
      ...headers,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (!respuesta.ok) {
    let mensaje = `Error ${respuesta.status}`;
    try {
      const datos = await respuesta.json();
      if (typeof datos.detail === "string") mensaje = datos.detail;
    } catch {
      // La respuesta no era JSON: nos quedamos con el mensaje genérico
    }
    const error = new Error(mensaje);
    error.status = respuesta.status;
    throw error;
  }

  if (respuesta.status === 204) return null;
  return respuesta.json();
}