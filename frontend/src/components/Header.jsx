import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router";

import { IconoBolsa, IconoBuscar, IconoCorazon, IconoUsuario } from "./Iconos";
import { useSesion } from "../context/SesionContext";

import { useCarrito } from "../context/CarritoContext";
import { ENVIO_GRATIS_DESDE } from "../utils/envio";
import { formatearPrecio } from "../utils/formato";

import "./Header.css";

function Header() {
  const [busqueda, setBusqueda] = useState("");
  const navigate = useNavigate();
  const { cantidadTotal } = useCarrito();
  const { usuario } = useSesion();

  function buscar(evento) {
    evento.preventDefault();
    const texto = busqueda.trim();
    if (texto.length < 2) return;
    navigate(`/tienda?q=${encodeURIComponent(texto)}`);
  }

  return (
    <header className="header">
      <div className="header-aviso">
        Envío gratis en compras desde {formatearPrecio(ENVIO_GRATIS_DESDE)} · Hasta 6 cuotas sin interés con Mercado Pago
      </div>

      <div className="contenedor header-interior">
        <Link to="/" className="logo">TRAMA</Link>

        <nav className="header-nav">
          <NavLink to="/" end>Inicio</NavLink>
          <NavLink to="/tienda">Tienda</NavLink>
          {usuario?.es_admin && <NavLink to="/admin">Panel</NavLink>}
        </nav>

        <form className="header-buscador" role="search" onSubmit={buscar}>
          <IconoBuscar tamano={18} />
          <input
            type="search"
            placeholder="Buscar productos…"
            aria-label="Buscar productos"
            value={busqueda}
            onChange={(evento) => setBusqueda(evento.target.value)}
          />
        </form>

        <div className="header-acciones">
          
          <NavLink
            to="/login"
            className="header-icono header-cuenta"
            aria-label={usuario ? `Mi cuenta: ${usuario.nombre}` : "Ingresar"}
          >
            <IconoUsuario />
            {usuario && <span className="header-nombre">{usuario.nombre.split(" ")[0]}</span>}
          </NavLink>
          
          <NavLink to="/favoritos" className="header-icono" aria-label="Favoritos">
            <IconoCorazon />
          </NavLink>
          
          <NavLink
            to="/carrito"
            className="header-icono header-carrito"
            aria-label={`Carrito, ${cantidadTotal} productos`}
          >
            <IconoBolsa />
            {cantidadTotal > 0 && <span className="header-badge">{cantidadTotal}</span>}
          </NavLink>
        </div>
      </div>
    </header>
  );
}

export default Header;