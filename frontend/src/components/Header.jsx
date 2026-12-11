import { Link, NavLink } from "react-router";
import "./Header.css";

function Header() {
  return (
    <header className="header">
      <div className="contenedor header-interior">
        <Link to="/" className="logo">TRAMA</Link>

        <nav className="header-nav">
          <NavLink to="/" end>Inicio</NavLink>
          <NavLink to="/tienda">Tienda</NavLink>
        </nav>

        <div className="header-acciones">
          <NavLink to="/login">Ingresar</NavLink>
          <NavLink to="/carrito">Carrito</NavLink>
        </div>
      </div>
    </header>
  );
}

export default Header;