import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";

import { obtenerProducto, obtenerProductos } from "../api/productos";
import { IconoRemera } from "../components/Iconos";
import TarjetaProducto from "../components/TarjetaProducto";
import { useCarrito } from "../context/CarritoContext";
import { formatearPrecio } from "../utils/formato";
import "./Producto.css";

const ORDEN_TALLES = ["XS", "S", "M", "L", "XL", "XXL", "Único"];

const COLORES = {
  Negro: "#1c1c1c",
  Blanco: "#ffffff",
  Beige: "#d8c8ae",
  "Verde oliva": "#6b7a3a",
  Azul: "#3c5a80",
};

function compararTalles(a, b) {
  const posicionA = ORDEN_TALLES.indexOf(a);
  const posicionB = ORDEN_TALLES.indexOf(b);
  if (posicionA !== -1 && posicionB !== -1) return posicionA - posicionB;
  return Number(a) - Number(b);
}

function Producto() {
  const { id } = useParams();

  const [producto, setProducto] = useState(null);
  const [relacionados, setRelacionados] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const [color, setColor] = useState(null);
  const [talle, setTalle] = useState(null);
  const [cantidad, setCantidad] = useState(1);
  const [mensaje, setMensaje] = useState("");

  const { agregar } = useCarrito();

  useEffect(() => {
    let cancelado = false;

    setCargando(true);
    setError(null);
    setProducto(null);
    setRelacionados([]);
    setTalle(null);
    setCantidad(1);
    setMensaje("");
    window.scrollTo(0, 0);

    obtenerProducto(id)
      .then((datos) => {
        if (cancelado) return;
        setProducto(datos);

        // Elegir de entrada el primer color que tenga stock
        const conStock = datos.variantes.find((v) => v.stock > 0);
        setColor(conStock ? conStock.color : datos.variantes[0]?.color ?? null);

        // Productos de la misma categoría, sin incluir este
        obtenerProductos({ categoria: datos.categoria.slug, por_pagina: 5 })
          .then((otros) => {
            if (!cancelado) {
              setRelacionados(otros.items.filter((p) => p.id !== datos.id).slice(0, 4));
            }
          })
          .catch(() => {});
      })
      .catch((err) => {
        if (!cancelado) setError(err);
      })
      .finally(() => {
        if (!cancelado) setCargando(false);
      });

    return () => {
      cancelado = true;
    };
  }, [id]);

  if (cargando) return <p className="texto-suave">Cargando producto…</p>;

  if (error?.status === 404) {
    return (
      <div className="producto-no-encontrado">
        <h1>Este producto no existe</h1>
        <p className="texto-suave">Puede que lo hayan sacado de la tienda.</p>
        <Link to="/tienda" className="btn btn-primario">Ir a la tienda</Link>
      </div>
    );
  }

  if (error) return <p className="mensaje-error">No se pudo cargar el producto: {error.message}</p>;

  // ----- Datos derivados de las variantes -----
  const { variantes } = producto;
  const colores = [...new Set(variantes.map((v) => v.color))];
  const tallesDelColor = variantes
    .filter((v) => v.color === color)
    .sort((a, b) => compararTalles(a.talle, b.talle));
  const varianteElegida = tallesDelColor.find((v) => v.talle === talle);
  const hayStock = variantes.some((v) => v.stock > 0);

  const descuento = producto.precio_anterior
    ? Math.round((1 - producto.precio / producto.precio_anterior) * 100)
    : 0;

  function elegirColor(nuevoColor) {
    setColor(nuevoColor);
    setTalle(null);
    setCantidad(1);
    setMensaje("");
  }

  function elegirTalle(variante) {
    setTalle(variante.talle);
    setCantidad(1);
    setMensaje("");
  }

  function agregarAlCarrito() {
    if (!varianteElegida) return;
    agregar(producto, varianteElegida, cantidad);
    setMensaje(
      `Agregaste ${cantidad} × ${producto.nombre} (talle ${varianteElegida.talle}, ${varianteElegida.color}) al carrito.`
    );
  }

  let textoStock = "Elegí un talle";
  if (varianteElegida) {
    textoStock =
      varianteElegida.stock <= 3
        ? `¡Últimas ${varianteElegida.stock} unidades!`
        : "Hay stock disponible";
  }

  return (
    <div className="producto">
      <nav className="migas" aria-label="Estás en">
        <Link to="/">Inicio</Link> /{" "}
        <Link to={`/tienda?categoria=${producto.categoria.slug}`}>{producto.categoria.nombre}</Link> /{" "}
        <span>{producto.nombre}</span>
      </nav>

      <div className="producto-layout">
        <div className="producto-imagen">
          {descuento > 0 && <span className="producto-descuento">-{descuento}%</span>}
          {producto.imagen_url ? (
            <img src={producto.imagen_url} alt={producto.nombre} />
          ) : (
            <IconoRemera tamano={200} />
          )}
        </div>

        <div className="producto-info">
          <span className="producto-categoria">{producto.categoria.nombre}</span>
          <h1>{producto.nombre}</h1>

          <div>
            <div className="producto-precios">
              <span className="precio">{formatearPrecio(producto.precio)}</span>
              {producto.precio_anterior && <s>{formatearPrecio(producto.precio_anterior)}</s>}
            </div>
            <p className="texto-suave producto-cuotas">
              6 cuotas sin interés de {formatearPrecio(producto.precio / 6)} con Mercado Pago
            </p>
          </div>

          {producto.descripcion && <p className="producto-descripcion">{producto.descripcion}</p>}

          {!hayStock ? (
            <p className="mensaje-error">Este producto está agotado por ahora.</p>
          ) : (
            <>
              <div className="opcion">
                <span className="opcion-titulo">
                  Color: <strong>{color}</strong>
                </span>
                <div className="colores">
                  {colores.map((c) => {
                    const tieneStock = variantes.some((v) => v.color === c && v.stock > 0);
                    return (
                      <button
                        key={c}
                        type="button"
                        className="color"
                        style={{ background: COLORES[c] ?? "#cccccc" }}
                        aria-label={tieneStock ? c : `${c} (sin stock)`}
                        aria-pressed={c === color}
                        disabled={!tieneStock}
                        onClick={() => elegirColor(c)}
                      />
                    );
                  })}
                </div>
              </div>

              <div className="opcion">
                <span className="opcion-titulo">
                  Talle: <strong>{talle ?? "—"}</strong>
                </span>
                <div className="talles">
                  {tallesDelColor.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      className="talle"
                      aria-pressed={v.talle === talle}
                      disabled={v.stock === 0}
                      onClick={() => elegirTalle(v)}
                    >
                      {v.talle}
                    </button>
                  ))}
                </div>
                <span className={`stock ${varianteElegida && varianteElegida.stock <= 3 ? "stock-poco" : ""}`}>
                  {textoStock}
                </span>
              </div>

              <div className="producto-compra">
                <div className="cantidad">
                  <button
                    type="button"
                    aria-label="Restar uno"
                    disabled={cantidad <= 1}
                    onClick={() => setCantidad(cantidad - 1)}
                  >
                    −
                  </button>
                  <span aria-live="polite">{cantidad}</span>
                  <button
                    type="button"
                    aria-label="Sumar uno"
                    disabled={!varianteElegida || cantidad >= varianteElegida.stock}
                    onClick={() => setCantidad(cantidad + 1)}
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  className="btn btn-primario producto-agregar"
                  disabled={!varianteElegida}
                  onClick={agregarAlCarrito}
                >
                  {varianteElegida ? "Agregar al carrito" : "Elegí un talle"}
                </button>
              </div>

              {mensaje && (
                <p className="producto-mensaje" role="status">
                  {mensaje} <Link to="/carrito">Ver carrito →</Link>
                </p>
              )}
            </>
          )}
        </div>
      </div>

      {relacionados.length > 0 && (
        <section className="relacionados">
          <h2>También te puede gustar</h2>
          <div className="grilla-productos">
            {relacionados.map((p) => (
              <TarjetaProducto key={p.id} producto={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default Producto;