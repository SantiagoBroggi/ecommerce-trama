import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router";

import { IconoBolsa, IconoBuscar, IconoUsuario } from "./Iconos";
import "./Header.css";

function Header() {
  const [busqueda, setBusqueda] = useState("");
  const navigate = useNavigate();

  function buscar(evento) {
    evento.preventDefault();
    const texto = busqueda.trim();
    if (texto.length < 2) return;
    navigate(`/tienda?q=${encodeURIComponent(texto)}`);
  }

  return (
    <header className="header">
      <div className="header-aviso">
        Envío gratis en compras desde $80.000 · Hasta 6 cuotas sin interés con Mercado Pago
      </div>

      <div className="contenedor header-interior">
        <Link to="/" className="logo">TRAMA</Link>

        <nav className="header-nav">
          <NavLink to="/" end>Inicio</NavLink>
          <NavLink to="/tienda">Tienda</NavLink>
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
          <NavLink to="/login" className="header-icono" aria-label="Mi cuenta">
            <IconoUsuario />
          </NavLink>
          <NavLink to="/carrito" className="header-icono" aria-label="Carrito">
            <IconoBolsa />
          </NavLink>
        </div>
      </div>
    </header>
  );
}

export default Header;