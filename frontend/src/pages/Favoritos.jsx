import { useEffect, useState } from "react";
import { Link } from "react-router";

import { obtenerFavoritos } from "../api/favoritos";
import TarjetaProducto from "../components/TarjetaProducto";
import { useSesion } from "../context/SesionContext";

function Favoritos() {
  const { usuario, token, cargando: cargandoSesion, esFavorito } = useSesion();
  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!token) return;
    obtenerFavoritos(token)
      .then(setProductos)
      .catch((err) => setError(err.message))
      .finally(() => setCargando(false));
  }, [token]);

  if (cargandoSesion) return <p className="texto-suave">Cargando…</p>;

  if (!usuario) {
    return (
      <div className="estado-vacio">
        <h1>Tus favoritos</h1>
        <p className="texto-suave">Ingresá a tu cuenta para guardar y ver tus productos favoritos.</p>
        <Link to="/login" state={{ desde: "/favoritos" }} className="btn btn-primario">Ingresar</Link>
      </div>
    );
  }

  if (cargando) return <p className="texto-suave">Cargando favoritos…</p>;
  if (error) return <p className="mensaje-error">No se pudieron cargar tus favoritos: {error}</p>;

  // Si quitás un favorito desde esta página, la tarjeta desaparece
  const visibles = productos.filter((producto) => esFavorito(producto.id));

  if (visibles.length === 0) {
    return (
      <div className="estado-vacio">
        <h1>Tus favoritos</h1>
        <p className="texto-suave">Todavía no guardaste ningún producto. Tocá el ♡ en los que te gusten.</p>
        <Link to="/tienda" className="btn btn-primario">Ir a la tienda</Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="titulo-pagina">Tus favoritos</h1>
      <div className="grilla-productos">
        {visibles.map((producto) => (
          <TarjetaProducto key={producto.id} producto={producto} />
        ))}
      </div>
    </div>
  );
}

export default Favoritos;