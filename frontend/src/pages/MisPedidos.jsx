import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router";

import { iniciarPago, obtenerPedidos } from "../api/pedidos";
import { useSesion } from "../context/SesionContext";
import { formatearFecha, formatearPrecio } from "../utils/formato";
import "./MisPedidos.css";

export const ESTADOS_PEDIDO = {
  pendiente: "Pendiente de pago",
  pagado: "Pagado",
  enviado: "Enviado",
  cancelado: "Cancelado",
};

function MisPedidos() {
  const { usuario, token, cargando: cargandoSesion } = useSesion();
  const [pedidos, setPedidos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [pagandoId, setPagandoId] = useState(null);

  useEffect(() => {
    if (!token) return;
    obtenerPedidos(token)
      .then(setPedidos)
      .catch((err) => setError(err.message))
      .finally(() => setCargando(false));
  }, [token]);

  if (cargandoSesion) return <p className="texto-suave">Cargando…</p>;
  if (!usuario) return <Navigate to="/login" state={{ desde: "/pedidos" }} replace />;
  if (cargando) return <p className="texto-suave">Cargando tus pedidos…</p>;

  async function pagar(pedidoId) {
    setPagandoId(pedidoId);
    setError("");
    try {
      const { checkout_url } = await iniciarPago(pedidoId, token);
      window.location.assign(checkout_url);
    } catch (err) {
      setError(err.message);
      setPagandoId(null);
    }
  }

  if (pedidos.length === 0) {
    return (
      <div className="estado-vacio">
        <h1>Mis pedidos</h1>
        <p className="texto-suave">Todavía no hiciste ninguna compra.</p>
        <Link to="/tienda" className="btn btn-primario">Ir a la tienda</Link>
      </div>
    );
  }

  return (
    <div className="mis-pedidos">
      <h1 className="titulo-pagina">Mis pedidos</h1>

      {error && <p className="mensaje-error">{error}</p>}

      <div className="pedidos-lista">
        {pedidos.map((pedido) => (
          <article key={pedido.id} className="pedido">
            <header className="pedido-encabezado">
              <div>
                <h2>Pedido #{pedido.id}</h2>
                <span className="texto-suave">{formatearFecha(pedido.creado_en)}</span>
              </div>
              <span className={`pedido-estado pedido-estado-${pedido.estado}`}>
                {ESTADOS_PEDIDO[pedido.estado] ?? pedido.estado}
              </span>
            </header>

            <ul className="pedido-items">
              {pedido.items.map((item) => (
                <li key={item.id}>
                  <span>
                    {item.cantidad} ×{" "}
                    <Link to={`/producto/${item.variante.producto.id}`}>{item.variante.producto.nombre}</Link>
                    <small className="texto-suave"> · Talle {item.variante.talle}, {item.variante.color}</small>
                  </span>
                  <span>{formatearPrecio(item.precio_unitario * item.cantidad)}</span>
                </li>
              ))}
              {pedido.costo_envio > 0 && (
                <li>
                  <span className="texto-suave">Envío</span>
                  <span>{formatearPrecio(pedido.costo_envio)}</span>
                </li>
              )}
            </ul>

            <footer className="pedido-pie">
              <span className="texto-suave">Envío a: {pedido.direccion_envio}</span>
              <div className="pedido-total">
                <span>Total</span>
                <strong>{formatearPrecio(pedido.total)}</strong>
              </div>
              {pedido.estado === "pendiente" && (
                <button
                  type="button"
                  className="btn btn-primario"
                  onClick={() => pagar(pedido.id)}
                  disabled={pagandoId !== null}
                >
                  {pagandoId === pedido.id ? "Conectando con Mercado Pago…" : "Pagar"}
                </button>
              )}
            </footer>
          </article>
        ))}
      </div>
    </div>
  );
}

export default MisPedidos;