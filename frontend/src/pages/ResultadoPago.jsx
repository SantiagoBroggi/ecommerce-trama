import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";

import { iniciarPago, obtenerPedido, verificarPago } from "../api/pedidos";
import { useCarrito } from "../context/CarritoContext";
import { useSesion } from "../context/SesionContext";
import { formatearPrecio } from "../utils/formato";
import "./ResultadoPago.css";

const MENSAJES = {
  approved: {
    titulo: "¡Gracias por tu compra!",
    texto: "Mercado Pago aprobó tu pago.",
    tipo: "exito",
  },
  pending: {
    titulo: "Tu pago está pendiente",
    texto: "Mercado Pago todavía está procesando el pago. Cuando se acredite, tu pedido se va a confirmar solo.",
    tipo: "pendiente",
  },
  rejected: {
    titulo: "El pago fue rechazado",
    texto: "Mercado Pago no pudo procesar el pago. Podés intentarlo de nuevo con otro medio.",
    tipo: "error",
  },
};

const SIN_PAGO = {
  titulo: "No se completó el pago",
  texto: "Tu pedido quedó guardado. Podés pagarlo cuando quieras.",
  tipo: "error",
};

function ResultadoPago() {
  const [searchParams] = useSearchParams();
  const estadoMp = searchParams.get("status") ?? searchParams.get("collection_status");
  const pedidoId = searchParams.get("external_reference");
  const pagoId = searchParams.get("payment_id") ?? searchParams.get("collection_id");

  const { token, cargando: cargandoSesion } = useSesion();
  const { vaciar } = useCarrito();

  const [pedido, setPedido] = useState(null);
  const [error, setError] = useState("");
  const [reintentando, setReintentando] = useState(false);

  const clave = estadoMp === "in_process" ? "pending" : estadoMp;
  const mensaje = MENSAJES[clave] ?? SIN_PAGO;

  // Si el pago se aprobó, vaciamos el carrito
  useEffect(() => {
    if (estadoMp === "approved") vaciar();
  }, [estadoMp]);

  // Consultar el estado real del pedido en nuestra API.
  // Si Mercado Pago dijo "aprobado", volvemos a preguntar cada 3 segundos
  // hasta que el backend lo confirme (como mucho 10 veces).
  useEffect(() => {
    if (!token || !pedidoId) return;

    let cancelado = false;
    let intentos = 0;
    let temporizador;

    async function consultar() {
      try {
        // Si Mercado Pago dice que aprobó, le pedimos al backend que lo verifique él mismo
        const datos =
          estadoMp === "approved" && pagoId
            ? await verificarPago(pedidoId, pagoId, token)
            : await obtenerPedido(pedidoId, token);

        if (cancelado) return;
        setPedido(datos);
        intentos += 1;
        if (estadoMp === "approved" && datos.estado === "pendiente" && intentos < 10) {
          temporizador = setTimeout(consultar, 3000);
        }
      } catch (err) {
        if (!cancelado) setError(err.message);
      }
    }

    consultar();

    return () => {
      cancelado = true;
      clearTimeout(temporizador);
    };
  }, [token, pedidoId, estadoMp, pagoId]);

  async function reintentarPago() {
    setReintentando(true);
    setError("");
    try {
      const { checkout_url } = await iniciarPago(pedidoId, token);
      window.location.assign(checkout_url);
    } catch (err) {
      setError(err.message);
      setReintentando(false);
    }
  }

  if (cargandoSesion) return <p className="texto-suave">Cargando…</p>;

  const pagado = pedido?.estado === "pagado";
    const puedeReintentar = pedido?.estado === "pendiente" && clave !== "approved" && clave !== "pending";

  return (
    <div className="resultado">
      <div className={`resultado-tarjeta resultado-${pagado ? "exito" : mensaje.tipo}`}>
        <h1>{pagado ? "¡Pago confirmado!" : mensaje.titulo}</h1>
        <p>{pagado ? "Ya registramos tu pago. Estamos preparando tu pedido." : mensaje.texto}</p>

        {pedido && (
          <dl className="resultado-datos">
            <div>
              <dt>Pedido</dt>
              <dd>#{pedido.id}</dd>
            </div>
            <div>
              <dt>Total</dt>
              <dd>{formatearPrecio(pedido.total)}</dd>
            </div>
            <div>
              <dt>Estado en la tienda</dt>
              <dd>{pagado ? "Pagado ✓" : "Esperando confirmación del pago"}</dd>
            </div>
          </dl>
        )}

        {estadoMp === "approved" && pedido && !pagado && (
          <p className="texto-suave resultado-nota">
            La confirmación puede demorar unos instantes. No hace falta que vuelvas a pagar.
          </p>
        )}

        {error && <p className="mensaje-error">{error}</p>}

        <div className="resultado-acciones">
          {puedeReintentar && (
            <button type="button" className="btn btn-primario" onClick={reintentarPago} disabled={reintentando}>
              {reintentando ? "Conectando con Mercado Pago…" : "Intentar el pago de nuevo"}
            </button>
          )}
          <Link to="/pedidos" className="btn btn-secundario">Ver mis pedidos</Link>
          <Link to="/tienda" className="btn btn-secundario">Seguir comprando</Link>
        </div>
      </div>
    </div>
  );
}

export default ResultadoPago;