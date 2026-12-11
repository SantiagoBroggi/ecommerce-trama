import { useEffect, useState } from "react";

import { obtenerProductos } from "../api/productos";
import { formatearPrecio } from "../utils/formato";

function Inicio() {
  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    obtenerProductos({ por_pagina: 8 })
      .then((datos) => setProductos(datos.items))
      .catch((err) => setError(err.message))
      .finally(() => setCargando(false));
  }, []);

  if (cargando) return <p>Cargando productos…</p>;
  if (error) return <p>No se pudieron cargar los productos: {error}</p>;

  return (
    <section>
      <h1>Productos</h1>
      <ul>
        {productos.map((producto) => (
          <li key={producto.id}>
            {producto.nombre} — {formatearPrecio(producto.precio)}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default Inicio;