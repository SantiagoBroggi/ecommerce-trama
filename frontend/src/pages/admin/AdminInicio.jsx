import { useEffect, useState } from "react";
import { Link } from "react-router";

import { obtenerPedidosAdmin, obtenerProductosAdmin } from "../../api/admin";
import { useSesion } from "../../context/SesionContext";
import { formatearFecha, formatearPrecio } from "../../utils/formato";
import { ESTADOS_PEDIDO } from "../../utils/pedidos";

function AdminInicio() {
  const { token } = useSesion();
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([obtenerProductosAdmin(token), obtenerPedidosAdmin(token)])
      .then(([productos, pedidos]) => setDatos({ productos, pedidos }))
      .catch((err) => setError(err.message));
  }, [token]);

  if (error) return <p className="mensaje-error">{error}</p>;
  if (!datos) return <p className="texto-suave">Cargando…</p>;

  const { productos, pedidos } = datos;

  const ocultos = productos.filter((producto) => !producto.activo).length;
  const sinStock = productos
    .flatMap((producto) => producto.variantes)
    .filter((variante) => variante.stock === 0).length;
  const paraEnviar = pedidos.filter((pedido) => pedido.estado === "pagado").length;
  const ventas = pedidos
    .filter((pedido) => pedido.estado === "pagado" || pedido.estado === "enviado")
    .reduce((suma, pedido) => suma + pedido.total, 0);

  const tarjetas = [
    { titulo: "Pedidos para enviar", valor: paraEnviar, link: "/admin/pedidos?estado=pagado" },
    { titulo: "Ventas cobradas", valor: formatearPrecio(ventas) },
    { titulo: "Productos", valor: productos.length, detalle: `${ocultos} ocultos`, link: "/admin/productos" },
    { titulo: "Variantes sin stock", valor: sinStock, link: "/admin/productos" },
  ];

  return (
    <div>
      <h1 className="titulo-pagina">Resumen</h1>

      <div className="admin-tarjetas">
        {tarjetas.map((tarjeta) => {
          const contenido = (
            <>
              <span className="admin-tarjeta-titulo">{tarjeta.titulo}</span>
              <span className="admin-tarjeta-valor">{tarjeta.valor}</span>
              {tarjeta.detalle && <span className="admin-tarjeta-detalle">{tarjeta.detalle}</span>}
            </>
          );

          return tarjeta.link ? (
            <Link key={tarjeta.titulo} to={tarjeta.link} className="admin-tarjeta">{contenido}</Link>
          ) : (
            <div key={tarjeta.titulo} className="admin-tarjeta">{contenido}</div>
          );
        })}
      </div>

      <h2 className="admin-seccion-titulo">Últimos pedidos</h2>
      {pedidos.length === 0 ? (
        <p className="texto-suave">Todavía no hay pedidos.</p>
      ) : (
        <div className="admin-tabla-marco">
          <table className="admin-tabla">
            <thead>
              <tr>
                <th>Pedido</th>
                <th>Fecha</th>
                <th>Cliente</th>
                <th>Estado</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {pedidos.slice(0, 5).map((pedido) => (
                <tr key={pedido.id}>
                  <td>#{pedido.id}</td>
                  <td>{formatearFecha(pedido.creado_en)}</td>
                  <td>{pedido.usuario.nombre}</td>
                  <td>
                    <span className={`pedido-estado pedido-estado-${pedido.estado}`}>
                      {ESTADOS_PEDIDO[pedido.estado]}
                    </span>
                  </td>
                  <td>{formatearPrecio(pedido.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default AdminInicio;