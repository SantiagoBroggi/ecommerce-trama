import { Link } from "react-router";

import { IconoBasura, IconoRemera } from "../components/Iconos";
import { useCarrito } from "../context/CarritoContext";
import { formatearPrecio } from "../utils/formato";
import "./Carrito.css";

const ENVIO_GRATIS_DESDE = 80000;
const COSTO_ENVIO = 5999;

function Carrito() {
  const { items, cambiarCantidad, quitar, vaciar, cantidadTotal, subtotal } = useCarrito();

  if (items.length === 0) {
    return (
      <div className="carrito-vacio">
        <h1>Tu carrito está vacío</h1>
        <p className="texto-suave">Todavía no agregaste productos.</p>
        <Link to="/tienda" className="btn btn-primario">Ir a la tienda</Link>
      </div>
    );
  }

  const envioGratis = subtotal >= ENVIO_GRATIS_DESDE;
  const envio = envioGratis ? 0 : COSTO_ENVIO;
  const total = subtotal + envio;

  return (
    <div className="carrito">
      <h1>Tu carrito</h1>

      <div className="carrito-layout">
        <section className="carrito-items" aria-label="Productos en el carrito">
          {items.map((item) => (
            <article key={item.varianteId} className="carrito-item">
              <Link to={`/producto/${item.productoId}`} className="carrito-item-imagen" aria-label={`Ver ${item.nombre}`}>
                <IconoRemera tamano={40} />
              </Link>

              <div className="carrito-item-datos">
                <Link to={`/producto/${item.productoId}`} className="carrito-item-nombre">
                  {item.nombre}
                </Link>
                <span className="texto-suave">Talle {item.talle} · {item.color}</span>
                <span className="texto-suave">{formatearPrecio(item.precio)} c/u</span>
              </div>

              <div className="cantidad">
                <button
                  type="button"
                  aria-label="Restar uno"
                  disabled={item.cantidad <= 1}
                  onClick={() => cambiarCantidad(item.varianteId, item.cantidad - 1)}
                >
                  −
                </button>
                <span>{item.cantidad}</span>
                <button
                  type="button"
                  aria-label="Sumar uno"
                  disabled={item.cantidad >= item.stock}
                  onClick={() => cambiarCantidad(item.varianteId, item.cantidad + 1)}
                >
                  +
                </button>
              </div>

              <strong className="carrito-item-total">{formatearPrecio(item.precio * item.cantidad)}</strong>

              <button
                type="button"
                className="carrito-item-quitar"
                aria-label={`Quitar ${item.nombre}`}
                onClick={() => quitar(item.varianteId)}
              >
                <IconoBasura tamano={20} />
              </button>
            </article>
          ))}

          <div className="carrito-acciones">
            <Link to="/tienda" className="carrito-enlace">← Seguir comprando</Link>
            <button type="button" className="carrito-vaciar" onClick={vaciar}>Vaciar carrito</button>
          </div>
        </section>

        <aside className="resumen" aria-label="Resumen de compra">
          <h2>Resumen de compra</h2>

          <div className="resumen-fila">
            <span className="texto-suave">Subtotal ({cantidadTotal} productos)</span>
            <span>{formatearPrecio(subtotal)}</span>
          </div>
          <div className="resumen-fila">
            <span className="texto-suave">Envío</span>
            <span className={envioGratis ? "resumen-gratis" : ""}>
              {envioGratis ? "Gratis" : formatearPrecio(envio)}
            </span>
          </div>

          {!envioGratis && (
            <p className="resumen-aviso">
              Te faltan {formatearPrecio(ENVIO_GRATIS_DESDE - subtotal)} para tener envío gratis.
            </p>
          )}

          <div className="resumen-fila resumen-total">
            <span>Total</span>
            <span>{formatearPrecio(total)}</span>
          </div>
          <p className="texto-suave resumen-cuotas">o 6 cuotas sin interés de {formatearPrecio(total / 6)}</p>

          <button type="button" className="btn resumen-pagar" disabled>
            Pagar con Mercado Pago
          </button>
          <p className="texto-suave resumen-nota">El pago lo conectamos en la Etapa 5.</p>
        </aside>
      </div>
    </div>
  );
}

export default Carrito;