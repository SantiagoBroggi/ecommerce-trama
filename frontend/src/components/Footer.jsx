import { Link } from "react-router";
import "./Footer.css";

function Footer() {
  return (
    <footer className="footer">
      <div className="contenedor footer-columnas">
        <div className="footer-marca">
          <span className="logo footer-logo">TRAMA</span>
          <p>Ropa simple y de calidad para todos los días.</p>
        </div>

        <div>
          <h3>Tienda</h3>
          <Link to="/tienda">Todos los productos</Link>
          <Link to="/tienda?orden=precio_asc">Menor precio</Link>
        </div>

        <div>
          <h3>Mi cuenta</h3>
          <Link to="/login">Ingresar</Link>
          <Link to="/carrito">Carrito</Link>
        </div>

        <div>
          <h3>Medios de pago</h3>
          <span>Mercado Pago</span>
          <span>Tarjetas de crédito y débito</span>
        </div>
      </div>

      <p className="footer-legal">© 2026 TRAMA · Proyecto de portfolio</p>
    </footer>
  );
}

export default Footer;