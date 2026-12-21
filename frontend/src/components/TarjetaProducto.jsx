import { Link, useLocation, useNavigate } from "react-router";

import { useSesion } from "../context/SesionContext";
import { formatearPrecio } from "../utils/formato";
import { IconoCorazon } from "./Iconos";
import "./TarjetaProducto.css";
import ImagenProducto from "./ImagenProducto";

const FONDOS = ["#dde3d3", "#e9e4da", "#d9dee3", "#ede3d9", "#e2e6dc", "#e4e0d6"];

function TarjetaProducto({ producto }) {
  const { usuario, esFavorito, alternarFavorito } = useSesion();
  const navigate = useNavigate();
  const location = useLocation();

  const { id, nombre, precio, precio_anterior, imagen_url, categoria } = producto;
  const descuento = precio_anterior ? Math.round((1 - precio / precio_anterior) * 100) : 0;
  const fondo = FONDOS[id % FONDOS.length];

  const favorito = esFavorito(id);

  function clicFavorito() {
    if (!usuario) {
      navigate("/login", { state: { desde: location.pathname + location.search } });
      return;
    }
    alternarFavorito(id);
  }

  return (
    <article className="tarjeta">
      <div className="tarjeta-imagen-contenedor">
        <Link
          to={`/producto/${id}`}
          className="tarjeta-imagen"
          style={{ background: fondo }}
          aria-label={`Ver ${nombre}`}
        >
          <ImagenProducto src={imagen_url} alt={nombre} />
        </Link>

        {descuento > 0 && <span className="tarjeta-descuento">-{descuento}%</span>}

        <button
          type="button"
          className="tarjeta-favorito"
          aria-label={favorito ? "Quitar de favoritos" : "Agregar a favoritos"}
          aria-pressed={favorito}
          onClick={clicFavorito}
        >
          <IconoCorazon lleno={favorito} tamano={20} />
        </button>
      </div>

      <div className="tarjeta-cuerpo">
        <span className="tarjeta-categoria">{categoria.nombre}</span>
        <Link to={`/producto/${id}`} className="tarjeta-nombre">
          {nombre}
        </Link>

        <div className="tarjeta-precios">
          <span className="precio">{formatearPrecio(precio)}</span>
          {precio_anterior && (
            <s className="tarjeta-precio-anterior">{formatearPrecio(precio_anterior)}</s>
          )}
        </div>
        <span className="tarjeta-cuotas">6 cuotas sin interés de {formatearPrecio(precio / 6)}</span>

        <Link to={`/producto/${id}`} className="btn btn-primario tarjeta-boton">
          Elegir talle
        </Link>
      </div>
    </article>
  );
}

export default TarjetaProducto;