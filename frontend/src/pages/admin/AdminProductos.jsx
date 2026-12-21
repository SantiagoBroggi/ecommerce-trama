import { useEffect, useState } from "react";
import { Link } from "react-router";

import { editarProducto, obtenerProductosAdmin } from "../../api/admin";
import { useSesion } from "../../context/SesionContext";
import { formatearPrecio } from "../../utils/formato";

const FILTROS = { todos: "Todos", visibles: "Visibles", ocultos: "Ocultos" };

function describirStock(variantes) {
  if (variantes.length === 0) return { texto: "Sin variantes", alerta: true };
  const total = variantes.reduce((suma, variante) => suma + variante.stock, 0);
  if (total === 0) return { texto: "Agotado", alerta: true };
  return { texto: `${total} u. en ${variantes.length} variantes`, alerta: false };
}

function AdminProductos() {
  const { token } = useSesion();
  const [productos, setProductos] = useState(null);
  const [error, setError] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState("todos");
  const [cambiandoId, setCambiandoId] = useState(null);

  useEffect(() => {
    obtenerProductosAdmin(token)
      .then(setProductos)
      .catch((err) => setError(err.message));
  }, [token]);

  async function alternarVisible(producto) {
    setCambiandoId(producto.id);
    setError("");
    try {
      const actualizado = await editarProducto(producto.id, { activo: !producto.activo }, token);
      setProductos((actuales) =>
        actuales.map((p) => (p.id === actualizado.id ? actualizado : p))
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setCambiandoId(null);
    }
  }

  if (!productos) {
    return error ? <p className="mensaje-error">{error}</p> : <p className="texto-suave">Cargando…</p>;
  }

  // Estado derivado: la lista filtrada se calcula en cada render, no se guarda
  const texto = busqueda.trim().toLowerCase();
  const filtrados = productos.filter((producto) => {
    if (filtro === "visibles" && !producto.activo) return false;
    if (filtro === "ocultos" && producto.activo) return false;
    return producto.nombre.toLowerCase().includes(texto);
  });

  return (
    <div>
      <div className="admin-cabecera">
        <h1 className="titulo-pagina">Productos</h1>
        <Link to="/admin/productos/nuevo" className="btn btn-primario">+ Nuevo producto</Link>
      </div>

      {error && <p className="mensaje-error">{error}</p>}

      <div className="admin-filtros">
        <input
          type="search"
          placeholder="Buscar por nombre…"
          aria-label="Buscar productos por nombre"
          value={busqueda}
          onChange={(evento) => setBusqueda(evento.target.value)}
        />
        <div className="admin-segmentos" role="group" aria-label="Filtrar por visibilidad">
          {Object.entries(FILTROS).map(([clave, etiqueta]) => (
            <button
              key={clave}
              type="button"
              aria-pressed={filtro === clave}
              onClick={() => setFiltro(clave)}
            >
              {etiqueta}
            </button>
          ))}
        </div>
      </div>

      {filtrados.length === 0 ? (
        <p className="texto-suave">No hay productos que coincidan.</p>
      ) : (
        <div className="admin-tabla-marco">
          <table className="admin-tabla">
            <thead>
              <tr>
                <th>Producto</th>
                <th>Precio</th>
                <th>Stock</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtrados.map((producto) => {
                const stock = describirStock(producto.variantes);
                return (
                  <tr key={producto.id}>
                    <td>
                      {producto.nombre}
                      <small>{producto.categoria.nombre}</small>
                    </td>
                    <td>
                      {formatearPrecio(producto.precio)}
                      {producto.precio_anterior && <small><s>{formatearPrecio(producto.precio_anterior)}</s></small>}
                    </td>
                    <td>
                      <span className={stock.alerta ? "admin-badge admin-badge-alerta" : ""}>{stock.texto}</span>
                    </td>
                    <td>
                      <span className={producto.activo ? "admin-badge admin-badge-ok" : "admin-badge"}>
                        {producto.activo ? "Visible" : "Oculto"}
                      </span>
                    </td>
                    <td>
                      <div className="admin-acciones">
                        <Link to={`/admin/productos/${producto.id}`} className="btn btn-secundario btn-chico">
                          Editar
                        </Link>
                        <button
                          type="button"
                          className="btn btn-secundario btn-chico"
                          onClick={() => alternarVisible(producto)}
                          disabled={cambiandoId !== null}
                        >
                          {producto.activo ? "Ocultar" : "Mostrar"}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default AdminProductos;