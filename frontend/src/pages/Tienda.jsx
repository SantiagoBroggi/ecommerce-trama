import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";

import { obtenerCategorias, obtenerProductos } from "../api/productos";
import Paginacion from "../components/Paginacion";
import TarjetaProducto from "../components/TarjetaProducto";
import { formatearPrecio } from "../utils/formato";
import "./Tienda.css";

const POR_PAGINA = 12;

const ORDENES = [
  { valor: "recientes", texto: "Más nuevos" },
  { valor: "precio_asc", texto: "Menor precio" },
  { valor: "precio_desc", texto: "Mayor precio" },
  { valor: "nombre", texto: "Nombre (A-Z)" },
];

function Tienda() {
  // 1. Leer los filtros desde la URL
  const [searchParams, setSearchParams] = useSearchParams();
  const categoria = searchParams.get("categoria") ?? "";
  const q = searchParams.get("q") ?? "";
  const precioMin = searchParams.get("precio_min") ?? "";
  const precioMax = searchParams.get("precio_max") ?? "";
  const orden = searchParams.get("orden") ?? "recientes";
  const pagina = Number(searchParams.get("pagina") ?? 1);

  const [categorias, setCategorias] = useState([]);
  const [resultado, setResultado] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  // Lo que se está escribiendo en los campos de precio, antes de apretar "Aplicar"
  const [minimo, setMinimo] = useState(precioMin);
  const [maximo, setMaximo] = useState(precioMax);

  // 2. Las categorías se piden una sola vez
  useEffect(() => {
    obtenerCategorias().then(setCategorias).catch(() => setCategorias([]));
  }, []);

  // Si la URL cambia (por ejemplo, con "atrás"), los campos de precio se actualizan
  useEffect(() => {
    setMinimo(precioMin);
    setMaximo(precioMax);
  }, [precioMin, precioMax]);

  // 3. Cada vez que cambia un filtro, se piden los productos de nuevo
  useEffect(() => {
    let cancelado = false;
    setCargando(true);
    setError(null);

    obtenerProductos({
      categoria,
      q,
      precio_min: precioMin,
      precio_max: precioMax,
      orden,
      pagina,
      por_pagina: POR_PAGINA,
    })
      .then((datos) => {
        if (!cancelado) setResultado(datos);
      })
      .catch((err) => {
        if (!cancelado) setError(err.message);
      })
      .finally(() => {
        if (!cancelado) setCargando(false);
      });

    return () => {
      cancelado = true;
    };
  }, [categoria, q, precioMin, precioMax, orden, pagina]);

  // Cambiar uno o varios filtros en la URL
  function actualizar(cambios) {
    const nuevos = new URLSearchParams(searchParams);
    for (const [clave, valor] of Object.entries(cambios)) {
      if (valor === "" || valor === null || valor === undefined) nuevos.delete(clave);
      else nuevos.set(clave, valor);
    }
    if (!("pagina" in cambios)) nuevos.delete("pagina");
    setSearchParams(nuevos);
  }

  function aplicarPrecio(evento) {
    evento.preventDefault();
    actualizar({ precio_min: minimo, precio_max: maximo });
  }

  function cambiarPagina(nueva) {
    actualizar({ pagina: nueva });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Datos para mostrar
  const nombreCategoria = categorias.find((c) => c.slug === categoria)?.nombre;
  const titulo = q ? `Resultados para "${q}"` : nombreCategoria ?? "Tienda";
  const hayFiltros = categoria || q || precioMin || precioMax;

  let textoCantidad = "";
  if (resultado && resultado.total > 0) {
    const desde = (resultado.pagina - 1) * resultado.por_pagina + 1;
    const hasta = desde + resultado.items.length - 1;
    textoCantidad = `Mostrando ${desde}–${hasta} de ${resultado.total} productos`;
  }

  return (
    <div className="tienda">
      <h1 className="tienda-titulo">{titulo}</h1>

      <div className="tienda-layout">
        <aside className="filtros" aria-label="Filtros">
          <fieldset className="filtro">
            <legend>Categorías</legend>
            <label className="filtro-opcion">
              <input
                type="radio"
                name="categoria"
                checked={categoria === ""}
                onChange={() => actualizar({ categoria: "" })}
              />
              Todas
            </label>
            {categorias.map((c) => (
              <label key={c.id} className="filtro-opcion">
                <input
                  type="radio"
                  name="categoria"
                  checked={categoria === c.slug}
                  onChange={() => actualizar({ categoria: c.slug })}
                />
                {c.nombre}
              </label>
            ))}
          </fieldset>

          <form className="filtro" onSubmit={aplicarPrecio}>
            <fieldset>
              <legend>Precio</legend>
              <div className="filtro-precios">
                <label>
                  <span>Mínimo</span>
                  <input type="number" min="0" step="1000" value={minimo} onChange={(e) => setMinimo(e.target.value)} />
                </label>
                <label>
                  <span>Máximo</span>
                  <input type="number" min="0" step="1000" value={maximo} onChange={(e) => setMaximo(e.target.value)} />
                </label>
              </div>
              <button type="submit" className="btn btn-secundario filtro-aplicar">Aplicar</button>
            </fieldset>
          </form>
        </aside>

        <section className="resultados">
          <div className="resultados-barra">
            <span className="texto-suave">{textoCantidad}</span>
            <label className="resultados-orden">
              Ordenar por
              <select value={orden} onChange={(e) => actualizar({ orden: e.target.value })}>
                {ORDENES.map((o) => (
                  <option key={o.valor} value={o.valor}>{o.texto}</option>
                ))}
              </select>
            </label>
          </div>

          {hayFiltros && (
            <div className="chips">
              {nombreCategoria && (
                <button type="button" className="chip" onClick={() => actualizar({ categoria: "" })}>
                  {nombreCategoria} ×
                </button>
              )}
              {q && (
                <button type="button" className="chip" onClick={() => actualizar({ q: "" })}>
                  "{q}" ×
                </button>
              )}
              {(precioMin || precioMax) && (
                <button type="button" className="chip" onClick={() => actualizar({ precio_min: "", precio_max: "" })}>
                  {precioMin ? formatearPrecio(precioMin) : "$0"} – {precioMax ? formatearPrecio(precioMax) : "sin máximo"} ×
                </button>
              )}
              <button type="button" className="chips-limpiar" onClick={() => setSearchParams({})}>
                Limpiar todo
              </button>
            </div>
          )}

          {error && <p className="mensaje-error">No se pudieron cargar los productos: {error}</p>}

          {!error && resultado && resultado.total === 0 && !cargando && (
            <div className="sin-resultados">
              <h2>No encontramos productos</h2>
              <p className="texto-suave">Probá con otra búsqueda o sacá algún filtro.</p>
            </div>
          )}

          {!error && resultado && (
            <div className={`grilla-productos ${cargando ? "grilla-cargando" : ""}`}>
              {resultado.items.map((producto) => (
                <TarjetaProducto key={producto.id} producto={producto} />
              ))}
            </div>
          )}

          {!resultado && cargando && <p className="texto-suave">Cargando productos…</p>}

          {resultado && (
            <Paginacion pagina={resultado.pagina} paginas={resultado.paginas} alCambiar={cambiarPagina} />
          )}
        </section>
      </div>
    </div>
  );
}

export default Tienda;