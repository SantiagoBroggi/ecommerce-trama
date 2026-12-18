import { useState } from "react";
import { Link, Navigate } from "react-router";

import { crearPedido, iniciarPago } from "../api/pedidos";
import { useCarrito } from "../context/CarritoContext";
import { useSesion } from "../context/SesionContext";
import { calcularEnvio } from "../utils/envio";
import { formatearPrecio } from "../utils/formato";
import "./Checkout.css";

function Checkout() {
  const { usuario, token, cargando } = useSesion();
  const { items, subtotal } = useCarrito();

  const [direccion, setDireccion] = useState("");
  const [ciudad, setCiudad] = useState("");
  const [codigoPostal, setCodigoPostal] = useState("");
  const [pedidoId, setPedidoId] = useState(null);
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  if (cargando) return <p className="texto-suave">Cargando…</p>;
  if (!usuario) return <Navigate to="/login" state={{ desde: "/checkout" }} replace />;
  if (items.length === 0 && pedidoId === null) return <Navigate to="/carrito" replace />;

  const envio = calcularEnvio(subtotal);
  const total = subtotal + envio;

  async function pagar(evento) {
    evento.preventDefault();
    setError("");
    setEnviando(true);

    try {
      // 1. Crear el pedido, solo si todavía no se creó en un intento anterior
      let id = pedidoId;
      if (id === null) {
        const pedido = await crearPedido(
          {
            items: items.map((item) => ({ variante_id: item.varianteId, cantidad: item.cantidad })),
            direccion_envio: `${direccion.trim()}, ${ciudad.trim()} (CP ${codigoPostal.trim()})`,
          },
          token
        );
        id = pedido.id;
        setPedidoId(id);
      }

      // 2. Pedir el link de pago e ir a Mercado Pago
      const { checkout_url } = await iniciarPago(id, token);
      window.location.assign(checkout_url);
    } catch (err) {
      setError(err.message);
      setEnviando(false);
    }
  }

  return (
    <div className="checkout">
      <h1>Finalizar compra</h1>

      <div className="checkout-layout">
        <form className="checkout-form" onSubmit={pagar}>
          <h2>Datos de envío</h2>

          <label>
            Calle y número
            <input
              value={direccion}
              onChange={(e) => setDireccion(e.target.value)}
              required
              minLength={5}
              autoComplete="street-address"
              disabled={pedidoId !== null}
            />
          </label>

          <div className="checkout-fila">
            <label>
              Ciudad
              <input
                value={ciudad}
                onChange={(e) => setCiudad(e.target.value)}
                required
                minLength={2}
                autoComplete="address-level2"
                disabled={pedidoId !== null}
              />
            </label>
            <label>
              Código postal
              <input
                value={codigoPostal}
                onChange={(e) => setCodigoPostal(e.target.value)}
                required
                minLength={4}
                maxLength={8}
                autoComplete="postal-code"
                disabled={pedidoId !== null}
              />
            </label>
          </div>

          {error && (
            <div className="mensaje-error" role="alert">
              <p>{error}</p>
              {pedidoId !== null ? (
                <p>Tu pedido #{pedidoId} quedó guardado. Podés intentar el pago de nuevo.</p>
              ) : (
                <Link to="/carrito">Revisar el carrito</Link>
              )}
            </div>
          )}

          <button type="submit" className="btn checkout-pagar" disabled={enviando}>
            {enviando ? "Conectando con Mercado Pago…" : "Pagar con Mercado Pago"}
          </button>
          <p className="texto-suave checkout-nota">
            Vas a terminar el pago en el sitio de Mercado Pago. Tu tienda nunca ve los datos de tu tarjeta.
          </p>
        </form>

        <aside className="checkout-resumen" aria-label="Resumen del pedido">
          <h2>Tu pedido</h2>
          <ul>
            {items.map((item) => (
              <li key={item.varianteId}>
                <span>
                  {item.cantidad} × {item.nombre}
                  <small className="texto-suave"> · Talle {item.talle}, {item.color}</small>
                </span>
                <span>{formatearPrecio(item.precio * item.cantidad)}</span>
              </li>
            ))}
          </ul>
          <div className="checkout-linea">
            <span className="texto-suave">Subtotal</span>
            <span>{formatearPrecio(subtotal)}</span>
          </div>
          <div className="checkout-linea">
            <span className="texto-suave">Envío</span>
            <span>{envio === 0 ? "Gratis" : formatearPrecio(envio)}</span>
          </div>
          <div className="checkout-linea checkout-total">
            <span>Total</span>
            <span>{formatearPrecio(total)}</span>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default Checkout;