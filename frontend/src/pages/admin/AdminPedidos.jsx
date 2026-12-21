import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";

import { cambiarEstadoPedido, obtenerPedidosAdmin } from "../../api/admin";
import { useSesion } from "../../context/SesionContext";
import { formatearFecha, formatearPrecio } from "../../utils/formato";
import { ESTADOS_PEDIDO } from "../../utils/pedidos";
import "./AdminPedidos.css";

const FILTROS = [
  ["", "Todos"],
  ["pagado", "Para enviar"],
  ["pendiente", "Pendientes"],
  ["enviado", "Enviados"],
  ["cancelado", "Cancelados"],
];

// Los botones que ofrece el panel según el estado.
// Es una copia de las reglas del backend solo para la pantalla: el backend tiene la última palabra.
const ACCIONES = {
  pendiente: [
    {
      hasta: "cancelado",
      texto: "Cancelar pedido",
      peligrosa: true,
      confirmar: "El cliente todavía no pagó. ¿Cancelar el pedido?",
    },
  ],
  pagado: [
    { hasta: "enviado", texto: "Marcar como enviado" },
    {
      hasta: "cancelado",
      texto: "Cancelar",
      peligrosa: true,
      confirmar: "Ya está pagado: se devuelve el stock y tenés que reintegrar el dinero desde Mercado Pago. ¿Cancelarlo?",
    },
  ],
};

function AdminPedidos() {
  const { token } = useSesion();
  const [searchParams, setSearchParams] = useSearchParams();
  const estado = searchParams.get("estado") ?? "";

  const [pedidos, setPedidos] = useState(null);
  const [busqueda, setBusqueda] = useState("");
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [ocupadoId, setOcupadoId] = useState(null);
  const [confirmando, setConfirmando] = useState(null); // { pedidoId, hasta }

  useEffect(() => {
    obtenerPedidosAdmin(token)
      .then(setPedidos)
      .catch((err) => setError(err.message));
  }, [token]);

  function recargar() {
    obtenerPedidosAdmin(token)
      .then(setPedidos)
      .catch((err) => setError(err.message));
  }

  function elegirFiltro(clave) {
    setSearchParams(clave ? { estado: clave } : {});
  }

  async function cambiarEstado(pedido, hasta) {
    setConfirmando(null);
    setError("");
    setAviso("");
    setOcupadoId(pedido.id);

    try {
      const actualizado = await cambiarEstadoPedido(pedido.id, pedido.estado, hasta, token);
      setPedidos((actuales) => actuales.map((p) => (p.id === actualizado.id ? actualizado : p)));
      setAviso(`Pedido #${pedido.id} marcado como ${ESTADOS_PEDIDO[hasta].toLowerCase()}.`);
    } catch (err) {
      setError(err.message);
      // 409: el pedido cambió o el cambio no está permitido. Traemos lo que hay ahora
      if (err.status === 409) recargar();
    } finally {
      setOcupadoId(null);
    }
  }

  if (!pedidos) {
    return error ? <p className="mensaje-error">{error}</p> : <p className="texto-suave">Cargando…</p>;
  }

  const contar = (clave) => (clave ? pedidos.filter((p) => p.estado === clave).length : pedidos.length);

  const texto = busqueda.trim().toLowerCase().replace(/^#/, "");
  const filtrados = pedidos.filter((pedido) => {
    if (estado && pedido.estado !== estado) return false;
    if (!texto) return true;
    return (
      String(pedido.id) === texto ||
      pedido.usuario.nombre.toLowerCase().includes(texto) ||
      pedido.usuario.email.toLowerCase().includes(texto)
    );
  });

  return (
    <div>
      <div className="admin-cabecera">
        <h1 className="titulo-pagina">Pedidos</h1>
        <button type="button" className="btn btn-secundario" onClick={recargar}>
          Actualizar
        </button>
      </div>

      <div className="admin-filtros">
        <input
          type="search"
          placeholder="Buscar por #pedido, nombre o email…"
          aria-label="Buscar pedidos"
          value={busqueda}
          onChange={(evento) => setBusqueda(evento.target.value)}
        />
        <div className="admin-segmentos" role="group" aria-label="Filtrar por estado">
          {FILTROS.map(([clave, etiqueta]) => (
            <button key={clave} type="button" aria-pressed={estado === clave} onClick={() => elegirFiltro(clave)}>
              {etiqueta} ({contar(clave)})
            </button>
          ))}
        </div>
      </div>

      {error && <p className="mensaje-error" role="alert">{error}</p>}
      {aviso && <p className="mensaje-exito" role="status">{aviso}</p>}

      {filtrados.length === 0 ? (
        <p className="texto-suave">No hay pedidos para mostrar.</p>
      ) : (
        <div className="admin-pedidos-lista">
          {filtrados.map((pedido) => {
            const acciones = ACCIONES[pedido.estado] ?? [];
            const unidades = pedido.items.reduce((suma, item) => suma + item.cantidad, 0);
            const accionAConfirmar =
              confirmando?.pedidoId === pedido.id
                ? acciones.find((accion) => accion.hasta === confirmando.hasta)
                : null;

            return (
              <article key={pedido.id} className="admin-pedido">
                <header className="admin-pedido-cabecera">
                  <div>
                    <h2>Pedido #{pedido.id}</h2>
                    <span className="texto-suave">
                      {formatearFecha(pedido.creado_en)} · {pedido.usuario.nombre} ({pedido.usuario.email})
                    </span>
                  </div>
                  <div className="admin-pedido-derecha">
                    <strong>{formatearPrecio(pedido.total)}</strong>
                    <span className={`pedido-estado pedido-estado-${pedido.estado}`}>
                      {ESTADOS_PEDIDO[pedido.estado]}
                    </span>
                  </div>
                </header>

                <details className="admin-pedido-detalle">
                  <summary>
                    {unidades} {unidades === 1 ? "unidad" : "unidades"} · Envío a {pedido.direccion_envio}
                  </summary>
                  <ul>
                    {pedido.items.map((item) => (
                      <li key={item.id}>
                        <span>
                          {item.cantidad} × {item.variante.producto.nombre}
                          <span className="texto-suave"> · Talle {item.variante.talle}, {item.variante.color}</span>
                        </span>
                        <span>{formatearPrecio(item.precio_unitario * item.cantidad)}</span>
                      </li>
                    ))}
                    <li>
                      <span className="texto-suave">Envío</span>
                      <span>{pedido.costo_envio > 0 ? formatearPrecio(pedido.costo_envio) : "Gratis"}</span>
                    </li>
                  </ul>
                  {pedido.mp_payment_id && (
                    <p className="texto-suave">Pago en Mercado Pago: {pedido.mp_payment_id}</p>
                  )}
                </details>

                {acciones.length > 0 && (
                  <footer className="admin-pedido-acciones">
                    {accionAConfirmar ? (
                      <>
                        <span className="admin-pedido-confirmar">{accionAConfirmar.confirmar}</span>
                        <button
                          type="button"
                          className="btn btn-chico btn-peligro"
                          onClick={() => cambiarEstado(pedido, accionAConfirmar.hasta)}
                        >
                          Sí, cancelar
                        </button>
                        <button type="button" className="btn btn-secundario btn-chico" onClick={() => setConfirmando(null)}>
                          No
                        </button>
                      </>
                    ) : (
                      acciones.map((accion) => (
                        <button
                          key={accion.hasta}
                          type="button"
                          className={`btn btn-chico ${accion.peligrosa ? "btn-secundario" : "btn-primario"}`}
                          disabled={ocupadoId !== null}
                          onClick={() =>
                            accion.confirmar
                              ? setConfirmando({ pedidoId: pedido.id, hasta: accion.hasta })
                              : cambiarEstado(pedido, accion.hasta)
                          }
                        >
                          {ocupadoId === pedido.id ? "Guardando…" : accion.texto}
                        </button>
                      ))
                    )}
                  </footer>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default AdminPedidos;